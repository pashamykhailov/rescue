import type { LevelData } from './level';
import { ThreatMeter } from './threat';

/** Сложность, которую выбирает игрок: «Спокойно», «Обычно», «Смело». Отличаются только скоростью роста угрозы. */
export const DIFFICULTIES = [ 'calm', 'normal', 'brave' ] as const;
export type Difficulty = typeof DIFFICULTIES[number];
export const DEFAULT_DIFFICULTY: Difficulty = 'normal';

export type Stars = 1 | 2 | 3;

export interface RunRules
{
    /** Во сколько раз быстрее растёт угроза, чем записано в уровне. */
    readonly rise: Readonly<Record<Difficulty, number>>;
    /** Плавное ускорение к поздним уровням: до from — ×1, к уровню to набирает ×rise, дальше ×rise. */
    readonly late: { readonly from: number; readonly to: number; readonly rise: number };
    /** Прибавка к стартовой угрозе и потолок — чтобы уровень не начинался выше линии паники. */
    readonly startBonus: number;
    readonly startMax: number;
    /** Угроза ждёт раздумий: через waitSec после прошлого хода растёт лишь в долю waitRate обычной скорости. */
    readonly waitSec: number;
    readonly waitRate: number;
    /** Мягкая концовка: с секунды softFromSec фишка цели сбивает всё больше (+softPerMin за каждую минуту). */
    readonly softFromSec: number;
    readonly softPerMin: number;
    /** Звёзды: дольше criticalSec выше criticalLine — одна; дольше hotSec выше hotLine — две; иначе три. */
    readonly hotLine: number;
    readonly hotSec: number;
    readonly criticalLine: number;
    readonly criticalSec: number;
    /** «Второй шанс»: один раз за забег угроза, дойдя до верха, отступает до этой отметки; null — выключен. */
    readonly secondChanceTo: number | null;
}

/**
 * Правила забега. Подобраны ботом (npm run balance -- --mode=calm|normal|brave) при темпе 3,85 / 4,8 / 6 с на ход:
 * без покупок, уровни 11–15, 26–35, 51–55: calm — 100/100/99 % побед, normal — 97/96/91 %, brave — 88/84/77 %.
 * Менять — только с прогоном бота до и после.
 */
export const RUN_RULES: RunRules = {
    rise: { calm: 1, normal: 1.2, brave: 1.4 },
    late: { from: 10, to: 35, rise: 1.4 },
    startBonus: 0.1,
    startMax: 0.55,
    waitSec: 3.5,
    waitRate: 0.2,
    softFromSec: 120,
    softPerMin: 0.5,
    hotLine: 0.6,
    hotSec: 10,
    criticalLine: 0.85,
    criticalSec: 5,
    secondChanceTo: 0.8
};

/** Во сколько раз быстрее растёт угроза на уровне id, чем на первых уровнях. */
export function lateRise (id: number, { from, to, rise }: RunRules['late'] = RUN_RULES.late): number
{
    return 1 + (rise - 1) * Math.min(1, Math.max(0, (id - from) / (to - from)));
}

/** Уровень с поправкой на выбранную сложность: старт и скорость роста угрозы. */
export function applyDifficulty (level: LevelData, difficulty: Difficulty, rules: RunRules = RUN_RULES): LevelData
{
    return {
        ...level,
        startThreat: Math.max(level.startThreat, Math.min(rules.startMax, level.startThreat + rules.startBonus)),
        risePerSec: level.risePerSec * rules.rise[difficulty] * lateRise(level.id, rules.late)
    };
}

/**
 * Один забег уровня: угроза, ожидание раздумий, мягкая концовка и звёзды. Обратного отсчёта нет:
 * победа — угроза 0 (cleared), поражение — угроза 1 (reachedTop). Уровень передавать уже после applyDifficulty.
 */
export class RescueRun
{
    readonly threat: ThreatMeter;
    private readonly risePerSec: number;
    private readonly rules: RunRules;
    private playedSec = 0;
    private moveCount = 0;
    private sinceMoveSec = 0;
    private hotSec = 0;
    private criticalSec = 0;
    private chanceUsed = false;

    constructor (level: LevelData, rules: RunRules = RUN_RULES)
    {
        this.threat = new ThreatMeter(level);
        this.risePerSec = level.risePerSec;
        this.rules = rules;
    }

    /** Сколько секунд шла игра (без заставки, пауз и выбора цвета). */
    get seconds (): number
    {
        return this.playedSec;
    }

    /** Сколько ходов сделано (удар лапки — тоже ход). */
    get moves (): number
    {
        return this.moveCount;
    }

    /** Игрок сделал ход: угроза снова растёт в полную силу. */
    moved (): void
    {
        this.moveCount++;
        this.sinceMoveSec = 0;
    }

    /** Прошло dtSec секунд игры (пауза, заставка и выбор цвета сюда не входят). true — только что сработал «Второй шанс». */
    tick (dtSec: number): boolean
    {
        if (dtSec <= 0)
        {
            return false;
        }

        // До waitSec после хода — полная скорость, дальше — доля waitRate.
        const full = Math.min(dtSec, Math.max(0, this.rules.waitSec - this.sinceMoveSec));
        this.grow(full, this.risePerSec);
        this.grow(dtSec - full, this.risePerSec * this.rules.waitRate, this.rules.waitRate);
        this.sinceMoveSec += dtSec;
        this.playedSec += dtSec;

        if (!this.threat.reachedTop || this.chanceUsed || this.rules.secondChanceTo === null)
        {
            return false;
        }

        this.chanceUsed = true;
        this.threat.drop(this.rules.secondChanceTo);

        return true;
    }

    /** Собрано tiles фишек цели. */
    relieve (tiles: number): void
    {
        this.threat.relieve(tiles * this.tileStrength);
    }

    /** Во сколько раз сильнее обычного сбивает угрозу фишка цели (1 — до мягкой концовки). */
    get tileStrength (): number
    {
        return 1 + this.rules.softPerMin * Math.max(0, this.playedSec - this.rules.softFromSec) / 60;
    }

    /** Сколько звёзд будет, если победить прямо сейчас. */
    get stars (): Stars
    {
        if (this.criticalSec > this.rules.criticalSec)
        {
            return 1;
        }

        return this.hotSec > this.rules.hotSec ? 2 : 3;
    }

    private grow (sec: number, perSec: number, share = 1): void
    {
        if (sec <= 0)
        {
            return;
        }

        const from = this.threat.level;
        const above = (line: number): number => from >= line ? sec : perSec > 0 ? Math.max(0, sec - (line - from) / perSec) : 0;
        this.hotSec += above(this.rules.hotLine);
        this.criticalSec += above(this.rules.criticalLine);
        this.threat.tick(sec * share);
    }
}
