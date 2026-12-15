import Phaser from 'phaser';
import type { ThreatType } from '../../../core/level';
import type { ThreatArea, ThreatRenderer } from './ThreatRenderer';
import { threatLineY } from './ThreatRenderer';

/** Шаг точек контура «кучи» по горизонтали. */
const STEP = 10;

/** Повторяемая «случайность» по зерну (детали угрозы одинаковы при каждом запуске уровня). */
export function seeded (seed: number): () => number
{
    let a = seed >>> 0 || 1;

    return () =>
    {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Основа «твёрдых» угроз новых миров (песок, снег, лианы): куча поднимается от пола к подбородку мишки.
 * Как у жидкостей — Graphics перерисовываются каждый кадр, точки контуров переиспользуются.
 * Слои: back — за мишкой, front — перед ним, top — детали поверх засыпанной части огромной цифры.
 * Наследник задаёт форму верха (surface) и рисует свои детали (render).
 */
export abstract class PileThreatRenderer implements ThreatRenderer
{
    abstract readonly type: ThreatType;

    protected readonly scene: Phaser.Scene;
    protected readonly area: ThreatArea;
    protected readonly back: Phaser.GameObjects.Graphics;
    protected readonly front: Phaser.GameObjects.Graphics;
    protected readonly top: Phaser.GameObjects.Graphics;
    protected readonly width: number;
    /** Верх стены: где потолок (если комната не сообщила — высоко над мишкой). */
    protected readonly ceilingY: number;
    /** Текущая линия угрозы (по сглаженному уровню). */
    protected line: number;
    protected seconds = 0;
    /** Отклик на сбор фишек 0..1 (затухает). */
    protected kick = 0;

    private readonly n: number;
    private readonly pts: Phaser.Math.Vector2[];
    private readonly linePts: Phaser.Math.Vector2[];
    private target: number;
    private shown: number;

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        this.scene = scene;
        this.area = area;
        this.width = area.right - area.left;
        this.ceilingY = area.ceilingY ?? area.topY - 320;
        this.target = initialLevel;
        this.shown = initialLevel;
        this.line = threatLineY(area, initialLevel);

        this.n = Math.ceil(this.width / STEP) + 1;
        const make = (k: number) => Array.from({ length: k }, () => new Phaser.Math.Vector2());
        this.pts = make(this.n + 2);
        this.linePts = make(this.n);

        this.back = scene.add.graphics().setDepth(area.depthBack);
        this.front = scene.add.graphics().setDepth(area.depthFront);
        this.top = scene.add.graphics().setDepth(area.depthFront + 0.6);
    }

    setLevel (level: number): void
    {
        this.target = Phaser.Math.Clamp(level, 0, 1);
    }

    pulse (amount: number): void
    {
        this.kick = Math.min(1, this.kick + 0.3 + amount * 6);
    }

    update (time: number, delta: number): void
    {
        // Плавно догоняем целевой уровень (независимо от частоты кадров).
        const k = 1 - Math.exp(-delta / 140);
        this.shown += (this.target - this.shown) * k;
        this.kick = Math.max(0, this.kick - delta / 700);
        this.seconds = time / 1000;
        this.line = threatLineY(this.area, this.shown);

        this.back.clear();
        this.front.clear();
        this.top.clear();
        this.render(this.seconds);
    }

    surfaceAt (x: number): number
    {
        return Math.min(this.area.bottomY, this.surface(x));
    }

    destroy (): void
    {
        this.back.destroy();
        this.front.destroy();
        this.top.destroy();
        this.destroyExtras();
    }

    /** Сглаженный (показываемый) уровень угрозы 0..1. */
    protected get level (): number
    {
        return this.shown;
    }

    /** Есть ли что показывать (угроза выше пола). */
    protected get visible (): boolean
    {
        return this.line < this.area.bottomY - 1;
    }

    /** Высота верха кучи в точке x (с учётом this.line и this.seconds). */
    protected abstract surface (x: number): number;

    /** Рисует кадр: слои уже очищены. */
    protected abstract render (t: number): void;

    protected destroyExtras (): void
    {
        // По умолчанию ничего.
    }

    /** Залитая куча: контур верха (поднятый на lift, сдвинутый на dx) и низ по полу. */
    protected fillPile (g: Phaser.GameObjects.Graphics, color: number, alpha: number, lift = 0, dx = 0): void
    {
        const { left, right, bottomY } = this.area;
        const n = this.n;
        const step = this.width / (n - 1);

        for (let i = 0; i < n; i++)
        {
            const x = left + i * step;
            this.pts[i].set(x, Math.min(bottomY, this.surface(x + dx) - lift));
        }

        this.pts[n].set(right, bottomY + 2);
        this.pts[n + 1].set(left, bottomY + 2);
        g.fillStyle(color, alpha);
        g.fillPoints(this.pts, true);
    }

    /** Линия вдоль верха кучи на глубине dy (с волнистостью wobble), не ниже пола. */
    protected strokePile (g: Phaser.GameObjects.Graphics, width: number, color: number, alpha: number, dy = 0, wobble?: (x: number) => number): void
    {
        const { left, bottomY } = this.area;
        const n = this.n;
        const step = this.width / (n - 1);

        for (let i = 0; i < n; i++)
        {
            const x = left + i * step;
            this.linePts[i].set(x, Math.min(bottomY, this.surface(x) + dy + (wobble ? wobble(x) : 0)));
        }

        g.lineStyle(width, color, alpha);
        g.strokePoints(this.linePts, false);
    }

    /** Полоса под верхом кучи толщиной h (светлее у поверхности). */
    protected fillBand (g: Phaser.GameObjects.Graphics, h: number, color: number, alpha: number): void
    {
        const { left, bottomY } = this.area;
        const n = this.n;
        const step = this.width / (n - 1);

        for (let i = 0; i < n; i++)
        {
            const x = left + i * step;
            const y = Math.min(bottomY, this.surface(x));
            this.pts[i].set(x, y);
        }

        // Нижний край полосы — тот же контур, опущенный на h (обход в обратную сторону).
        g.fillStyle(color, alpha);
        g.beginPath();
        g.moveTo(this.pts[0].x, this.pts[0].y);

        for (let i = 1; i < n; i++)
        {
            g.lineTo(this.pts[i].x, this.pts[i].y);
        }

        for (let i = n - 1; i >= 0; i--)
        {
            g.lineTo(this.pts[i].x, Math.min(bottomY, this.pts[i].y + h));
        }

        g.closePath();
        g.fillPath();
    }

    /** Блёстка-четырёхлучевая звёздочка. */
    protected sparkle (g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, color: number, alpha: number): void
    {
        const w = r * 0.28;
        g.fillStyle(color, alpha);
        g.fillTriangle(x - w, y, x + w, y, x, y - r);
        g.fillTriangle(x - w, y, x + w, y, x, y + r);
        g.fillTriangle(x, y - w, x, y + w, x - r, y);
        g.fillTriangle(x, y - w, x, y + w, x + r, y);
    }
}
