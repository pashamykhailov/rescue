import { FALL_RULES } from './waterfall';
import type { FallRules } from './waterfall';
import { HOLE_RULES } from './hole';
import type { HoleRules } from './hole';
import { ICE_RULES } from './ice';
import type { IceRules } from './ice';
import { LAVA_RULES } from './lava';
import type { LavaRules } from './lava';
import { SAND_RULES } from './sand';
import type { SandRules } from './sand';
import { WAVE_RULES } from './wave';
import type { WaveRules } from './wave';

/** Все числа беды на поле в одном месте: общие и по видам (у каждого вида — свой блок из его файла). */
export interface HazardRules
{
    /** С какого уровня беда выходит на поле (первые уровни — учимся играть). */
    readonly fromLevel: number;
    /** Ступень уходит вниз только на столько ниже порога — не мигает. */
    readonly hysteresis: number;
    /** Выше этой угрозы беда сама не поднимает (ожог, унесённая фишка) — сама не добивает. */
    readonly ceiling: number;
    /** Беда забрала фишку цвета цели: на сколько подскакивает угроза. */
    readonly lostTarget: number;
    readonly wave: WaveRules;
    readonly lava: LavaRules;
    readonly sand: SandRules;
    readonly ice: IceRules;
    readonly fall: FallRules;
    readonly hole: HoleRules;
}

/** Менять — только с прогоном бота (npm run balance) до и после. */
export const HAZARD_RULES: HazardRules = {
    fromLevel: 3,
    hysteresis: 0.03,
    ceiling: 0.97,
    lostTarget: 0.01,
    wave: WAVE_RULES,
    lava: LAVA_RULES,
    sand: SAND_RULES,
    ice: ICE_RULES,
    fall: FALL_RULES,
    hole: HOLE_RULES
};
