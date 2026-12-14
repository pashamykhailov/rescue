import type Phaser from 'phaser';
import { TEX } from '../../assets/textureKeys';
import { LiquidThreatRenderer } from './LiquidThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

/** Лава: густая оранжевая жидкость с медленной волной и искрами над поверхностью. */
export class LavaThreatRenderer extends LiquidThreatRenderer
{
    readonly type = 'lava' as const;

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, {
            bodyColor: 0xff6a1a,
            bodyAlpha: 0.9,
            backColor: 0xb3260f,
            surfaceColor: 0xffd25a,
            waveAmplitude: 4,
            waveLength: 64,
            waveSpeed: 1.1,
            particleTexture: TEX.particleSpark,
            particleTints: [ 0xffe066, 0xffa53a, 0xff5a1f ],
            particleMode: 'sparks',
            particleRate: 14
        }, initialLevel);
    }
}
