import Phaser from 'phaser';
import type { ThreatType } from '../../../core/level';
import type { ThreatArea, ThreatRenderer } from './ThreatRenderer';
import { threatLineY } from './ThreatRenderer';

/** Светлая полоса под поверхностью (имитация вертикального градиента воды). */
export interface LiquidBand
{
    readonly color: number;
    readonly alpha: number;
    /** Толщина полосы вниз от поверхности. */
    readonly height: number;
}

/** Параметры жидкости. Вода и лава отличаются только ими. */
export interface LiquidStyle
{
    readonly bodyColor: number;
    readonly bodyAlpha: number;
    readonly backColor: number;
    /** На сколько задняя волна выше передней. */
    readonly backLift: number;
    readonly surfaceColor: number;
    readonly surfaceAlpha: number;
    readonly surfaceWidth: number;
    readonly waveAmplitude: number;
    readonly waveLength: number;
    /** Радиан в секунду. */
    readonly waveSpeed: number;
    /** Полосы под поверхностью (светлее у поверхности). */
    readonly bands?: readonly LiquidBand[];
    /** Текстура вертикального градиента «темнее ко дну» (растягивается от поверхности до дна). */
    readonly depthTexture?: string;
    /** На сколько ниже поверхности начинается градиент глубины (по умолчанию 16). */
    readonly depthOffset?: number;
    /** Ореол кромки поверхности: широкие полупрозрачные линии под основной (свечение лавы). */
    readonly surfaceGlow?: readonly { readonly color: number; readonly alpha: number; readonly width: number }[];
    /** Волнистые световые блики внутри жидкости. */
    readonly streaks?: { readonly count: number; readonly color: number; readonly alpha: number; readonly width: number; readonly first: number; readonly spacing: number };
    /**
     * bubbles — пузырьки (свой пул картинок) поднимаются от дна к поверхности;
     * embers — угольки (эмиттер частиц с внутренним пулом, режим ADD) медленно поднимаются с поверхности и гаснут.
     */
    readonly particleMode: 'bubbles' | 'embers';
    readonly particleTexture: string;
    readonly particleTints: number[];
    /** Для embers: частиц в секунду на всю ширину. Для bubbles: пузырьков на 640 px ширины. */
    readonly particleRate: number;
}

const WAVE_STEP = 24;
const STREAK_STEP = 16;

/** Пузырёк: параметры задаются один раз, позиция считается каждый кадр. */
interface Bubble
{
    readonly img: Phaser.GameObjects.Image;
    readonly baseX: number;
    readonly speed: number;
    readonly offset: number;
    readonly phase: number;
}

/**
 * Жидкость: анимированная волна поверх прямоугольника (физики нет).
 * Задняя волна — за королём, передняя (полупрозрачная) — перед ним; блики, пузырьки и светлая
 * кромка поверхности — ещё выше. Все Graphics и точки переиспользуются, в кадре ничего не создаётся.
 */
export abstract class LiquidThreatRenderer implements ThreatRenderer
{
    abstract readonly type: ThreatType;

    protected readonly scene: Phaser.Scene;
    protected readonly area: ThreatArea;
    protected readonly style: LiquidStyle;

    private readonly back: Phaser.GameObjects.Graphics;
    private readonly front: Phaser.GameObjects.Graphics;
    /** Блики и кромка поверхности: над подводной частью цифры угрозы. */
    private readonly top: Phaser.GameObjects.Graphics;
    private readonly depthImage: Phaser.GameObjects.Image | null;
    private readonly particles: Phaser.GameObjects.Particles.ParticleEmitter | null;
    private readonly bubbles: Bubble[] = [];
    private readonly wavePoints: number;
    /** Переиспользуемые точки контуров. */
    private readonly backPts: Phaser.Math.Vector2[];
    private readonly frontPts: Phaser.Math.Vector2[];
    private readonly surfacePts: Phaser.Math.Vector2[];
    private readonly bandPts: Phaser.Math.Vector2[];
    private readonly streakPts: Phaser.Math.Vector2[];
    private target = 0;
    private shown = 0;
    private ripple = 0;
    private emitDebt = 0;
    private seconds = 0;

    constructor (scene: Phaser.Scene, area: ThreatArea, style: LiquidStyle, initialLevel = 0)
    {
        this.scene = scene;
        this.area = area;
        this.style = style;
        this.target = initialLevel;
        this.shown = initialLevel;

        const width = area.right - area.left;
        const make = (n: number) => Array.from({ length: n }, () => new Phaser.Math.Vector2());
        this.wavePoints = Math.max(12, Math.ceil(width / WAVE_STEP) + 1);
        this.backPts = make(this.wavePoints + 2);
        this.frontPts = make(this.wavePoints + 2);
        this.surfacePts = make(this.wavePoints);
        this.bandPts = make(this.wavePoints * 2);
        this.streakPts = make(Math.ceil(width / STREAK_STEP) + 1);

        this.back = scene.add.graphics().setDepth(area.depthBack);
        this.front = scene.add.graphics().setDepth(area.depthFront);
        this.top = scene.add.graphics().setDepth(area.depthFront + 0.6);

        this.depthImage = style.depthTexture
            ? scene.add.image(area.left, area.bottomY, style.depthTexture).setOrigin(0, 1).setDepth(area.depthFront + 0.05).setVisible(false)
            : null;

        if (style.particleMode === 'embers')
        {
            this.particles = scene.add.particles(0, 0, style.particleTexture, {
                emitting: false,
                lifespan: { min: 1500, max: 2900 },
                speedX: { min: -14, max: 14 },
                speedY: { min: -95, max: -45 },
                accelerationX: { min: -10, max: 10 },
                scale: { start: 0.7, end: 0.18 },
                alpha: { start: 0.95, end: 0 },
                tint: style.particleTints,
                blendMode: Phaser.BlendModes.ADD,
                reserve: 70
            }).setDepth(area.depthFront + 0.5);
        }
        else
        {
            this.particles = null;
            const count = Math.round((style.particleRate * width) / 640);

            for (let i = 0; i < count; i++)
            {
                this.bubbles.push({
                    img: scene.add.image(0, 0, style.particleTexture)
                        .setDepth(area.depthFront + 0.5)
                        .setScale(Phaser.Math.FloatBetween(0.4, 1))
                        .setTint(style.particleTints[i % style.particleTints.length])
                        .setVisible(false),
                    baseX: area.left + 24 + Phaser.Math.FloatBetween(0, width - 48),
                    speed: Phaser.Math.FloatBetween(48, 104),
                    offset: Phaser.Math.FloatBetween(0, 560),
                    phase: Phaser.Math.FloatBetween(0, Math.PI * 2)
                });
            }
        }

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
        this.seconds = time / 1000;

        this.draw(this.seconds);

        if (this.particles)
        {
            this.emitEmbers(delta);
        }
        else
        {
            this.moveBubbles(this.seconds);
        }
    }

    surfaceAt (x: number): number
    {
        return Math.min(this.area.bottomY, this.waveY(x, this.seconds, 0));
    }

    /** Пауза: частицы (угольки, брызги) замирают. */
    setPaused (paused: boolean): void
    {
        if (paused)
        {
            this.particles?.pause();
        }
        else
        {
            this.particles?.resume();
        }
    }

    destroy (): void
    {
        this.back.destroy();
        this.front.destroy();
        this.top.destroy();
        this.depthImage?.destroy();
        this.particles?.destroy();
        this.bubbles.forEach((b) => b.img.destroy());
        this.bubbles.length = 0;
    }

    /** Сглаженный (показываемый) уровень угрозы 0..1. */
    protected get shownLevel (): number
    {
        return this.shown;
    }

    /** Сила ряби после сбора фишек 0..1. */
    protected get rippleAmount (): number
    {
        return this.ripple;
    }

    /**
     * Доп. детали поверх жидкости (вызывается каждый кадр, когда жидкость видна).
     * g — общий слой бликов и кромки (уже очищен), surfaceY — средняя линия поверхности.
     */
    protected drawExtras (_g: Phaser.GameObjects.Graphics, _t: number, _surfaceY: number): void
    {
        // По умолчанию ничего.
    }

    /** Жидкости не видно (угроза у дна): спрятать свои доп. объекты. */
    protected hideExtras (): void
    {
        // По умолчанию ничего.
    }

    protected waveY (x: number, t: number, phase: number): number
    {
        const s = this.style;
        const amp = s.waveAmplitude * (1 + this.ripple * 1.6);
        const base = threatLineY(this.area, this.shown);

        return base
            + Math.sin(x / s.waveLength + t * s.waveSpeed + phase) * amp
            + Math.sin(x / (s.waveLength * 0.41) - t * s.waveSpeed * 1.43 + phase * 2) * amp * 0.45;
    }

    /** Заполняет pts[0..n-1] точками волны (с подъёмом lift) и замыкает контур по дну. */
    private fillWave (g: Phaser.GameObjects.Graphics, pts: Phaser.Math.Vector2[], t: number, phase: number, lift: number): void
    {
        const { left, right, bottomY } = this.area;
        const n = this.wavePoints;
        const step = (right - left) / (n - 1);

        for (let i = 0; i < n; i++)
        {
            const x = left + i * step;
            pts[i].set(x, Math.min(bottomY, this.waveY(x, t, phase) - lift));
        }

        pts[n].set(right, bottomY + 2);
        pts[n + 1].set(left, bottomY + 2);
        g.fillPoints(pts, true);
    }

    private draw (t: number): void
    {
        const s = this.style;
        const { left, right, bottomY } = this.area;
        const n = this.wavePoints;

        this.back.clear();
        this.front.clear();
        this.top.clear();

        const level = threatLineY(this.area, this.shown);

        // Пока угроза у самого дна — ничего не рисуем.
        if (level >= bottomY - 1)
        {
            this.depthImage?.setVisible(false);
            this.hideExtras();

            return;
        }

        this.back.fillStyle(s.backColor, 1);
        this.fillWave(this.back, this.backPts, t, 2.1, s.backLift);

        this.front.fillStyle(s.bodyColor, s.bodyAlpha);
        this.fillWave(this.front, this.frontPts, t, 0, 0);

        // Светлые полосы под поверхностью: контур волны и он же, сдвинутый вниз.
        if (s.bands)
        {
            for (const band of s.bands)
            {
                for (let i = 0; i < n; i++)
                {
                    const p = this.frontPts[i];
                    this.bandPts[i].set(p.x, p.y);
                    this.bandPts[n * 2 - 1 - i].set(p.x, Math.min(bottomY, p.y + band.height));
                }

                this.front.fillStyle(band.color, band.alpha);
                this.front.fillPoints(this.bandPts, true);
            }
        }

        // Глубина: градиент от уровня чуть ниже поверхности до дна.
        if (this.depthImage)
        {
            const h = bottomY - (level + (s.depthOffset ?? 16));
            this.depthImage.setVisible(h > 8);

            if (h > 8)
            {
                this.depthImage.setDisplaySize(right - left, h);
            }
        }

        // Волнистые блики внутри жидкости.
        if (s.streaks)
        {
            const st = s.streaks;
            const m = this.streakPts.length;
            this.top.lineStyle(st.width, st.color, st.alpha);

            for (let j = 0; j < st.count; j++)
            {
                const yy = level + st.first + j * st.spacing;

                if (yy > bottomY - 6)
                {
                    break;
                }

                for (let i = 0; i < m; i++)
                {
                    const x = Math.min(right, left + i * STREAK_STEP);
                    this.streakPts[i].set(x, yy + Math.sin(x * 0.033 + t * 1.6 + j * 2) * 5);
                }

                this.top.strokePoints(this.streakPts, false);
            }
        }

        // Кромка поверхности.
        for (let i = 0; i < n; i++)
        {
            this.surfacePts[i].set(this.frontPts[i].x, this.frontPts[i].y + 1);
        }

        if (s.surfaceGlow)
        {
            for (const glow of s.surfaceGlow)
            {
                this.top.lineStyle(glow.width, glow.color, glow.alpha);
                this.top.strokePoints(this.surfacePts, false);
            }
        }

        this.top.lineStyle(s.surfaceWidth, s.surfaceColor, s.surfaceAlpha);
        this.top.strokePoints(this.surfacePts, false);

        this.drawExtras(this.top, t, level);
    }

    private moveBubbles (t: number): void
    {
        const surface = threatLineY(this.area, this.shown);
        const bottom = this.area.bottomY;
        const span = bottom - surface + 4;
        const show = span > 30;

        for (let i = 0; i < this.bubbles.length; i++)
        {
            const b = this.bubbles[i];

            if (!show)
            {
                b.img.setVisible(false);
                continue;
            }

            // Поднимается от дна к поверхности и начинает снова (как в макете).
            const y = bottom - ((t * b.speed + b.offset) % span);
            const x = b.baseX + Math.sin(t * 3 + b.phase) * 5.5;
            b.img.setPosition(x, y).setVisible(y > this.waveY(x, t, 0) + 8);
        }
    }

    private emitEmbers (delta: number): void
    {
        const particles = this.particles;
        const surface = threatLineY(this.area, this.shown);
        const depth = this.area.bottomY - surface;

        if (!particles || depth < 18)
        {
            return;
        }

        this.emitDebt += (this.style.particleRate * (1 + this.ripple * 3) * delta) / 1000;

        while (this.emitDebt >= 1)
        {
            this.emitDebt -= 1;

            const x = Phaser.Math.FloatBetween(this.area.left + 10, this.area.right - 10);
            particles.emitParticleAt(x, this.waveY(x, this.seconds, 0) + Phaser.Math.FloatBetween(-2, 6), 1);
        }
    }
}
