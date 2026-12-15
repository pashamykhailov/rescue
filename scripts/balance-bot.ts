/**
 * Бот баланса: играет уровни настоящими правилами игры (src/core) без графики и считает долю побед.
 *
 *   npm run balance                                  — все группы уровней, правила как в игре
 *   npm run balance -- --levels=11-15 --runs=400     — свои уровни и число партий на уровень
 *   npm run balance -- --cap=60 --rise=1.1           — «а что если»: ёмкость лапки, скорость угрозы
 *   npm run balance -- --rise=1.3 --ramp=11-30     — ускорять угрозу плавно: до 11-го ×1, к 30-му ×1.3, дальше ×1.3
 *   npm run balance -- --mode=brave                 — сложность calm | normal | brave (по умолчанию normal)
 *   npm run balance -- --start=0.05 --soft=120,0.5 --wait=3.5,0.2 — вместо RUN_RULES: прибавка к старту; с какой секунды и на сколько
 *                                                     за минуту крепнут фишки; через сколько секунд раздумий и во сколько замедляется угроза
 *   npm run balance -- --relief=0.9                 — сила фишки цели
 *   npm run balance -- --stars=20,5                 — свои пороги звёзд: секунд выше 60 % и секунд выше 85 %
 *   npm run balance -- --surprises                   — сравнить варианты плиток-сюрпризов (см. SURPRISE_VARIANTS)
 *
 * Бот — не человек: жадно берёт лучший ход на один шаг вперёд и ходит в одном темпе (--pace, секунд на ход).
 * Смотреть надо на разницу «до/после», а не на само число. Погрешность: 200 партий — около ±7%, группа из 5 уровней — ±3%.
 */
import { readFileSync } from 'node:fs';
import type { CascadeStep, LevelData, Pos } from '../src/core';
import type { Difficulty, RunRules, Stars } from '../src/core';
import { applyDifficulty, Board, colorIndexOf, createSeededRng, DEFAULT_DIFFICULTY, DIFFICULTIES, findPossibleMoves, parseLevel, RescueRun, RUN_RULES, SUPER_METER_RULE, SuperMeter } from '../src/core';
import { generateLevel } from '../src/core/levelGen';
import { hasMatches } from '../src/core/matches';

type Range = readonly [number, number];
type Bonus = 'helper' | 'rainbow';
type Prank = 'leak' | 'sticky' | 'bully';

/** Правила сюрпризов для эксперимента. Когда сюрпризы появятся в src/core, бот должен взять правила оттуда. */
interface Surprises
{
    /** Пауза (с) до следующего бонуса после того, как прошлый собран. */
    readonly bonusGap: Range;
    /** То же для шалостей; null — шалостей нет. */
    readonly prankGap: Range | null;
    readonly pranks: readonly Prank[];
    /** Доля радужных среди бонусов. */
    readonly rainbowShare: number;
}

interface Setup
{
    readonly name: string;
    readonly superCapacity: number;
    /** Множитель скорости роста угрозы. */
    readonly rise: number;
    readonly surprises: Surprises | null;
}

const FIRST_BONUS: Range = [ 8, 14 ];
const FIRST_PRANK: Range = [ 14, 22 ];
const HELPER_FREEZE_SEC = 4;
const LEAK_SEC = 8;
const LEAK_THREAT = 0.05;
/** Протечка не может сама добить игрока. */
const LEAK_CEILING = 0.97;
const BULLY_EVERY_SEC = 5;
const ALL_PRANKS: readonly Prank[] = [ 'leak', 'sticky', 'bully' ];
/** С какого уровня появляется каждый сюрприз: новое вводим по одному. */
const FROM_LEVEL: Readonly<Record<Bonus | Prank, number>> = { helper: 3, rainbow: 6, leak: 11, sticky: 16, bully: 21 };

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
const CHANGED = [ 'cap', 'rise', 'relief', 'no-super', 'soft', 'wait', 'start', 'stars' ].some((k) => args.has(k));
const BASE: Setup = { name: CHANGED ? 'без сюрпризов, с изменениями' : 'как в игре', superCapacity: num('cap', SUPER_METER_RULE.capacity), rise: num('rise', 1), surprises: null };
const USE_SUPER = !args.has('no-super');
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
/** Правила игры с подменами из ключей. */
const RULES: RunRules = {
    ...RUN_RULES,
    startBonus: args.has('start') ? num('start', 0) : RUN_RULES.startBonus,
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

const surprises = (bonusGap: Range, prankGap: Range | null, pranks = ALL_PRANKS): Surprises => ({ bonusGap, prankGap, pranks, rainbowShare: 0.3 });
const SURPRISE_VARIANTS: readonly Setup[] = [
    { ...BASE, name: 'бонус раз в 18–28 с', surprises: surprises([ 18, 28 ], null) },
    { ...BASE, name: '+ шалость раз в 20–30 с', surprises: surprises([ 18, 28 ], [ 20, 30 ]) },
    { ...BASE, name: '+ шалость раз в 12–20 с', surprises: surprises([ 18, 28 ], [ 12, 20 ]) },
    { ...BASE, name: 'бонус 25–35, шалость 12–20', surprises: surprises([ 25, 35 ], [ 12, 20 ]) }
];

// ---------- партия ----------

interface Stats { games: number; wins: number; seconds: number; supers: number; bonuses: number; helpers: number; pranks: number; leaks: number; spills: number }

/** Итог одной партии — для длины и звёзд. */
interface Game { readonly won: boolean; readonly seconds: number; readonly stars: Stars }

const emptyStats = (): Stats => ({ games: 0, wins: 0, seconds: 0, supers: 0, bonuses: 0, helpers: 0, pranks: 0, leaks: 0, spills: 0 });

function playLevel (source: LevelData, seed: number, setup: Setup, stats: Stats, log: Game[]): void
{
    const eased = applyDifficulty(source, DIFFICULTY, RULES);
    const level = { ...eased, risePerSec: eased.risePerSec * riseFor(source.id, setup.rise), reliefPerTile: eased.reliefPerTile * RELIEF };
    const rng = createSeededRng(seed);
    const botRng = createSeededRng(seed * 7 + 1);
    const luck = createSeededRng(seed * 13 + 5);
    const board = new Board({ cols: level.cols, rows: level.rows, colors: level.colors, rng });
    const run = new RescueRun(level, RULES);
    const threat = run.threat;
    const meter = new SuperMeter({ ...SUPER_METER_RULE, capacity: setup.superCapacity });
    const target = colorIndexOf(level.targetColor);
    const rules = setup.surprises;
    const pranks = rules?.pranks.filter((p) => level.id >= FROM_LEVEL[p]) ?? [];
    const hasBonus = !!rules && level.id >= FROM_LEVEL.helper;
    const hasPrank = !!rules?.prankGap && pranks.length > 0;
    const rainbowShare = rules && level.id >= FROM_LEVEL.rainbow ? rules.rainbowShare : 0;
    const within = ([ from, to ]: Range): number => from + luck() * (to - from);

    let clock = 0;
    let frozen = 0;
    let bonus: { id: number; kind: Bonus } | null = null;
    let prank: { id: number; kind: Prank; timer: number } | null = null;
    let nextBonus = hasBonus ? within(FIRST_BONUS) : Infinity;
    let nextPrank = hasPrank ? within(FIRST_PRANK) : Infinity;

    const posOf = (id: number): Pos | null =>
    {
        let found: Pos | null = null;
        board.grid.forEach((tile, pos) =>
        {
            if (tile?.id === id)
            {
                found = pos;
            }
        });

        return found;
    };
    const endPrank = (): void =>
    {
        prank = null;
        nextPrank = clock + within(rules!.prankGap!);
    };

    /** Хулиган меняет себя местами с соседом — так, чтобы не собрать ряд за игрока. */
    const bullySwap = (id: number): void =>
    {
        const p = posOf(id);

        if (!p)
        {
            return;
        }

        const around = [ [ 0, 1 ], [ 1, 0 ], [ 0, -1 ], [ -1, 0 ] ];
        const shift = Math.floor(luck() * 4);

        for (let i = 0; i < 4; i++)
        {
            const [ dr, dc ] = around[(i + shift) % 4];
            const q = { row: p.row + dr, col: p.col + dc };

            if (!board.grid.get(q))
            {
                continue;
            }

            board.grid.swap(p, q);

            if (!hasMatches(board.grid))
            {
                return;
            }

            board.grid.swap(p, q);
        }
    };

    /** Прошло dt секунд. true — уровень проигран. */
    const pass = (dt: number): boolean =>
    {
        clock += dt;
        const paused = Math.min(frozen, dt);
        const live = dt - paused;
        frozen -= paused;
        run.tick(live);

        if (prank?.kind === 'leak' && (prank.timer -= live) <= 0)
        {
            const extra = Math.min(LEAK_THREAT, LEAK_CEILING - threat.level);
            stats.spills++;

            if (extra > 0)
            {
                threat.tick(extra / level.risePerSec);
            }

            endPrank();
        }
        else if (prank?.kind === 'bully' && (prank.timer -= dt) <= 0)
        {
            prank.timer = BULLY_EVERY_SEC;
            bullySwap(prank.id);
        }

        return threat.reachedTop;
    };

    /** Сюрприз садится на одну из плиток в верхних рядах — там, куда падают новые. */
    const dropSurprises = (): void =>
    {
        const spots: Pos[] = [];
        board.grid.forEach((tile, pos) =>
        {
            if (tile?.special === 'none' && pos.row < 3 && tile.id !== bonus?.id && tile.id !== prank?.id)
            {
                spots.push(pos);
            }
        });
        const take = (): Pos => spots.splice(Math.floor(luck() * spots.length), 1)[0];

        if (hasBonus && !bonus && clock >= nextBonus && spots.length > 0)
        {
            const pos = take();
            const tile = board.grid.get(pos)!;
            const kind: Bonus = luck() < rainbowShare ? 'rainbow' : 'helper';
            bonus = { id: tile.id, kind };
            stats.bonuses++;

            if (kind === 'rainbow')
            {
                // Упрощение: радужная считается плиткой цвета цели (оценка пользы сверху).
                board.grid.set(pos, { ...tile, color: target });

                if (hasMatches(board.grid))
                {
                    board.grid.set(pos, tile);
                }
            }
        }

        if (hasPrank && !prank && clock >= nextPrank && spots.length > 0)
        {
            const kind = pranks[Math.floor(luck() * pranks.length)];
            prank = { id: board.grid.get(take())!.id, kind, timer: kind === 'leak' ? LEAK_SEC : BULLY_EVERY_SEC };
            stats.pranks++;
            stats.leaks += kind === 'leak' ? 1 : 0;
        }
    };

    /** Последствия хода. true — победа. */
    const apply = (steps: readonly CascadeStep[], charge: boolean): boolean =>
    {
        for (let i = 0; i < steps.length; i++)
        {
            let relief = 0;

            for (const { tile } of steps[i].cleared)
            {
                relief += tile.special !== 'colorBomb' && tile.color === target ? 1 : 0;

                if (bonus && tile.id === bonus.id)
                {
                    if (bonus.kind === 'helper')
                    {
                        frozen = HELPER_FREEZE_SEC;
                        stats.helpers++;
                    }

                    bonus = null;
                    nextBonus = clock + within(rules!.bonusGap);
                }

                if (prank && tile.id === prank.id)
                {
                    endPrank();
                }
            }

            run.relieve(relief);

            if (charge)
            {
                meter.addStep(steps[i], i, target);
            }

            if (threat.cleared)
            {
                return true;
            }
        }

        // Липучка отклеивается, когда рядом с ней собрали ряд.
        const stuckAt = prank?.kind === 'sticky' ? posOf(prank.id) : null;

        if (stuckAt && steps[0]?.cleared.some(({ pos }) => Math.abs(pos.row - stuckAt.row) + Math.abs(pos.col - stuckAt.col) === 1))
        {
            endPrank();
        }

        dropSurprises();

        return false;
    };

    const chooseMove = (): { a: Pos; b: Pos } =>
    {
        const all = findPossibleMoves(board.grid);
        const stuck = prank?.kind === 'sticky' ? prank.id : -1;
        let moves = all.filter((m) => board.grid.get(m.a)!.id !== stuck && board.grid.get(m.b)!.id !== stuck);

        if (moves.length === 0)
        {
            // Липучка не должна запирать поле: отпускаем её.
            endPrank();
            moves = all;
        }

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

            let score = 1.5 * result.steps[0].created.length + botRng() * 0.5;

            for (const { tile } of result.steps[0].cleared)
            {
                score += tile.special !== 'colorBomb' && tile.color === target ? 1 : 0;
                score += tile.id === bonus?.id || tile.id === prank?.id ? 1.6 : 0;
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
                    return false;
                }

                run.moved();

                if (apply(board.clearColor(target).steps, false))
                {
                    return true;
                }

                continue;
            }

            const move = chooseMove();
            const result = board.trySwap(move.a, move.b);

            if (!result.valid)
            {
                throw new Error('Бот выбрал недопустимый ход');
            }

            // Сначала идёт время хода, потом засчитывается результат — как в игре.
            if (pass(PACE + 0.35 * (result.steps.length - 1) + rng() - 0.5))
            {
                return false;
            }

            run.moved();

            if (apply(result.steps, true))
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
// --surprises — все варианты и сравнение с «как в игре»; --surprises=2 — только второй вариант.
const only = Number(args.get('surprises'));
const setups = !args.has('surprises') ? [ BASE ] : only >= 1 ? SURPRISE_VARIANTS.slice(only - 1, only) : [ BASE, ...SURPRISE_VARIANTS ];

if (setups.length === 0)
{
    throw new Error(`Вариантов сюрпризов всего ${SURPRISE_VARIANTS.length}`);
}

console.log(`Сложность ${DIFFICULTY}, темп ${PACE} с на ход, ${RUNS} партий на уровень, супер-приём ${USE_SUPER ? 'есть' : 'выключен'}`);

for (const setup of setups)
{
    const total = emptyStats();
    const log: Game[] = [];
    console.log(`\n${setup.name} (лапка ${setup.superCapacity}, рост угрозы ×${setup.rise}${RAMP ? ` плавно с ${RAMP[0]} по ${RAMP[1]}` : ''})`);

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
    console.log(`  Итого    побед ${((100 * total.wins) / total.games).toFixed(1)}%   партия ${(total.seconds / total.games).toFixed(0)} с, супер-приёмов ${per(total.supers)}`
        + (setup.surprises ? `, бонусов ${per(total.bonuses)} (помощник сработал ${per(total.helpers)}), шалостей ${per(total.pranks)}, протечек пролилось ${total.spills} из ${total.leaks}` : ''));
    const lengths = log.map((g) => g.seconds).sort((a, b) => a - b);
    const at = (q: number): string => lengths[Math.min(lengths.length - 1, Math.floor(q * lengths.length))].toFixed(0);
    console.log(`  Длина    половина партий до ${at(0.5)} с, 9 из 10 до ${at(0.9)} с, самая долгая ${at(1)} с`);
    const won = log.filter((g) => g.won);
    const share = (stars: Stars): string => `${Math.round((100 * won.filter((g) => g.stars === stars).length) / Math.max(1, won.length))}%`;
    console.log(`  Звёзды   ★★★ ${share(3)}  ★★ ${share(2)}  ★ ${share(1)} (среди побед)`);
}
