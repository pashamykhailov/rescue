import type Phaser from 'phaser';
import { PlaceholderThreatRenderer } from './PlaceholderThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

/** Угроза «crush»: пока заглушка. Настоящая отрисовка — задача на будущее. */
export class CrushThreatRenderer extends PlaceholderThreatRenderer
{
    readonly type = 'crush' as const;

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, 0x8a8f99, 'Пресс', initialLevel);
    }
}
