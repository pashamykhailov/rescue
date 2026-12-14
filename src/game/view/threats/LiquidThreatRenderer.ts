import Phaser from 'phaser';
import type { ThreatType } from '../../../core/level';
import type { ThreatArea, ThreatRenderer } from './ThreatRenderer';
import { threatLineY } from './ThreatRenderer';

/** Параметры жидкости. Вода и лава отличаются только ими. */
export interface LiquidStyle
{
    readonly bodyColor: number;
    readonly bodyAlpha: number;
    readonly backColor: number;
    readonly surfaceColor: number;
    readonly waveAmplitude: number;
    readonly waveLength: number;
    /** Радиан в секунду. */
    readonly waveSpeed: number;
    readonly particleTexture: string;
    readonly particleTints: number[];
    /** bubbles — пузырьки поднимаются внутри жидкости; sparks — искры вылетают с поверхности. */
    readonly particleMode: 'bubbles' | 'sparks';
    /** Частиц в секунду на всю ширину. */
    readonly particleRate: number;
}

const WAVE_POINTS = 28;

/**
 * Жидкость: анимированный прямоугольник с волной сверху (физики нет).
 * Две волны: задняя (за королём, темнее) и передняя (перед ним, полупрозрачная).
 */
export abstract class LiquidThreatRenderer implements ThreatRenderer
{
    abstract readonly type: ThreatType;

    protected readonly scene: Phaser.Scene;
    protected readonly area: ThreatArea;
    protected readonly style: LiquidStyle;

    private readonly back: Phaser.GameObjects.Graphics;
    private readonly front: Phaser.GameObjects.Graphics;
    private readonly particles: Phaser.GameObjects.Particles.ParticleEmitter;
    /** Переиспользуемые точки контура, чтобы не создавать объекты каждый кадр. */
    private readonly backPts: Phaser.Math.Vector2[];
    private readonly frontPts: Phaser.Math.Vector2[];
    private readonly surfacePts: Phaser.Math.Vector2[];
    private target = 0;
    private shown = 0;
    private ripple = 0;
    private emitDebt = 0;

    constructor (scene: Phaser.Scene, area: ThreatArea, style: LiquidStyle, initialLevel = 0)
    {
        this.scene = scene;
        this.area = area;
        this.style = style;
        this.target = initialLevel;
        this.shown = initialLevel;

        const make = (n: number) => Array.from({ length: n }, () => new Phaser.Math.Vector2());
        this.backPts = make(WAVE_POINTS + 2);
        this.frontPts = make(WAVE_POINTS + 2);
        this.surfacePts = make(WAVE_POINTS);

        this.back = scene.add.graphics().setDepth(area.depthBack);
        this.front = scene.add.graphics().setDepth(area.depthFront);

        const sparks = style.particleMode === 'sparks';

        this.particles = scene.add.particles(0, 0, style.particleTexture, {
            emitting: false,
            lifespan: sparks ? { min: 450, max: 900 } : { min: 700, max: 1500 },
            speedX: sparks ? { min: -70, max: 70 } : { min: -8, max: 8 },
            speedY: sparks ? { min: -320, max: -150 } : { min: -55, max: -25 },
            gravityY: sparks ? 520 : 0,
            scale: sparks ? { start: 0.9, end: 0.1 } : { start: 0.5, end: 1 },
            alpha: sparks ? { start: 1, end: 0 } : { start: 0.9, end: 0 },
            tint: style.particleTints,
            blendMode: sparks ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL,
            reserve: 60
        }).setDepth(area.depthFront + 0.5);

        this.draw(0);
    }

    setLevel (level: number): void
    {
        this.target = Phaser.Math.Clamp(level, 0, 1);
    }

    pulse (amount: number): void
    {
        this.ripple = Math.min(1, this.ripple + 0.25 + amount * 6);
    }

    update (time: number, delta: number): void
    {
        // Плавно догоняем целевой уровень (независимо от частоты кадров).
        const k = 1 - Math.exp(-delta / 140);
        this.shown += (this.target - this.shown) * k;
        this.ripple = Math.max(0, this.ripple - delta / 900);

        this.draw(time / 1000);
        this.emit(delta);
    }

    destroy (): void
    {
        this.back.destroy();
        this.front.destroy();
        this.particles.destroy();
    }

    private waveY (x: number, t: number, phase: number): number
    {
        const s = this.style;
        const amp = s.waveAmplitude * (1 + this.ripple * 1.6);
        const base = threatLineY(this.area, this.shown);

        return base
            + Math.sin(x / s.waveLength + t * s.waveSpeed + phase) * amp
            + Math.sin(x / (s.waveLength * 0.57) - t * s.waveSpeed * 1.37 + phase * 2) * amp * 0.45;
    }

    private fillWave (g: Phaser.GameObjects.Graphics, pts: Phaser.Math.Vector2[], t: number, phase: number, lift: number): void
    {
        const { left, right, bottomY } = this.area;
        const step = (right - left) / (WAVE_POINTS - 1);

        for (let i = 0; i < WAVE_POINTS; i++)
        {
            const x = left + i * step;
            pts[i].set(x, Math.min(bottomY, this.waveY(x, t, phase) - lift));
        }

        pts[WAVE_POINTS].set(right, bottomY + 2);
        pts[WAVE_POINTS + 1].set(left, bottomY + 2);
        g.fillPoints(pts, true);
    }

    private draw (t: number): void
    {
        const s = this.style;
        const { bottomY } = this.area;

        this.back.clear();
        this.front.clear();

        // Пока угроза у самого дна — ничего не рисуем.
        if (threatLineY(this.area, this.shown) >= bottomY - 1)
        {
            return;
        }

        this.back.fillStyle(s.backColor, 1);
        this.fillWave(this.back, this.backPts, t, 2.1, 6);

        this.front.fillStyle(s.bodyColor, s.bodyAlpha);
        this.fillWave(this.front, this.frontPts, t, 0, 0);

        // Светлая кромка поверхности.
        for (let i = 0; i < WAVE_POINTS; i++)
        {
            this.surfacePts[i].set(this.frontPts[i].x, this.frontPts[i].y);
        }

        this.front.lineStyle(5, s.surfaceColor, 0.9);
        this.front.strokePoints(this.surfacePts, false);
    }

    private emit (delta: number): void
    {
        const surface = threatLineY(this.area, this.shown);
        const depth = this.area.bottomY - surface;

        if (depth < 18)
        {
            return;
        }

        this.emitDebt += (this.style.particleRate * (1 + this.ripple * 3) * delta) / 1000;

        while (this.emitDebt >= 1)
        {
            this.emitDebt -= 1;

            const x = Phaser.Math.FloatBetween(this.area.left + 10, this.area.right - 10);
            const y = this.style.particleMode === 'sparks'
                ? surface + Phaser.Math.FloatBetween(0, 8)
                : Phaser.Math.FloatBetween(surface + Math.min(60, depth * 0.6), this.area.bottomY);

            this.particles.emitParticleAt(x, y, 1);
        }
    }
}
