import type Phaser from 'phaser';
import { TEX } from '../../assets/textureKeys';
import { LiquidThreatRenderer } from './LiquidThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

/** Вода: голубая полупрозрачная жидкость с пузырьками. */
export class WaterThreatRenderer extends LiquidThreatRenderer
{
    readonly type = 'water' as const;

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, {
            bodyColor: 0x3aa6ff,
            bodyAlpha: 0.72,
            backColor: 0x1f6fc4,
            surfaceColor: 0xc8ecff,
            waveAmplitude: 5,
            waveLength: 46,
            waveSpeed: 2.2,
            particleTexture: TEX.particleBubble,
            particleTints: [ 0xffffff, 0xd6f1ff ],
            particleMode: 'bubbles',
            particleRate: 9
        }, initialLevel);
    }
}
