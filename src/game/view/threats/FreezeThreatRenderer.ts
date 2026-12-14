import type Phaser from 'phaser';
import { PlaceholderThreatRenderer } from './PlaceholderThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

/** Угроза «freeze»: пока заглушка. Настоящая отрисовка — задача на будущее. */
export class FreezeThreatRenderer extends PlaceholderThreatRenderer
{
    readonly type = 'freeze' as const;

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, 0x9fe3ff, 'Мороз', initialLevel);
    }
}
