import type Phaser from 'phaser';
import { TEX } from '../../assets/textureKeys';
import { LiquidThreatRenderer } from './LiquidThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

/**
 * Вода (макет dir-mix): тёмно-синяя задняя волна за мишкой, бирюзовая полупрозрачная передняя
 * со светлой полосой у поверхности и темнее ко дну, волнистые блики, пузырьки-колечки, белая кромка.
 */
export class WaterThreatRenderer extends LiquidThreatRenderer
{
    readonly type = 'water' as const;

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, {
            bodyColor: 0x22b8e0,
            bodyAlpha: 0.66,
            backColor: 0x0d86bf,
            backLift: 9,
            surfaceColor: 0xffffff,
            surfaceAlpha: 0.85,
            surfaceWidth: 7,
            waveAmplitude: 5,
            waveLength: 41,
            waveSpeed: 2.1,
            bands: [
                { color: 0x5fd6f0, alpha: 0.35, height: 26 },
                { color: 0x5fd6f0, alpha: 0.45, height: 11 }
            ],
            depthTexture: TEX.waterDepth,
            streaks: { count: 3, color: 0xffffff, alpha: 0.16, width: 5, first: 48, spacing: 55 },
            particleMode: 'bubbles',
            particleTexture: TEX.waterBubble,
            particleTints: [ 0xffffff ],
            particleRate: 14
        }, initialLevel);
    }
}
