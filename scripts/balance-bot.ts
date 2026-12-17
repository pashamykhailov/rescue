/**
 * Бот баланса: играет уровни настоящими правилами игры (src/core) без графики и считает долю побед.
 *
 *   npm run balance                                  — все группы уровней, правила как в игре
 *   npm run balance -- --levels=11-15 --runs=400     — свои уровни и число партий на уровень
 *   npm run balance -- --cap=60 --rise=1.1           — «а что если»: ёмкость лапки, скорость угрозы
 *   npm run balance -- --rise=1.3 --ramp=11-30     — ускорять угрозу плавно: до 11-го ×1, к 30-му ×1.3, дальше ×1.3
 *   npm run balance -- --mode=brave                 — сложность calm | normal | brave (по умолчанию normal)
 *   npm run balance -- --start=0.05 --soft=120,0.5 --wait=3.5,0.2 — вместо RUN_RULES: стартовая угроза (0.25 = 25%); с какой секунды и на сколько
 *                                                     за минуту крепнут фишки; через сколько секунд раздумий и во сколько замедляется угроза
 *   npm run balance -- --relief=0.9                 — сила фишки цели
 *   npm run balance -- --stars=20,5                 — свои пороги звёзд: секунд выше 60 % и секунд выше 85 %
 *   npm run balance -- --no-surprises                — без плиток-сюрпризов (правила — SURPRISE_RULES в src/core/surprises.ts)
 *   npm run balance -- --no-hazards                  — без беды на поле (правила — HAZARD_RULES в src/core/hazards.ts)
 *   npm run balance -- --talents=4 --wear=4        — все таланты на ступени 0..4 и четвёртая по счёту вещь на каждом месте (1..4)
 *   npm run balance -- --late=10,35,1.4             — с какого уровня, к какому и во сколько раз ускоряется угроза
 *
 * Бот — не человек: жадно берёт лучший ход на один шаг вперёд и ходит в одном темпе (--pace, секунд на ход).
 * Смотреть надо на разницу «до/после», а не на само число. Погрешность: 200 партий — около ±7%, группа из 5 уровней — ±3%.
 */
import { readFileSync } from 'node:fs';
import type { CascadeStep, LevelData, Pos } from '../src/core';
import type { Difficulty, RunRules, Stars, TalentLevels, Worn } from '../src/core';
import { applyDifficulty, applyPerks, Board, colorIndexOf, createSeededRng, DEFAULT_DIFFICULTY, DIFFICULTIES, findPossibleMoves, HAZARD_RULES, HazardDirector, NOTHING_WORN, parseLevel, RescueRun, RUN_RULES, SUPER_METER_RULE, SuperMeter, SurpriseDirector, WEAR } from '../src/core';
import { worldOfThreat } from '../src/core/chapters';
import { generateLevel } from '../src/core/levelGen';

interface Setup
{
    readonly name: string;
    /** Подмена ёмкости лапки (--cap); null — как выходит по талантам. */
    readonly superCapacity: number | null;
    /** Множитель скорости роста угрозы. */
    readonly rise: number;
}

// ---------- аргументы ----------

const args = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) =>
{
    const [ k, v ] = a.slice(2).split('=');

    return [ k, v ?? 'true' ] as const;
}));
const num = (key: string, fallback: number): number =>
{
    const v = args.has(key) ? Number(args.get(key)) : fallback;

    if (!Number.isFinite(v) || v <= 0)
    {
        throw new Error(`--${key} должно быть числом больше нуля`);
    }

    return v;
};
const RUNS = Math.round(num('runs', 200));
/** Среднее время на ход с анимацией; каждый лишний шаг каскада добавляет 0,35 с. */
const PACE = num('pace', 3.85);
const CHANGED = [ 'cap', 'rise', 'relief', 'no-super', 'soft', 'wait', 'start', 'stars', 'talents', 'wear', 'late' ].some((k) => args.has(k));
const BASE: Setup = { name: (CHANGED ? 'с изменениями' : 'как в игре') + (args.has('no-surprises') ? ', без сюрпризов' : '') + (args.has('no-hazards') ? ', без беды на поле' : ''), superCapacity: args.has('cap') ? num('cap', SUPER_METER_RULE.capacity) : null, rise: num('rise', 1) };
const USE_SURPRISES = !args.has('no-surprises');
const USE_SUPER = !args.has('no-super');
const USE_HAZARDS = !args.has('no-hazards');
/** --lost=0 — унесённая фишка цели угрозу не поднимает (по умолчанию как в игре). */
const LOST_TARGET = args.has('lost') ? Number(args.get('lost')) : HAZARD_RULES.lostTarget;
/** Множитель: сколько угрозы снимает фишка цели. */
const RELIEF = num('relief', 1);
const MODE = DIFFICULTIES.find((d) => d === (args.get('mode') ?? DEFAULT_DIFFICULTY));

if (!MODE)
{
    throw new Error(`--mode: ${DIFFICULTIES.join(' | ')}`);
}

const DIFFICULTY: Difficulty = MODE;
const SOFT = pair('soft', [ RUN_RULES.softFromSec, RUN_RULES.softPerMin ]);
const WAIT = pair('wait', [ RUN_RULES.waitSec, RUN_RULES.waitRate ]);
const STAR_LIMITS = pair('stars', [ RUN_RULES.hotSec, RUN_RULES.criticalSec ]);
const T = args.has('talents') ? num('talents', 0) : 0;
const TALENTS: TalentLevels = { long: T, often: T, paw: T, warm: T, slow: T, rain: T };
const W = args.has('wear') ? num('wear', 1) - 1 : -1;
const WORN: Worn = W < 0 ? NOTHING_WORN : { hat: WEAR.hat[W].id, suit: WEAR.suit[W].id, back: WEAR.back[W].id, hand: WEAR.hand[W].id };
const LATE = args.get('late')?.split(',').map(Number) ?? [ RUN_RULES.late.from, RUN_RULES.late.to, RUN_RULES.late.rise ];

if (LATE.length !== 3 || !LATE.every((n) => n > 0))
{
    throw new Error('Пример: --late=10,35,1.4');
}

/** Правила игры с подменами из ключей. */
const RULES: RunRules = {
    ...RUN_RULES,
    late: { from: LATE[0], to: LATE[1], rise: LATE[2] },
    start: args.has('start') ? num('start', 0) : RUN_RULES.start,
    softFromSec: SOFT[0], softPerMin: SOFT[1],
    waitSec: WAIT[0], waitRate: WAIT[1],
    hotSec: STAR_LIMITS[0], criticalSec: STAR_LIMITS[1]
};

function pair (key: string, fallback: readonly [number, number]): readonly [number, number]
{
    const text = args.get(key);
    const v = text === undefined ? fallback : text.split(',').map(Number);

    if (v.length !== 2 || !v.every((n) => Number.isFinite(n) && n >= 0))
    {
        throw new Error(`--${key}: нужно два числа через запятую`);
    }

    return [ v[0], v[1] ];
}

/** Плавное ускорение угрозы: [с какого уровня, к какому набирает полную силу]. */
const RAMP = args.get('ramp')?.split('-').map(Number) ?? null;

if (RAMP && !(RAMP.length === 2 && RAMP[0] >= 1 && RAMP[1] > RAMP[0]))
{
    throw new Error('Пример: --ramp=11-30');
}

/** Во сколько раз быстрее растёт угроза на уровне id. */
function riseFor (id: number, full: number): number
{
    const share = RAMP ? Math.min(1, Math.max(0, (id - RAMP[0] + 1) / (RAMP[1] - RAMP[0] + 1))) : 1;

    return 1 + (full - 1) * share;
}

// ---------- партия ----------

interface Stats { games: number; wins: number; seconds: number; supers: number; bonuses: number; helpers: number; pranks: number; leaks: number; spills: number; chances: number; burns: number; lost: number }

/** Итог одной партии — для длины и звёзд. */
interface Game { readonly won: boolean; readonly seconds: number; readonly stars: Stars }

const emptyStats = (): Stats => ({ games: 0, wins: 0, seconds: 0, supers: 0, bonuses: 0, helpers: 0, pranks: 0, leaks: 0, spills: 0, chances: 0, burns: 0, lost: 0 });

function playLevel (source: LevelData, seed: number, setup: Setup, stats: Stats, log: Game[]): void
{
    const eased = applyDifficulty(source, DIFFICULTY, RULES);
    const perks = applyPerks({ ...eased, risePerSec: eased.risePerSec * riseFor(source.id, setup.rise), reliefPerTile: eased.reliefPerTile * RELIEF }, TALENTS, WORN, RULES);
    const level = perks.level;
    const rng = createSeededRng(seed);
    const botRng = createSeededRng(seed * 7 + 1);
    const luck = createSeededRng(seed * 13 + 5);
    const board = new Board({ cols: level.cols, rows: level.rows, colors: level.colors, rng });
    const run = new RescueRun(level, perks.run);
    const threat = run.threat;
    const meter = new SuperMeter({ ...perks.meter, capacity: setup.superCapacity ?? perks.meter.capacity });
    meter.add(perks.startCharge);
    const target = colorIndexOf(level.targetColor);
    const surprises = USE_SURPRISES ? new SurpriseDirector(level.id, luck, perks.surprises) : null;
    const hazards = USE_HAZARDS ? new HazardDirector(worldOfThreat(level.threatType), level.id, createSeededRng(seed * 17 + 3)) : null;
    const keep = (id: number): boolean => id === surprises?.bonus?.id || id === surprises?.prank?.id;
    let clock = 0;
    /** Беда на поле сама устроила каскад и он выиграл уровень. */
    let wonByHazard = false;

    /** Прошло dt секунд. hold — ход как раз собирает шалость: она уже не сработает. true — уровень кончился (см. wonByHazard). */
    const pass = (dt: number, hold = false): boolean =>
    {
        // Беда на поле живёт по своим часам: время хода режем на кусочки.
        for (let left = dt; left > 1e-9; left -= 0.25)
        {
            const slice = Math.min(0.25, left);
            clock += slice;
            const { live, event } = surprises?.tick(slice, hold) ?? { live: slice, event: null };
            stats.chances += run.tick(live) ? 1 : 0;

            if (event?.type === 'spill')
            {
                stats.spills++;
                threat.raise(perks.surprises.leakThreat, perks.surprises.leakCeiling);
            }

            if (threat.reachedTop)
            {
                return true;
            }

            const act = hazards?.tick(live, threat.level, board, false, keep) ?? null;

            if (act?.type === 'take')
            {
                stats.lost += act.lost.length;
                threat.raise(LOST_TARGET * hazards!.lossFor(act, target) / HAZARD_RULES.lostTarget, hazards!.ceiling);

                if (apply(act.steps, true, act.shuffle !== null))
                {
                    wonByHazard = true;

                    return true;
                }
            }
        }

        return false;
    };

    /** Последствия хода. true — победа. */
    const apply = (steps: readonly CascadeStep[], charge: boolean, shuffled: boolean): boolean =>
    {
        for (let i = 0; i < steps.length; i++)
        {
            run.relieve(steps[i].cleared.filter(({ tile }) => tile.special !== 'colorBomb' && tile.color === target).length);

            for (const got of surprises?.collect(steps[i]) ?? [])
            {
                stats.helpers += got.kind === 'helper' ? 1 : 0;
                meter.add(got.kind === 'rainbow' ? perks.rainbowCharge : 0);
            }

            if (charge)
            {
                meter.addStep(steps[i], i, target);
            }

            if (threat.cleared)
            {
                return true;
            }
        }

        hazards?.settle(board, steps);

        if (surprises)
        {
            surprises.release(board, steps, shuffled);

            for (const { kind } of surprises.drop(board))
            {
                stats.bonuses += kind === 'helper' || kind === 'rainbow' ? 1 : 0;
                stats.pranks += kind === 'helper' || kind === 'rainbow' ? 0 : 1;
                stats.leaks += kind === 'leak' ? 1 : 0;
            }

            // Хулиган меняется, пока игрок думает: очередь подошла — сразу после хода.
            if (surprises.prank?.kind === 'bully' && surprises.prank.left <= 0)
            {
                surprises.tick(0.001);
                surprises.bullySwap(board);
            }
        }

        return false;
    };

    const chooseMove = (): { a: Pos; b: Pos } =>
    {
        const moves = findPossibleMoves(board.grid).filter((m) => !surprises?.isStuck(board, m.a) && !surprises?.isStuck(board, m.b) && (hazards?.allows(m) ?? true));
        let best = moves[0];
        let bestScore = -1;

        for (const move of moves)
        {
            const trial = new Board({ cols: level.cols, rows: level.rows, colors: level.colors, rng: botRng, grid: board.grid.clone() });
            const result = trial.trySwap(move.a, move.b);

            if (!result.valid)
            {
                continue;
            }

            // Лава обжигает: такой ход бот берёт, только если он заметно лучше.
            let score = 1.5 * result.steps[0].created.length + botRng() * 0.5 - (hazards?.touchCost(move.a, move.b) ? 1 : 0);

            for (const { tile } of result.steps[0].cleared)
            {
                score += tile.special !== 'colorBomb' && tile.color === target ? 1 : 0;
                score += tile.id === surprises?.bonus?.id || tile.id === surprises?.prank?.id ? 1.6 : 0;
            }

            if (score > bestScore)
            {
                bestScore = score;
                best = move;
            }
        }

        return best;
    };

    const play = (): boolean =>
    {
        for (;;)
        {
            if (USE_SUPER && meter.full)
            {
                // Пока игрок выбирает цвет, время стоит; тратится только само нажатие.
                meter.consume();
                stats.supers++;

                if (pass(0.75))
                {
                    return wonByHazard;
                }

                run.moved();

                const hit = board.clearColor(target);

                if (apply(hit.steps, false, hit.shuffle !== null))
                {
                    return true;
                }

                continue;
            }

            const prankId = surprises?.prank?.id;
            const move = chooseMove();
            const burn = hazards?.touchCost(move.a, move.b) ?? 0;
            const result = board.trySwap(move.a, move.b);

            if (!result.valid)
            {
                throw new Error('Бот выбрал недопустимый ход');
            }

            if (burn > 0)
            {
                stats.burns++;
                threat.raise(burn, hazards?.ceiling ?? 1);
            }

            // Сначала идёт время хода, потом засчитывается результат — как в игре.
            const caught = result.steps.some((s) => s.cleared.some(({ tile }) => tile.id === prankId));
            if (pass(PACE + 0.35 * (result.steps.length - 1) + rng() - 0.5, caught || surprises?.prank?.kind === 'bully'))
            {
                return wonByHazard;
            }

            run.moved();

            if (apply(result.steps, true, result.shuffle !== null))
            {
                return true;
            }
        }
    };

    const won = play();
    stats.wins += won ? 1 : 0;
    log.push({ won, seconds: clock, stars: run.stars });
    stats.games++;
    stats.seconds += clock;
}

// ---------- отчёт ----------

function loadLevel (id: number): LevelData
{
    if (id > 10)
    {
        return generateLevel(id);
    }

    const file = `level-${String(id).padStart(2, '0')}.json`;

    return parseLevel(JSON.parse(readFileSync(`src/levels/${file}`, 'utf8')), file);
}

function parseGroups (text: string): number[][]
{
    return text.split(',').map((part) =>
    {
        const [ from, to = from ] = part.split('-').map(Number);

        if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from)
        {
            throw new Error(`Не понимаю уровни «${part}». Пример: --levels=1-5,11-15,42`);
        }

        return Array.from({ length: to - from + 1 }, (_, i) => from + i);
    });
}

const groups = parseGroups(args.get('levels') ?? '1-5,6-10,11-15,26-30,51-55');
console.log(`Сложность ${DIFFICULTY}, темп ${PACE} с на ход, ${RUNS} партий на уровень, супер-приём ${USE_SUPER ? 'есть' : 'выключен'}`);

{
    const setup = BASE;
    const total = emptyStats();
    const log: Game[] = [];
    console.log(`\n${setup.name} (таланты ${T}, одежда ${W + 1}, поздние уровни ×${LATE[2]}, рост угрозы ×${setup.rise}${RAMP ? ` плавно с ${RAMP[0]} по ${RAMP[1]}` : ''})`);

    for (const ids of groups)
    {
        const wins = ids.map((id) =>
        {
            const one = emptyStats();
            const level = loadLevel(id);

            for (let i = 0; i < RUNS; i++)
            {
                playLevel(level, 1000 + i * 31, setup, one, log);
            }

            for (const key of Object.keys(total) as (keyof Stats)[])
            {
                total[key] += one[key];
            }

            return Math.round((100 * one.wins) / one.games);
        });
        const mean = Math.round(wins.reduce((a, b) => a + b, 0) / wins.length);
        console.log(`  ${`${ids[0]}–${ids[ids.length - 1]}`.padEnd(8)} побед ${String(mean).padStart(3)}%   по уровням: ${wins.join(' / ')}`);
    }

    const per = (v: number): string => (v / total.games).toFixed(2);
    console.log(`  Итого    побед ${((100 * total.wins) / total.games).toFixed(1)}%   партия ${(total.seconds / total.games).toFixed(0)} с, супер-приёмов ${per(total.supers)}, вторых шансов ${per(total.chances)}`
        + (USE_HAZARDS ? `, ожогов лавой ${per(total.burns)}, унесено фишек ${per(total.lost)}` : '')
        + (USE_SURPRISES ? `, бонусов ${per(total.bonuses)} (помощник сработал ${per(total.helpers)}), шалостей ${per(total.pranks)}, протечек пролилось ${total.spills} из ${total.leaks}` : ''));
    const lengths = log.map((g) => g.seconds).sort((a, b) => a - b);
    const at = (q: number): string => lengths[Math.min(lengths.length - 1, Math.floor(q * lengths.length))].toFixed(0);
    console.log(`  Длина    половина партий до ${at(0.5)} с, 9 из 10 до ${at(0.9)} с, самая долгая ${at(1)} с`);
    const won = log.filter((g) => g.won);
    const share = (stars: Stars): string => `${Math.round((100 * won.filter((g) => g.stars === stars).length) / Math.max(1, won.length))}%`;
    console.log(`  Звёзды   ★★★ ${share(3)}  ★★ ${share(2)}  ★ ${share(1)} (среди побед)`);
}
