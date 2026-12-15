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
}

/**
 * Правила забега. Подобраны ботом (npm run balance -- --mode=calm|normal|brave) при темпе 3,85 / 4,8 / 6 с на ход:
 * calm — 100/100/100 % побед, normal — 100/100/98 %, brave — 99/98/94 % (скорости снижены после игры на устройстве: «напрягает»). Менять — только с прогоном бота до и после.
 */
export const RUN_RULES: RunRules = {
    rise: { calm: 1, normal: 1.2, brave: 1.4 },
    startBonus: 0.1,
    startMax: 0.55,
    waitSec: 3.5,
    waitRate: 0.2,
    softFromSec: 120,
    softPerMin: 0.5,
    hotLine: 0.6,
    hotSec: 10,
    criticalLine: 0.85,
    criticalSec: 5
};

/** Уровень с поправкой на выбранную сложность: старт и скорость роста угрозы. */
export function applyDifficulty (level: LevelData, difficulty: Difficulty, rules: RunRules = RUN_RULES): LevelData
{
    return {
        ...level,
        startThreat: Math.max(level.startThreat, Math.min(rules.startMax, level.startThreat + rules.startBonus)),
        risePerSec: level.risePerSec * rules.rise[difficulty]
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
    private sinceMoveSec = 0;
    private hotSec = 0;
    private criticalSec = 0;

    constructor (level: LevelData, rules: RunRules = RUN_RULES)
    {
        this.threat = new ThreatMeter(level);
        this.risePerSec = level.risePerSec;
        this.rules = rules;
    }

    /** Игрок сделал ход: угроза снова растёт в полную силу. */
    moved (): void
    {
        this.sinceMoveSec = 0;
    }

    /** Прошло dtSec секунд игры (пауза, заставка и выбор цвета сюда не входят). */
    tick (dtSec: number): void
    {
        if (dtSec <= 0)
        {
            return;
        }

        // До waitSec после хода — полная скорость, дальше — доля waitRate.
        const full = Math.min(dtSec, Math.max(0, this.rules.waitSec - this.sinceMoveSec));
        this.grow(full, this.risePerSec);
        this.grow(dtSec - full, this.risePerSec * this.rules.waitRate, this.rules.waitRate);
        this.sinceMoveSec += dtSec;
        this.playedSec += dtSec;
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
