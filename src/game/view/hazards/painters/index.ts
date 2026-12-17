import type { HazardKind } from '../../../../core';
import type { HazardPainter } from '../painter';
import { FallPainter } from './FallPainter';
import { HolePainter } from './HolePainter';
import { IcePainter } from './IcePainter';
import { SandPainter } from './SandPainter';
import { WavePainter } from './WavePainter';

/** Рисунок каждой беды. Новая беда — новая строка (TypeScript не даст забыть). */
export const PAINTERS: { readonly [K in HazardKind]: () => HazardPainter } = {
    wave: () => new WavePainter(false),
    lava: () => new WavePainter(true),
    sand: () => new SandPainter(),
    ice: () => new IcePainter(),
    fall: () => new FallPainter(),
    hole: () => new HolePainter()
};
