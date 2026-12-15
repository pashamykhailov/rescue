import type Phaser from 'phaser';
import type { ThreatType } from '../../../core/level';
import { AirThreatRenderer } from './AirThreatRenderer';
import { CrushThreatRenderer } from './CrushThreatRenderer';
import { FireThreatRenderer } from './FireThreatRenderer';
import { FreezeThreatRenderer } from './FreezeThreatRenderer';
import { LavaThreatRenderer } from './LavaThreatRenderer';
import { SandThreatRenderer } from './SandThreatRenderer';
import { SnowThreatRenderer } from './SnowThreatRenderer';
import type { ThreatArea, ThreatRenderer, ThreatRendererFactory } from './ThreatRenderer';
import { VinesThreatRenderer } from './VinesThreatRenderer';
import { WaterThreatRenderer } from './WaterThreatRenderer';

export type { ThreatArea, ThreatRenderer } from './ThreatRenderer';

/**
 * Реестр рендереров угроз. Тип Record заставляет TypeScript требовать запись
 * для каждого значения из THREAT_TYPES: забыть новый тип не получится.
 */
const FACTORIES: Record<ThreatType, ThreatRendererFactory> = {
    water: (scene, area) => new WaterThreatRenderer(scene, area),
    lava: (scene, area) => new LavaThreatRenderer(scene, area),
    sand: (scene, area) => new SandThreatRenderer(scene, area),
    snow: (scene, area) => new SnowThreatRenderer(scene, area),
    vines: (scene, area) => new VinesThreatRenderer(scene, area),
    air: (scene, area) => new AirThreatRenderer(scene, area),
    fire: (scene, area) => new FireThreatRenderer(scene, area),
    freeze: (scene, area) => new FreezeThreatRenderer(scene, area),
    crush: (scene, area) => new CrushThreatRenderer(scene, area)
};

export function createThreatRenderer (type: ThreatType, scene: Phaser.Scene, area: ThreatArea): ThreatRenderer
{
    return FACTORIES[type](scene, area);
}
