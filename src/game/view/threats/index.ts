import type Phaser from 'phaser';
import type { ThreatType } from '../../../core/level';
import type { HeroView } from '../HeroView';
import type { ThreatArea, ThreatRenderer, ThreatRendererFactory } from './ThreatRenderer';
import { BlizzardThreatRenderer } from './scene/BlizzardThreatRenderer';
import { GorgeThreatRenderer } from './scene/GorgeThreatRenderer';
import { RocketThreatRenderer } from './scene/RocketThreatRenderer';
import { TempleThreatRenderer } from './scene/TempleThreatRenderer';
import { SeaThreatRenderer } from './scene/SeaThreatRenderer';
import { VolcanoThreatRenderer } from './scene/VolcanoThreatRenderer';

export type { ThreatArea, ThreatRenderer } from './ThreatRenderer';

/**
 * Реестр рендереров угроз. Тип Record заставляет TypeScript требовать запись
 * для каждого значения из THREAT_TYPES: забыть новый тип не получится.
 */
const FACTORIES: Record<ThreatType, ThreatRendererFactory> = {
    water: (scene, area, hero) => new SeaThreatRenderer(scene, area, hero),
    lava: (scene, area, hero) => new VolcanoThreatRenderer(scene, area, hero),
    sand: (scene, area, hero) => new TempleThreatRenderer(scene, area, hero),
    snow: (scene, area, hero) => new BlizzardThreatRenderer(scene, area, hero),
    vines: (scene, area, hero) => new GorgeThreatRenderer(scene, area, hero),
    air: (scene, area, hero) => new RocketThreatRenderer(scene, area, hero),
    fire: (scene, area, hero) => new VolcanoThreatRenderer(scene, area, hero),
    freeze: (scene, area, hero) => new BlizzardThreatRenderer(scene, area, hero),
    crush: (scene, area, hero) => new SeaThreatRenderer(scene, area, hero)
};

export function createThreatRenderer (type: ThreatType, scene: Phaser.Scene, area: ThreatArea, hero: HeroView): ThreatRenderer
{
    return FACTORIES[type](scene, area, hero);
}
