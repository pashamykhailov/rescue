import Phaser from 'phaser';
import type { ThreatType } from '../../../core/level';
import { seeded } from './PileThreatRenderer';
import type { ThreatArea, ThreatRenderer } from './ThreatRenderer';

/** Цвета космоса (макет «Яркий день»). */
const C = {
    /** Космос от края пузыря к дальним углам: светлее → темнее. */
    space: [ 0x2a1f70, 0x221a5e, 0x19134a, 0x100d34 ],
    rim: 0xbfefff,
    glow: 0x7fe9ff,
    nebula: [ 0x9c7bff, 0xff7fc8 ]
};

/** На сколько дальше от края пузыря начинается каждый следующий, более тёмный слой космоса. */
const SPACE_STEPS = [ 0, 60, 140, 250 ];
const CIRCLE_PTS = 56;
const STARS = 90;
const LEAKS = 10;

/**
 * Космос: в каюте кончается воздух. Вокруг головы мишки — пузырь воздуха, снаружи — открытый космос
 * (тёмные слои, туманности, мерцающие звёзды, планетка). С угрозой пузырь сжимается: на 0 он больше
 * комнаты, к 100% — только вокруг головы. Космос — на стене под огромной цифрой (цифра светится поверх),
 * ободок пузыря с бликами — перед мишкой. Поверхности нет: цифра не «тонет».
 */
export class AirThreatRenderer implements ThreatRenderer
{
    readonly type: ThreatType = 'air';

    private readonly area: ThreatArea;
    private readonly space: Phaser.GameObjects.Graphics;
    private readonly rim: Phaser.GameObjects.Graphics;
    private readonly cx: number;
    private readonly cy: number;
    private readonly rMin: number;
    private readonly rMax: number;
    private readonly top: number;
    private readonly pts: Phaser.Math.Vector2[];
    /** Только окружность пузыря (прижатая к стене) — для тонировки внутри. */
    private readonly circlePts: Phaser.Math.Vector2[];
    private readonly starX = new Float32Array(STARS);
    private readonly starY = new Float32Array(STARS);
    private readonly starS = new Float32Array(STARS);
    private readonly leakA = new Float32Array(LEAKS);
    private readonly leakO = new Float32Array(LEAKS);
    private target: number;
    private shown: number;
    private kick = 0;

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        this.area = area;
        this.target = initialLevel;
        this.shown = initialLevel;
        this.top = area.ceilingY ?? area.topY - 320;
        this.cx = area.heroX ?? (area.left + area.right) / 2;
        this.cy = (area.headY ?? area.topY - 40) + 6;
        const headR = area.headR ?? 80;
        this.rMin = headR * 1.4;
        // На нуле пузырь почти во всю комнату: космос лишь в дальних углах.
        const far = Math.max(
            Math.hypot(area.left - this.cx, this.top - this.cy),
            Math.hypot(area.right - this.cx, this.top - this.cy),
            Math.hypot(area.left - this.cx, area.bottomY - this.cy),
            Math.hypot(area.right - this.cx, area.bottomY - this.cy));
        this.rMax = far * 0.9;

        // Контур «прямоугольник с круглой дыркой»: 5 углов + перемычка + окружность.
        this.pts = Array.from({ length: 5 + CIRCLE_PTS + 1 }, () => new Phaser.Math.Vector2());
        this.circlePts = this.pts.slice(5);

        const r = seeded(8);

        for (let i = 0; i < STARS; i++)
        {
            this.starX[i] = area.left + r() * (area.right - area.left);
            this.starY[i] = this.top + r() * (area.bottomY - this.top);
            this.starS[i] = r();
        }

        for (let i = 0; i < LEAKS; i++)
        {
            this.leakA[i] = r() * Math.PI * 2;
            this.leakO[i] = r();
        }

        this.space = scene.add.graphics().setDepth(area.depthWall);
        this.rim = scene.add.graphics().setDepth(area.depthFront);
    }

    setLevel (level: number): void
    {
        this.target = Phaser.Math.Clamp(level, 0, 1);
    }

    pulse (amount: number): void
    {
        // Сбор фишек — пузырь «вдыхает» и чуть раздувается.
        this.kick = Math.min(1, this.kick + 0.3 + amount * 6);
    }

    update (time: number, delta: number): void
    {
        const k = 1 - Math.exp(-delta / 140);
        this.shown += (this.target - this.shown) * k;
        this.kick = Math.max(0, this.kick - delta / 800);
        const t = time / 1000;
        const R = this.rMax + (this.rMin - this.rMax) * this.shown + Math.sin(t * 2.2) * 3 + this.kick * 16;

        this.drawSpace(t, R);
        this.drawRim(t, R);
    }

    destroy (): void
    {
        this.space.destroy();
        this.rim.destroy();
    }

    /** Космос снаружи пузыря: слои всё темнее, туманности, звёзды, планетка. */
    private drawSpace (t: number, R: number): void
    {
        const g = this.space;
        g.clear();

        SPACE_STEPS.forEach((step, i) =>
        {
            if (this.holePolygon(R + step))
            {
                g.fillStyle(C.space[i], 1);
                g.fillPoints(this.pts, true);
            }
        });

        const { left, right, bottomY } = this.area;
        // Туманности: мягкие пятна в дальних углах (только целиком снаружи пузыря).
        const blob = (x: number, y: number, rad: number, color: number) =>
        {
            if (Math.hypot(x - this.cx, y - this.cy) - rad * 1.2 < R)
            {
                return;
            }

            for (let j = 0; j < 4; j++)
            {
                g.fillStyle(color, 0.07);
                g.fillCircle(x, y, rad * (1 - j * 0.22));
            }
        };

        blob(left + 70, this.top + 90, 90, C.nebula[0]);
        blob(right - 60, bottomY - 60, 80, C.nebula[1]);
        blob(left + 40, bottomY - 40, 70, C.nebula[1]);

        // Звёзды: мерцают; крупные — четырёхлучевые.
        for (let i = 0; i < STARS; i++)
        {
            const x = this.starX[i];
            const y = this.starY[i];

            if (Math.hypot(x - this.cx, y - this.cy) < R + 6)
            {
                continue;
            }

            const s = this.starS[i];
            const a = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.8 + s * 2) + i));

            if (s > 0.92)
            {
                const r = 8;
                const w = 2.2;
                g.fillStyle(0xffffff, a);
                g.fillTriangle(x - w, y, x + w, y, x, y - r);
                g.fillTriangle(x - w, y, x + w, y, x, y + r);
                g.fillTriangle(x, y - w, x, y + w, x - r, y);
                g.fillTriangle(x, y - w, x, y + w, x + r, y);
            }
            else
            {
                g.fillStyle(0xffffff, a);
                g.fillCircle(x, y, 1.2 + s * 2);
            }
        }

        // Планетка с кольцом медленно плывёт в углу.
        const px = right - 90 + Math.sin(t * 0.3) * 10;
        const py = this.top + 110 + Math.cos(t * 0.25) * 8;

        if (Math.hypot(px - this.cx, py - this.cy) > R + 40)
        {
            g.fillStyle(0xffb86b, 1);
            g.fillCircle(px, py, 22);
            g.fillStyle(0xff8a5c, 1);
            g.fillCircle(px + 6, py + 6, 14);
            g.fillStyle(0xffd59a, 1);
            g.fillCircle(px - 8, py - 8, 6);
            g.lineStyle(4, 0xffe7c2, 0.9);
            g.strokeEllipse(px, py, 70, 16);
        }
    }

    /** Ободок пузыря: свечение, тонкая плёнка, блики и утекающие струйки воздуха. */
    private drawRim (t: number, R: number): void
    {
        const g = this.rim;
        const { cx, cy } = this;
        g.clear();

        // Пузырь бывает больше комнаты: всё рисуем только внутри стены (у края — рамка коробки).
        if (this.holePolygon(R))
        {
            g.fillStyle(C.rim, 0.06);
            g.fillPoints(this.circlePts, true);
        }

        this.arc(g, R, 0, Math.PI * 2, 20, C.glow, 0.12);
        this.arc(g, R, 0, Math.PI * 2, 10, C.glow, 0.25);
        this.arc(g, R, 0, Math.PI * 2, 4, C.rim, 1);
        this.arc(g, R - 14, Math.PI * 1.08, Math.PI * 1.36, 9, 0xffffff, 0.85);
        this.arc(g, R - 14, Math.PI * 1.43, Math.PI * 1.5, 6, 0xffffff, 0.85);

        if (this.inside(cx + R * 0.62, cy + R * 0.55))
        {
            g.fillStyle(0xffffff, 0.55);
            g.fillCircle(cx + R * 0.62, cy + R * 0.55, 6);
        }

        // Струйки воздуха утекают наружу (чем меньше пузырь, тем заметнее).
        const a0 = 0.25 + 0.6 * this.shown;

        for (let i = 0; i < LEAKS; i++)
        {
            const u = (t * 0.45 + this.leakO[i]) % 1;
            const ang = this.leakA[i] + Math.sin(t * 0.5 + i) * 0.2;
            const d = R + 6 + u * 70;
            const lx = cx + Math.cos(ang) * d;
            const ly = cy + Math.sin(ang) * d;

            if (this.inside(lx, ly))
            {
                g.fillStyle(C.rim, a0 * (1 - u));
                g.fillCircle(lx, ly, 5 - u * 3);
            }
        }
    }

    /** Точка внутри стены комнаты. */
    private inside (x: number, y: number): boolean
    {
        return x > this.area.left && x < this.area.right && y > this.top && y < this.area.bottomY;
    }

    /** Дуга окружности пузыря, обрезанная по стене: рисуются только отрезки внутри комнаты. */
    private arc (g: Phaser.GameObjects.Graphics, r: number, a0: number, a1: number, width: number, color: number, alpha: number): void
    {
        const steps = Math.max(8, Math.ceil(((a1 - a0) / (Math.PI * 2)) * 96));
        g.lineStyle(width, color, alpha);
        let px = this.cx + Math.cos(a0) * r;
        let py = this.cy + Math.sin(a0) * r;
        let pin = this.inside(px, py);
        let open = false;

        for (let i = 1; i <= steps; i++)
        {
            const a = a0 + ((a1 - a0) * i) / steps;
            const x = this.cx + Math.cos(a) * r;
            const y = this.cy + Math.sin(a) * r;
            const inn = this.inside(x, y);

            if (pin && inn)
            {
                if (!open)
                {
                    g.beginPath();
                    g.moveTo(px, py);
                    open = true;
                }

                g.lineTo(x, y);
            }
            else if (open)
            {
                g.strokePath();
                open = false;
            }

            px = x;
            py = y;
            pin = inn;
        }

        if (open)
        {
            g.strokePath();
        }
    }

    /**
     * Заполняет pts контуром «стена минус круг радиуса R» (перемычка к кругу — из левого верхнего угла,
     * точки круга прижаты к стене). false — круг закрывает всю стену, рисовать нечего.
     */
    private holePolygon (R: number): boolean
    {
        const { left, right, bottomY } = this.area;
        const x0 = left - 4;
        const x1 = right + 4;
        const y0 = this.top - 4;
        const y1 = bottomY + 4;
        const { cx, cy } = this;

        // Все углы внутри круга — стена целиком в пузыре.
        if (Math.max(
            Math.hypot(x0 - cx, y0 - cy), Math.hypot(x1 - cx, y0 - cy),
            Math.hypot(x0 - cx, y1 - cy), Math.hypot(x1 - cx, y1 - cy)) <= R)
        {
            return false;
        }

        const p = this.pts;
        p[0].set(x0, y0);
        p[1].set(x0, y1);
        p[2].set(x1, y1);
        p[3].set(x1, y0);
        p[4].set(x0, y0);
        // Круг обходим в обратную сторону, начиная с направления на левый верхний угол.
        const start = Math.atan2(y0 - cy, x0 - cx);

        for (let i = 0; i <= CIRCLE_PTS; i++)
        {
            const a = start + (i / CIRCLE_PTS) * Math.PI * 2;
            p[5 + i].set(
                Phaser.Math.Clamp(cx + Math.cos(a) * R, x0, x1),
                Phaser.Math.Clamp(cy + Math.sin(a) * R, y0, y1));
        }

        return true;
    }
}
