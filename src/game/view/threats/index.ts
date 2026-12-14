import type Phaser from 'phaser';
import type { ThreatType } from '../../../core/level';
import { CrushThreatRenderer } from './CrushThreatRenderer';
import { FireThreatRenderer } from './FireThreatRenderer';
import { FreezeThreatRenderer } from './FreezeThreatRenderer';
import { LavaThreatRenderer } from './LavaThreatRenderer';
import type { ThreatArea, ThreatRenderer, ThreatRendererFactory } from './ThreatRenderer';
import { WaterThreatRenderer } from './WaterThreatRenderer';

export type { ThreatArea, ThreatRenderer } from './ThreatRenderer';

/**
 * Реестр рендереров угроз. Тип Record заставляет TypeScript требовать запись
 * для каждого значения из THREAT_TYPES: забыть новый тип не получится.
 */
const FACTORIES: Record<ThreatType, ThreatRendererFactory> = {
    water: (scene, area) => new WaterThreatRenderer(scene, area),
    lava: (scene, area) => new LavaThreatRenderer(scene, area),
    fire: (scene, area) => new FireThreatRenderer(scene, area),
    freeze: (scene, area) => new FreezeThreatRenderer(scene, area),
    crush: (scene, area) => new CrushThreatRenderer(scene, area)
};

export function createThreatRenderer (type: ThreatType, scene: Phaser.Scene, area: ThreatArea): ThreatRenderer
{
    return FACTORIES[type](scene, area);
}
