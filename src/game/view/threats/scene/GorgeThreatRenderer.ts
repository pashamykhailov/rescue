import { STRINGS } from '../../../../config/strings';
import type Phaser from 'phaser';
import type { ThreatType } from '../../../../core/level';
import type { HeroView } from '../../HeroView';
import type { ThreatArea } from '../ThreatRenderer';
import { clamp01, lerp, Poly, SceneThreatRenderer } from './SceneThreatRenderer';

const PANIC = 0.6;
const POSE = 0.56;

const C = {
    vine: 0x2e8a4e,
    leaf: 0x3bb86a,
    leafDark: 0x2e9a55,
    fiber: 0xa8d84a,
    rope: 0xc9a06a,
    plankA: 0x8a5a34,
    plankB: 0xb07a4a,
    river: 0x2fb0d8,
    foam: 0xbff3ff,
    fall: 0xa8e6f5,
    reach: 0xffffff,
    gap: 0xff8a5c,
    gapPanic: 0xff3b5c,
    flag: 0xff6a5c,
    pole: 0x5e3410
};

/**
 * Джунгли — «Через ущелье на лиане» (макет survival-picks.html): над ущельем порвался подвесной мост,
 * на обоих краях болтаются обрывки с дощечками; внизу река, за спиной водопад и туман. Мишка-рейнджер
 * раскачивается на лиане и тянется к дальнему краю с флажком. Шкала — размах качания: пунктир показывает,
 * докуда он долетает, красная скобка — сколько не хватает. С угрозой размах затухает, лиана у ветки
 * лохматится. На 100% лиана рвётся — мишка падает в реку и выныривает с кувшинкой на голове.
 * Сбор фишек — «ух!»: мишка поджимает лапы и раскачивается сильнее.
 */
export class GorgeThreatRenderer extends SceneThreatRenderer
{
    readonly type: ThreatType = 'vines';

    private readonly poly = new Poly();
    private readonly px: number;
    private readonly py: number;
    private readonly len: number;
    private readonly ledgeX: number;
    private readonly ledgeY: number;
    private readonly leftEdgeX: number;
    private readonly leftEdgeY: number;
    private readonly riverY: number;
    private readonly fallX: number;
    /** Когда начался срыв (секунды сцены), 0 — не падает. */
    private fallAt = 0;
    /** Подброс размаха от сбора фишек: копится и медленно гаснет. */
    private boost = 0;
    private lastTime = 0;

    constructor (scene: Phaser.Scene, area: ThreatArea, hero: HeroView)
    {
        super(scene, area, hero);
        this.px = this.L + this.W * 0.46;
        this.py = this.T + 22;
        this.len = this.H * 0.56;
        this.leftEdgeX = this.L + this.W * 0.13;
        this.leftEdgeY = this.T + this.H * 0.6;
        this.ledgeX = this.L + this.W * 0.78;
        this.ledgeY = this.T + this.H * 0.64;
        this.riverY = this.B - this.H * 0.12;
        this.fallX = this.L + this.W * 0.56;
        const loc = { lx: this.leftEdgeX - this.L, ly: this.leftEdgeY - this.T, rx: this.ledgeX - this.L, ry: this.ledgeY - this.T,
            river: this.riverY - this.T, fall: this.fallX - this.L, px: this.px - this.L, py: this.py - this.T };
        this.backdrop('gorge', (ctx, w, h) => drawGorge(ctx, w, h, loc));
    }

    protected override onAction (): void
    {
        this.boost = Math.min(1, this.boost + 0.7);
    }

    protected draw (t: number, act: number): void
    {
        const time = this.time;
        const u = this.heroUnit(POSE);
        this.boost = Math.max(0, this.boost - (time - this.lastTime) * 0.5);
        this.lastTime = time;
        this.drawWorld(time);

        // Экран победы: мишка уже на дальнем краю у флажка, пустая лиана покачивается над ущельем.
        if (this.outcome === 'won')
        {
            this.drawLanded(time);

            return;
        }

        // Срыв на 100%.
        if (t >= 0.995)
        {
            this.fallAt = this.fallAt || time;
        }
        else if (t < 0.95)
        {
            this.fallAt = 0;
        }

        const reachR = this.len + 40 * u;
        const amp = Math.min(0.7, lerp(0.58, 0.1, t) + this.boost * 0.26);

        if (this.fallAt > 0)
        {
            this.drawFall(time - this.fallAt, u, time);

            return;
        }

        const theta = amp * Math.sin(time * 1.9);
        this.drawReach(amp, reachR, t);

        // Лиана: от ветки до лапы, листья, лохматится у ветки с паники.
        const ex = this.px + Math.sin(theta) * this.len;
        const ey = this.py + Math.cos(theta) * this.len;
        const g = this.back;
        const nx = Math.cos(theta);
        const ny = -Math.sin(theta);
        g.lineStyle(6, C.vine, 1);
        this.poly.begin();

        for (let i = 0; i <= 10; i++)
        {
            const k = i / 10;
            const bend = Math.sin(k * Math.PI) * 8;
            this.poly.add(lerp(this.px, ex, k) + nx * bend, lerp(this.py, ey, k) + ny * bend);
        }

        this.poly.stroke(g);

        for (let i = 1; i < 5; i++)
        {
            const k = i / 5;
            const bend = Math.sin(k * Math.PI) * 8;
            const lx = lerp(this.px, ex, k) + nx * bend;
            const ly = lerp(this.py, ey, k) + ny * bend;
            const side = i % 2 ? 1 : -1;
            this.leaf(g, lx, ly, 16, -theta + Math.PI / 2 + side * 1.1, C.leaf);
        }

        const fray = clamp01((t - 0.55) / 0.45);
        g.lineStyle(2, C.fiber, 1);

        for (let i = 0; i < Math.round(fray * 9); i++)
        {
            const k = (14 + i * 3) / this.len;
            const sx = lerp(this.px, ex, k);
            const sy = lerp(this.py, ey, k);
            const side = i % 2 ? 1 : -1;
            g.lineBetween(sx, sy, sx + side * nx * (7 + i * 1.6) + (ex - this.px) / this.len * 4, sy + side * ny * (7 + i * 1.6) + 4);
        }

        // Мишка висит на конце лианы (за правую лапу), поджимает лапы при раскачке.
        const tuck = act >= 0 ? Math.sin(act * Math.PI) * 0.18 : 0;
        const rot = -theta + tuck;
        const cx = 52 * u;
        const cy = -74 * u;
        const fx = ex - (cx * Math.cos(rot) - cy * Math.sin(rot));
        const fy = ey - (cx * Math.sin(rot) + cy * Math.cos(rot));
        this.placeHero(fx, fy, rot, POSE);

        if (act >= 0.1 && act < 0.8)
        {
            this.say('swing', STRINGS.scene.swing, ex + 70, ey - 150 * u, act < 0.7 ? 1 : (0.8 - act) / 0.1);
        }
    }

    /** Победа: пустая лиана качается, мишка стоит на дальнем уступе рядом с флажком. */
    private drawLanded (time: number): void
    {
        const theta = 0.12 * Math.sin(time * 1.3);
        const ex = this.px + Math.sin(theta) * this.len;
        const ey = this.py + Math.cos(theta) * this.len;
        const g = this.back;
        g.lineStyle(6, C.vine, 1);
        g.lineBetween(this.px, this.py, ex, ey);

        for (let i = 1; i < 5; i++)
        {
            const k = i / 5;
            this.leaf(g, lerp(this.px, ex, k), lerp(this.py, ey, k), 16, -theta + Math.PI / 2 + (i % 2 ? 1.1 : -1.1), C.leaf);
        }

        this.placeHero(Math.min(this.ledgeX + this.W * 0.1, this.R - 80), this.ledgeY + 2, 0, POSE);
    }

    /** Водопад, туман, обрывки моста, флажок, река — всё, что шевелится. */
    private drawWorld (time: number): void
    {
        const w = this.wall;
        const top = this.T + this.H * 0.4;
        w.lineStyle(2.5, C.fall, 1);

        for (let i = 0; i < 8; i++)
        {
            const y = top + ((time * 90 + i * 47) % (this.riverY - top));
            const x = this.fallX - 12 + (i % 4) * 8;
            w.lineBetween(x, y, x, Math.min(this.riverY, y + 16));
        }

        for (let i = 0; i < 3; i++)
        {
            w.fillStyle(0xffffff, 0.32);
            w.fillEllipse(this.L + ((time * 10 + i * 230) % (this.W + 240)) - 120, this.riverY - 30 - i * 22, 200, 26);
        }

        this.bridge(this.leftEdgeX - 4, this.leftEdgeY + 2, 1, time);
        this.bridge(this.ledgeX + 4, this.ledgeY + 2, -1, time + 1);

        // Флажок цели на дальнем краю.
        const fx = this.ledgeX + this.W * 0.08;
        const fy = this.ledgeY - 4;
        w.lineStyle(3, C.pole, 1);
        w.lineBetween(fx, fy, fx, fy - 50);
        w.fillStyle(C.flag, 1);
        w.fillTriangle(fx, fy - 50, fx + 26, fy - 42 + Math.sin(time * 4) * 2, fx, fy - 34);

        // Река.
        const g = this.front;
        g.fillStyle(C.river, 1);
        this.poly.surface((x) => this.riverY + Math.sin(x * 0.05 + time * 2) * 2.5, this.L - 6, this.R + 6, this.B + 8).fill(g);
        g.lineStyle(3, C.foam, 1);
        this.poly.line((x) => this.riverY + Math.sin(x * 0.05 + time * 2) * 2.5, this.L - 6, this.R + 6).stroke(g);
        g.fillStyle(0xffffff, 0.6);
        g.fillEllipse(this.fallX, this.riverY + 4, 60 + Math.sin(time * 5) * 6, 14);
    }

    /** Обрывок подвесного моста: верёвка и болтающиеся дощечки от края вниз. */
    private bridge (ax: number, ay: number, dir: number, time: number): void
    {
        const g = this.wall;
        let x = ax;
        let y = ay;

        for (let i = 0; i < 6; i++)
        {
            const sway = Math.sin(time * 1.3 + i * 0.5) * (i * 1.1);
            const nx = ax + dir * (5 + i * 4) + sway;
            const ny = ay + (i + 1) * 19;
            g.lineStyle(3, C.rope, 1);
            g.lineBetween(x, y, nx, ny);
            const a = dir * 0.25 + sway * 0.04;
            g.lineStyle(8, i % 2 ? C.plankB : C.plankA, 1);
            g.lineBetween(nx - Math.cos(a) * 14, ny - Math.sin(a) * 14, nx + Math.cos(a) * 14, ny + Math.sin(a) * 14);
            x = nx;
            y = ny;
        }
    }

    /** Пунктирная дуга «докуда долетает» и скобка недолёта до края. */
    private drawReach (amp: number, r: number, t: number): void
    {
        const g = this.wall;
        g.fillStyle(C.reach, 0.85);
        const n = Math.max(6, Math.round(amp * r / 12));

        for (let i = 0; i <= n; i++)
        {
            const a = -amp + (2 * amp * i) / n;
            g.fillCircle(this.px + Math.sin(a) * r, this.py + Math.cos(a) * r, 2.4);
        }

        const reachX = this.px + Math.sin(amp) * r;

        if (reachX < this.ledgeX)
        {
            const gy = this.py + Math.cos(amp) * r;
            g.lineStyle(3, t >= PANIC ? C.gapPanic : C.gap, 1);
            g.lineBetween(reachX, gy - 7, reachX, gy + 7);
            g.lineBetween(reachX, gy, this.ledgeX, gy);
            g.lineBetween(this.ledgeX, gy - 7, this.ledgeX, gy + 7);
        }
    }

    /** Лиана порвалась: мишка летит кувырком и плюхается в реку, сверху — кувшинка. */
    private drawFall (s: number, u: number, time: number): void
    {
        const x = this.px;
        const landY = this.riverY + 60 * u;
        const startY = this.py + this.len + 74 * u;
        const y = Math.min(landY, startY + 700 * s * s);
        const landed = y >= landY;
        this.placeHero(x, y, landed ? Math.sin(time * 3) * 0.08 : s * 5, POSE);

        // Обрывок лианы на ветке.
        const g = this.back;
        g.lineStyle(6, C.vine, 1);
        this.poly.begin().add(this.px, this.py).add(this.px + 8, this.py + 26).add(this.px - 4, this.py + 50).stroke(g);

        if (landed)
        {
            const f = this.front;
            f.fillStyle(C.leaf, 1);
            const ly = landY - 176 * u + 4;
            f.slice(x, ly, 26, 0.35, Math.PI * 2 - 0.15, false);
            f.fillPath();
            f.fillStyle(0xffffff, 1);

            for (let i = 0; i < 8; i++)
            {
                const a = Math.PI + (i / 7) * Math.PI;
                f.fillCircle(x + Math.cos(a) * 40, this.riverY - 4 + Math.sin(a) * 22 * Math.min(1, s), 6);
            }

            this.say('fall', STRINGS.scene.splash, x + 90, this.riverY - 80);
        }
        else
        {
            this.say('fall', STRINGS.scene.scream, x + 90, y - 100 * u);
        }
    }

    /** Лист: две дуги из точки (x, y) в направлении ang. */
    private leaf (g: Phaser.GameObjects.Graphics, x: number, y: number, len: number, ang: number, color: number): void
    {
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const p = (a: number, b: number): void => void this.poly.add(x + a * c - b * s, y + a * s + b * c);
        this.poly.begin();
        p(0, 0);
        p(len * 0.3, -len * 0.26);
        p(len * 0.7, -len * 0.22);
        p(len, 0);
        p(len * 0.7, len * 0.22);
        p(len * 0.3, len * 0.26);
        g.fillStyle(color, 1);
        this.poly.fill(g);
    }
}

interface GorgeLayout
{
    lx: number; ly: number; rx: number; ry: number; river: number; fall: number; px: number; py: number;
}

/** Небо, дальние скалы, водопад, ближние скалы с травой, ветка с листьями, цветы. */
function drawGorge (ctx: CanvasRenderingContext2D, w: number, h: number, p: GorgeLayout): void
{
    let gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#FFE6B0');
    gr.addColorStop(0.45, '#C8F0D0');
    gr.addColorStop(1, '#6FC0A0');
    ctx.fillStyle = gr;
    ctx.fillRect(-10, -10, w + 20, h + 20);

    // Дальние скалы и джунгли.
    ctx.fillStyle = '#8FCFB0';
    ctx.beginPath();
    ctx.moveTo(-10, h * 0.4);

    for (let i = 0; i <= 8; i++)
    {
        ctx.lineTo((w / 8) * i, h * (0.3 + ((i * 37) % 10) / 70));
    }

    ctx.lineTo(w + 10, h + 10);
    ctx.lineTo(-10, h + 10);
    ctx.fill();
    ctx.fillStyle = '#7CC4A0';

    for (let i = 0; i < 12; i++)
    {
        ctx.beginPath();
        ctx.arc((w / 11) * i, h * 0.36 + ((i * 13) % 5) * 4, 22 + (i % 3) * 6, 0, Math.PI * 2);
        ctx.fill();
    }

    // Стены ущелья в глубине.
    ctx.fillStyle = '#5FAF8E';
    ctx.beginPath();
    ctx.moveTo(p.lx + 20, h + 10);
    ctx.lineTo(p.lx + 50, h * 0.42);
    ctx.lineTo(p.rx - 50, h * 0.4);
    ctx.lineTo(p.rx - 20, h + 10);
    ctx.fill();

    // Водопад.
    ctx.fillStyle = '#E6FBFF';
    ctx.beginPath();
    ctx.roundRect(p.fall - 20, h * 0.4, 40, p.river - h * 0.4 + 8, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(168,230,245,.6)';
    ctx.fillRect(p.fall - 4, h * 0.4, 8, p.river - h * 0.4);

    cliff(ctx, -10, p.lx, p.ly, 1, h);
    cliff(ctx, w + 10, p.rx, p.ry, -1, h);

    // Ветка сверху и листья.
    ctx.strokeStyle = '#6B4A3A';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, p.py - 10);
    ctx.quadraticCurveTo(p.px * 0.5, p.py + 14, p.px + 50, p.py);
    ctx.stroke();

    for (let i = 0; i < 9; i++)
    {
        leaf(ctx, 10 + i * (p.px / 8), p.py + Math.sin(i) * 6, 30, Math.PI / 2 + (i % 2 ? 0.5 : -0.4), i % 2 ? '#3BB86A' : '#2E9A55');
    }

    // Свисающие лианы справа сверху.
    ctx.strokeStyle = '#2E8A4E';
    ctx.lineWidth = 4;

    for (let i = 0; i < 3; i++)
    {
        const x = w * (0.62 + i * 0.07);
        ctx.beginPath();
        ctx.moveTo(x, -10);
        ctx.quadraticCurveTo(x + 10, h * 0.1, x - 2, h * (0.14 + i * 0.04));
        ctx.stroke();
        leaf(ctx, x - 2, h * (0.14 + i * 0.04), 16, Math.PI / 2 + 0.3, '#3BB86A');
    }

    flower(ctx, p.lx - 30, p.ly - 6, 6, '#FF6AA2');
    flower(ctx, p.rx + 30, p.ry - 6, 6, '#FFB13B');
    flower(ctx, p.rx + 110, p.ry + 4, 5, '#FF6AA2');
}

function cliff (ctx: CanvasRenderingContext2D, x0: number, x1: number, top: number, side: number, h: number): void
{
    ctx.fillStyle = '#6B4A3A';
    ctx.beginPath();
    ctx.moveTo(x0, h + 10);
    ctx.lineTo(x0, top);
    ctx.lineTo(x1, top);

    for (let y = top; y <= h + 10; y += 20)
    {
        ctx.lineTo(x1 + side * (Math.sin(y * 0.09) * 5 - (y - top) * 0.1), y);
    }

    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5A3C2E';

    for (let i = 0; i < 5; i++)
    {
        ctx.fillRect(Math.min(x0, x1) + 6, top + 24 + i * 26, Math.abs(x1 - x0) - 16, 4);
    }

    ctx.fillStyle = '#3BB86A';
    ctx.beginPath();
    ctx.roundRect(Math.min(x0, x1) - 4, top - 6, Math.abs(x1 - x0) + 8, 14, 7);
    ctx.fill();

    for (let i = 0; i < 3; i++)
    {
        leaf(ctx, x1 - side * (6 + i * 14), top + 4, 18, Math.PI / 2 + side * 0.3, '#2E9A55');
    }
}

function leaf (ctx: CanvasRenderingContext2D, x: number, y: number, len: number, ang: number, col: string): void
{
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.38, len, 0);
    ctx.quadraticCurveTo(len * 0.5, len * 0.38, 0, 0);
    ctx.fill();
    ctx.strokeStyle = '#9BE8A8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(len * 0.1, 0);
    ctx.lineTo(len * 0.85, 0);
    ctx.stroke();
    ctx.restore();
}

function flower (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string): void
{
    ctx.fillStyle = col;

    for (let i = 0; i < 5; i++)
    {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = '#FFD84A';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
}
