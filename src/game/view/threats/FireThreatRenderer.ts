import type Phaser from 'phaser';
import { PlaceholderThreatRenderer } from './PlaceholderThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

/** Угроза «fire»: пока заглушка. Настоящая отрисовка — задача на будущее. */
export class FireThreatRenderer extends PlaceholderThreatRenderer
{
    readonly type = 'fire' as const;

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, 0xff8a1a, 'Огонь', initialLevel);
    }
}
