import type { WorldId } from '../chapters';
import { HoleHazard } from './hole';
import { IceHazard } from './ice';
import { LavaHazard } from './lava';
import type { HazardRules } from './rules';
import { SandHazard } from './sand';
import type { BoardHazard, HazardDeps, HazardKind } from './types';
import { WaterfallHazard } from './waterfall';
import { WaveHazard } from './wave';

/** Какая беда у какого мира. Другой мир — другая строка; одну беду можно дать нескольким мирам. */
export const HAZARD_OF: Readonly<Record<WorldId, HazardKind>> = {
    water: 'wave', lava: 'lava', sand: 'sand', snow: 'ice', vines: 'fall', air: 'hole'
};

/** Как создать беду каждого вида. Новый вид — новая строка (TypeScript не даст забыть). */
export const HAZARD_MAKERS: { readonly [K in HazardKind]: (deps: HazardDeps, rules: HazardRules) => BoardHazard } = {
    wave: (d, r) => new WaveHazard(d, r.wave),
    lava: (d, r) => new LavaHazard(d, r.lava),
    sand: (d, r) => new SandHazard(d, r.sand),
    ice: (d, r) => new IceHazard(d, r.ice),
    fall: (d, r) => new WaterfallHazard(d, r.fall),
    hole: (d, r) => new HoleHazard(d, r.hole)
};
