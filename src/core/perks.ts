import type { LevelData } from './level';
import type { RunRules } from './rescueRun';
import { RUN_RULES } from './rescueRun';
import type { SuperMeterRule } from './superMeter';
import { SUPER_METER_RULE } from './superMeter';
import type { SurpriseRules } from './surprises';
import { SURPRISE_RULES } from './surprises';
import type { TalentLevels } from './talents';
import { NO_TALENTS, talentValue } from './talents';
import type { WearSlot, Worn } from './wear';
import { NOTHING_WORN, wearItem } from './wear';

/** С какого уровня работает «Второй шанс». */
export const SECOND_CHANCE_LEVEL = 30;
/** Ниже этой отметки шапка стартовую угрозу не опускает. */
const MIN_START = 0.1;

/** Правила одного забега с учётом талантов и одежды. Их берут и игра, и бот. */
export interface Perks
{
    readonly level: LevelData;
    readonly run: RunRules;
    readonly surprises: SurpriseRules;
    readonly meter: SuperMeterRule;
    /** Очки лапки на старте и за собранную радужную фишку. */
    readonly startCharge: number;
    readonly rainbowCharge: number;
}

/** level — уже после applyDifficulty. */
export function applyPerks (level: LevelData, talents: TalentLevels = NO_TALENTS, worn: Worn = NOTHING_WORN, rules: RunRules = RUN_RULES): Perks
{
    const wear = (slot: WearSlot): number => wearItem(slot, worn[slot])?.value ?? 0;
    const capacity = talentValue('paw', talents.paw);
    // «Бонусы чаще»: среднее ожидание — из таланта, разброс вокруг него прежний.
    const [ from, to ] = SURPRISE_RULES.bonusGap;
    const shift = talentValue('often', talents.often) - (from + to) / 2;

    return {
        level: {
            ...level,
            startThreat: Math.min(level.startThreat, Math.max(MIN_START, level.startThreat - wear('hat') / 100)),
            risePerSec: level.risePerSec * (1 - talentValue('slow', talents.slow) / 100),
            reliefPerTile: level.reliefPerTile * (1 + wear('suit') / 100)
        },
        run: {
            ...rules,
            waitSec: Math.max(0, rules.waitSec - wear('hand')),
            secondChanceTo: level.id >= SECOND_CHANCE_LEVEL ? rules.secondChanceTo : null
        },
        surprises: {
            ...SURPRISE_RULES,
            helperSec: talentValue('long', talents.long),
            bonusGap: [ from + shift, to + shift ],
            leakThreat: SURPRISE_RULES.leakThreat * (1 - wear('back') / 100)
        },
        meter: { ...SUPER_METER_RULE, capacity },
        startCharge: Math.round(capacity * talentValue('warm', talents.warm) / 100),
        rainbowCharge: Math.round(capacity * talentValue('rain', talents.rain) / 100)
    };
}
