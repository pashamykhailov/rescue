import Phaser from 'phaser';
import { TEX } from '../../assets/textureKeys';
import { LiquidThreatRenderer } from './LiquidThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

const BUBBLES = 6;
const CRUSTS = 7;
const SHIMMER_LINES = 3;
/** Длина штриха марева и шаг между штрихами. */
const SHIMMER_DASH = 64;
const SHIMMER_GAP = 130;
/** Высота тёплого света на стене над поверхностью. */
const WASH_HEIGHT = 270;

/**
 * Лава (макет dir-mix, вечерний мир): светящаяся густая жидкость — яркая кромка с ореолом,
 * у поверхности золотые полосы, ниже градиент в красный и к дну в густое вино (непрозрачно:
 * кубики под королём не просвечивают). Горячие прожилки, плавающая корка, лопающиеся пузыри,
 * угольки (эмиттер с пулом, ADD), марево над поверхностью и тёплый свет на стене, растущий с уровнем.
 * Все параметры случайностей задаются один раз; в кадре ничего не создаётся.
 */
export class LavaThreatRenderer extends LiquidThreatRenderer
{
    readonly type = 'lava' as const;

    /** Свет лавы на стене: за цифрой угрозы, над обоями. */
    private readonly wash: Phaser.GameObjects.Image;
    private readonly bubbleX = new Float32Array(BUBBLES);
    private readonly bubbleSpeed = new Float32Array(BUBBLES);
    private readonly bubbleOffset = new Float32Array(BUBBLES);
    private readonly crustX = new Float32Array(CRUSTS);
    private readonly crustY = new Float32Array(CRUSTS);
    private readonly crustW = new Float32Array(CRUSTS);
    private readonly crustH = new Float32Array(CRUSTS);
    private readonly crustSpeed = new Float32Array(CRUSTS);
    private readonly crustAlpha = new Float32Array(CRUSTS);

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, {
            bodyColor: 0xff7a22,
            // Непрозрачная: под поверхностью ничего не просвечивает (кубики, ноги короля).
            bodyAlpha: 1,
            backColor: 0xb3301c,
            backLift: 9,
            surfaceColor: 0xfff1b0,
            surfaceAlpha: 1,
            surfaceWidth: 6,
            surfaceGlow: [
                { color: 0xff8a2a, alpha: 0.16, width: 30 },
                { color: 0xffb13b, alpha: 0.32, width: 15 }
            ],
            waveAmplitude: 6,
            waveLength: 41,
            waveSpeed: 1.15,
            bands: [
                { color: 0xffb13b, alpha: 0.95, height: 24 },
                { color: 0xffe27a, alpha: 0.9, height: 8 }
            ],
            depthTexture: TEX.lavaDepth,
            depthOffset: 20,
            streaks: { count: 3, color: 0xffe27a, alpha: 0.3, width: 4, first: 42, spacing: 52 },
            particleMode: 'embers',
            particleTexture: TEX.glowDot,
            particleTints: [ 0xffffff, 0xffe0a0, 0xffb070 ],
            particleRate: 18
        }, initialLevel);

        const width = area.right - area.left;

        this.wash = scene.add.image(area.left, area.bottomY, TEX.wallWash)
            .setOrigin(0, 1)
            .setTint(0xff6a24)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(area.depthWall)
            .setVisible(false);

        for (let i = 0; i < BUBBLES; i++)
        {
            this.bubbleX[i] = area.left + 36 + Phaser.Math.FloatBetween(0, width - 72);
            this.bubbleSpeed[i] = Phaser.Math.FloatBetween(0.45, 0.85);
            this.bubbleOffset[i] = Phaser.Math.FloatBetween(0, 1);
        }

        for (let i = 0; i < CRUSTS; i++)
        {
            this.crustX[i] = Phaser.Math.FloatBetween(0, width + 120);
            this.crustY[i] = Phaser.Math.FloatBetween(0, 1);
            this.crustW[i] = Phaser.Math.FloatBetween(52, 96);
            this.crustH[i] = Phaser.Math.FloatBetween(7, 12);
            this.crustSpeed[i] = Phaser.Math.FloatBetween(11, 26);
            this.crustAlpha[i] = Phaser.Math.FloatBetween(0.16, 0.28);
        }
    }

    override destroy (): void
    {
        this.wash.destroy();
        super.destroy();
    }

    protected override hideExtras (): void
    {
        // Базовый конструктор рисует первый кадр раньше, чем созданы поля этого класса.
        this.wash?.setVisible(false);
    }

    protected override drawExtras (g: Phaser.GameObjects.Graphics, t: number, surfaceY: number): void
    {
        // Базовый конструктор рисует первый кадр раньше, чем созданы поля этого класса.
        if (!this.wash)
        {
            return;
        }

        const { left, right, bottomY } = this.area;
        const width = right - left;
        const depth = bottomY - surfaceY;
        const level = this.shownLevel;

        // Тёплый свет на стене: от поверхности вверх, сильнее с ростом лавы, чуть дышит.
        this.wash
            .setVisible(true)
            .setPosition(left, surfaceY + 6)
            .setDisplaySize(width, WASH_HEIGHT)
            .setAlpha(Math.min(0.8, (0.34 + 0.42 * level) * (0.92 + 0.08 * Math.sin(t * 2.3))));

        // Плавающая корка: тёмные вытянутые пятна у поверхности.
        if (depth > 26)
        {
            const band = Math.min(70, depth - 22);

            for (let i = 0; i < CRUSTS; i++)
            {
                const x = left + ((this.crustX[i] + t * this.crustSpeed[i]) % (width + 120)) - 60;
                g.fillStyle(0x96241a, this.crustAlpha[i]);
                g.fillEllipse(x, surfaceY + 18 + this.crustY[i] * band, this.crustW[i], this.crustH[i]);
            }
        }

        // Лопающиеся пузыри: купол растёт на поверхности, потом расходится кольцом.
        for (let i = 0; i < BUBBLES; i++)
        {
            const bx = this.bubbleX[i];
            const k = (t * this.bubbleSpeed[i] + this.bubbleOffset[i]) % 1;
            const by = this.waveY(bx, t, 0) + 3;

            if (k < 0.8)
            {
                const r = 4 + k * 15;
                g.fillStyle(0xffb13b, 1);
                g.beginPath();
                g.arc(bx, by, r, Math.PI, 0, false);
                g.closePath();
                g.fillPath();
                g.fillStyle(0xfff1b0, 0.9);
                g.fillCircle(bx - r * 0.35, by - r * 0.5, r * 0.25);
            }
            else
            {
                const kk = (k - 0.8) / 0.2;
                g.lineStyle(2.5, 0xffe27a, 0.9 * (1 - kk));
                g.beginPath();
                g.arc(bx, by, 15 + kk * 15, Math.PI, 0, false);
                g.strokePath();
            }
        }

        // Марево над поверхностью: короткие прозрачные волнистые штрихи, плывущие вбок.
        for (let j = 0; j < SHIMMER_LINES; j++)
        {
            const lift = 14 + j * 13;
            const drift = (t * (16 + j * 9) + j * 47) % SHIMMER_GAP;
            g.lineStyle(2.5, 0xffd08a, 0.16 - j * 0.035);

            for (let x0 = left - SHIMMER_GAP + drift; x0 < right; x0 += SHIMMER_GAP)
            {
                g.beginPath();

                for (let s = 0; s <= 4; s++)
                {
                    const x = Phaser.Math.Clamp(x0 + (s * SHIMMER_DASH) / 4, left, right);
                    const y = this.waveY(x, t, 0) - lift + Math.sin(x * 0.09 + t * 7 + j * 2) * 2.5;

                    if (s === 0)
                    {
                        g.moveTo(x, y);
                    }
                    else
                    {
                        g.lineTo(x, y);
                    }
                }

                g.strokePath();
            }
        }
    }
}
