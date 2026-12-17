import { STRINGS } from '../../../../config/strings';
import type Phaser from 'phaser';
import type { ThreatType } from '../../../../core/level';
import type { HeroView } from '../../HeroView';
import type { ThreatArea } from '../ThreatRenderer';
import { clamp01, lerp, Poly, rand, SceneThreatRenderer } from './SceneThreatRenderer';

const PANIC = 0.6;
const POSE = 0.8;

const C = {
    snow: 0xffffff,
    snowMid: 0xe6f3ff,
    snowDeep: 0xb8d4f0,
    band: 0x96b9e1,
    glint: 0x9fd0ff,
    log: 0x6b3e1e,
    logLight: 0x8a5a34,
    flameA: 0xff5a2a,
    flameB: 0xffb13b,
    flameC: 0xfff1b0,
    spark: 0xffd86b,
    glow: 0xffb13b
};

/**
 * Мороз — «Метель в горах» (макет survival-picks.html): горный уступ среди снежных вершин, палатка и
 * ёлочка, мишка-полярник у костра. Начинается метель: снег летит косо, видно всё хуже, сугроб растёт до
 * груди и подбородка (как вода), костёр слабеет. Сбор фишек — «вжух!»: мишка бросает полено, огонь
 * вспыхивает, летят искры, снег вокруг подтаивает и оседает.
 */
export class BlizzardThreatRenderer extends SceneThreatRenderer
{
    readonly type: ThreatType = 'snow';

    private readonly poly = new Poly();
    private readonly bx: number;
    private readonly fx: number;
    private readonly floorY: number;
    private readonly glints: Float32Array;

    constructor (scene: Phaser.Scene, area: ThreatArea, hero: HeroView)
    {
        super(scene, area, hero);
        const u = this.heroUnit(POSE);
        this.bx = this.L + this.W * 0.32;
        this.fx = this.bx + 110 * u;
        this.floorY = this.B - 6;
        const ledge = this.floorY - this.T;
        this.backdrop('blizzard', (ctx, w, h) => drawMountains(ctx, w, h, ledge));
        const r = rand(61);
        this.glints = new Float32Array(14);

        for (let i = 0; i < 14; i += 2)
        {
            this.glints[i] = this.L + r() * this.W;
            this.glints[i + 1] = 8 + r() * 24;
        }
    }

    protected draw (t: number, act: number): void
    {
        const time = this.time;
        const u = this.heroUnit(POSE);
        const chest = this.floorY - 46 * u;
        const chin = this.floorY - 67 * u;
        const melt = act >= 0 ? Math.sin(act * Math.PI) * 14 : 0;
        const level = (t <= PANIC ? lerp(this.floorY + 8, chest, t / PANIC) : lerp(chest, chin + 6, (t - PANIC) / (1 - PANIC))) + melt;
        const flare = act >= 0.3 ? Math.sin(clamp01((act - 0.3) / 0.7) * Math.PI) : 0;
        const power = clamp01(1 - t * 0.85) * (1 + flare * 0.9);

        // Мишка чуть наклоняется, бросая полено.
        const lean = act >= 0 && act < 0.4 ? Math.sin((act / 0.4) * Math.PI) * 0.12 : 0;
        this.placeHero(this.bx, this.floorY, lean, POSE);

        // Тёплое свечение костра на стене.
        const fireY = Math.min(this.floorY - 4, level - 2);
        const gy = Math.min(fireY - 20, this.B - 20);

        for (const [ k, a ] of [ [ 1, 0.12 + 0.2 * power ], [ 0.5, 0.1 + 0.15 * power ] ])
        {
            this.wall.fillStyle(C.glow, a);
            this.wall.slice(this.fx, gy, (60 + power * 90) * k, Math.PI, 0, false);
            this.wall.fillPath();
        }

        this.drawPile(level, time);
        this.drawFire(this.fx, fireY, power, time);

        // Полено летит дугой из лап в костёр.
        if (act >= 0 && act < 0.35)
        {
            const k = act / 0.35;
            const x = lerp(this.bx + 40 * u, this.fx, k);
            const y = lerp(chest, fireY - 10, k) - Math.sin(k * Math.PI) * 50;
            this.drawLog(this.front, x, y, k * 3, u);
        }

        // Искры веером.
        if (flare > 0)
        {
            const k = clamp01((act - 0.3) / 0.7);

            for (let i = 0; i < 12; i++)
            {
                const a = -Math.PI / 2 + (i - 5.5) * 0.22;
                this.front.fillStyle(C.spark, 1 - k);
                this.front.fillCircle(this.fx + Math.cos(a) * k * 110, fireY - 30 + Math.sin(a) * k * 110 + k * k * 30, 3);
            }
        }

        this.drawBlizzard(t, time);

        if (act >= 0.3 && act < 0.85)
        {
            this.say('fire', STRINGS.scene.fire, this.fx + 60, fireY - 110 * u, act < 0.75 ? 1 : (0.85 - act) / 0.1);
        }
        else if (t > 0.5)
        {
            this.say('brr', STRINGS.scene.cold, this.bx - 90 * u, this.floorY - 170 * u, clamp01((t - 0.5) * 8), 22);
        }
    }

    /** Сугроб: белый верх, голубые слои, искорки, кромка. */
    private drawPile (level: number, time: number): void
    {
        const g = this.front;
        const f = (x: number): number => level + Math.sin(x * 0.025 + 2) * 6 + Math.sin(x * 0.07) * 2.5;
        const x0 = this.L - 6;
        const x1 = this.R + 6;
        const bottom = this.B + 10;
        g.fillStyle(C.snowDeep, 1);
        this.poly.surface(f, x0, x1, bottom).fill(g);
        g.fillStyle(C.snowMid, 1);
        this.poly.surface((x) => f(x), x0, x1, Math.min(bottom, level + 60)).fill(g);
        g.fillStyle(C.snow, 1);
        this.poly.surface((x) => f(x), x0, x1, Math.min(bottom, level + 18)).fill(g);

        for (let i = 0; i < 2; i++)
        {
            g.lineStyle(3, C.band, 0.45);
            this.poly.line((x) => f(x) + 18 + i * 22 + Math.sin(x * 0.05 + i) * 4, x0, x1).stroke(g);
        }

        g.lineStyle(3, C.snow, 1);
        this.poly.line(f, x0, x1).stroke(g);

        for (let i = 0; i < 14; i += 2)
        {
            const x = this.glints[i];
            g.fillStyle(C.glint, 0.5 + 0.5 * Math.sin(time * 3 + i));
            g.fillCircle(x, f(x) + this.glints[i + 1], 2.6);
        }
    }

    /** Костёр: два полена крест-накрест, три слоя пламени (размер = сила огня), угольки. */
    private drawFire (x: number, y: number, power: number, time: number): void
    {
        const g = this.front;
        this.drawLog(g, x, y, 0.35, 1.5);
        this.drawLog(g, x, y, -0.35, 1.5);
        const h = 16 + power * 72;
        const layers: ReadonlyArray<readonly [number, number]> = [ [ C.flameA, 1 ], [ C.flameB, 0.7 ], [ C.flameC, 0.4 ] ];

        for (let i = 0; i < layers.length; i++)
        {
            const [ col, k ] = layers[i];
            const w = (16 + power * 24) * k;
            const hh = h * k * (1 + Math.sin(time * 9 + i) * 0.08);
            const tip = Math.sin(time * 6 + i) * 3;
            this.poly.begin().add(x - w, y - 2);

            for (let j = 1; j < 6; j++)
            {
                const s = j / 6;
                this.poly.add(x - w * (1 - s * s) + tip * s, y - 2 - hh * s);
            }

            this.poly.add(x + tip, y - hh);

            for (let j = 5; j >= 1; j--)
            {
                const s = j / 6;
                this.poly.add(x + w * (1 - s * s) + tip * s, y - 2 - hh * s);
            }

            this.poly.add(x + w, y - 2);
            g.fillStyle(col, 1);
            this.poly.fill(g);
        }

        for (let i = 0; i < 5; i++)
        {
            const k = (time * 0.8 + i / 5) % 1;
            g.fillStyle(C.spark, (1 - k) * power);
            g.fillCircle(x + Math.sin(i * 3 + time) * 12, y - h - k * 50, 2.4);
        }
    }

    /** Полено: скруглённая палка под углом ang. */
    private drawLog (g: Phaser.GameObjects.Graphics, x: number, y: number, ang: number, scale: number): void
    {
        const l = 26 * scale;
        const dx = Math.cos(ang) * l;
        const dy = Math.sin(ang) * l;
        g.lineStyle(12 * scale, C.log, 1);
        g.lineBetween(x - dx, y - dy, x + dx, y + dy);
        g.fillStyle(C.logLight, 1);
        g.fillCircle(x + dx, y + dy, 5 * scale);
    }

    /** Метель: косые штрихи (гуще с угрозой) и белая пелена. */
    private drawBlizzard (t: number, time: number): void
    {
        const g = this.front;
        const r = rand(9);
        const n = 26 + Math.round(t * 60);

        for (let i = 0; i < n; i++)
        {
            const sp = 0.4 + r() * 0.6;
            const k = (time * sp * (0.5 + t) + r()) % 1;
            const x = lerp(this.R + 60, this.L - 80, k) + r() * 80;
            const y = this.T + ((r() * this.H + k * 160) % this.H);
            const len = 10 + t * 18;
            g.lineStyle(1.5 + r() * 2.2, C.snow, 0.85);
            g.lineBetween(x, y, x + len, y - 3 - t * 5);
        }

        g.fillStyle(C.snow, t * 0.3);
        g.fillRect(this.L - 6, this.T - 6, this.W + 12, this.H + 12);
    }
}

/** Небо, дальние вершины со снежными шапками, уступ, ёлочка и палатка. */
function drawMountains (ctx: CanvasRenderingContext2D, w: number, h: number, ledge: number): void
{
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#9FC4EE');
    gr.addColorStop(0.6, '#D8E8FA');
    gr.addColorStop(1, '#EEF5FF');
    ctx.fillStyle = gr;
    ctx.fillRect(-10, -10, w + 20, h + 20);
    const base = h * 0.8;
    const peaks: ReadonlyArray<readonly [number, number, number, string]> = [
        [ 0.08, 0.36, 0.2, '#8FB0DA' ], [ 0.36, 0.22, 0.26, '#6A8EC2' ], [ 0.62, 0.32, 0.2, '#7FA2D0' ], [ 0.9, 0.2, 0.24, '#6A8EC2' ]
    ];

    for (const [ px, py, pw, col ] of peaks)
    {
        const x = px * w;
        const y = py * h;
        const hw = pw * w;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x - hw, base);
        ctx.lineTo(x, y);
        ctx.lineTo(x + hw, base);
        ctx.fill();
        const cap = (base - y) * 0.28;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(x - hw * (cap / (base - y)), y + cap);
        ctx.lineTo(x, y);
        ctx.lineTo(x + hw * (cap / (base - y)), y + cap);
        ctx.lineTo(x + hw * 0.1, y + cap * 0.8);
        ctx.lineTo(x, y + cap * 1.05);
        ctx.lineTo(x - hw * 0.1, y + cap * 0.8);
        ctx.fill();
    }

    // Уступ.
    ctx.fillStyle = '#5A6E8E';
    ctx.fillRect(-10, ledge - 4, w + 20, h);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-10, ledge - 8, w + 20, 8);

    // Ёлочка.
    const tx = w * 0.86;
    ctx.fillStyle = '#5E3410';
    ctx.fillRect(tx - 5, ledge - 16, 10, 14);

    for (let i = 0; i < 3; i++)
    {
        ctx.fillStyle = '#2E6E5A';
        ctx.beginPath();
        ctx.moveTo(tx - 38 + i * 6, ledge - 12 - i * 34);
        ctx.lineTo(tx, ledge - 70 - i * 34);
        ctx.lineTo(tx + 38 - i * 6, ledge - 12 - i * 34);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(tx - 14 + i * 2, ledge - 56 - i * 34);
        ctx.lineTo(tx, ledge - 70 - i * 34);
        ctx.lineTo(tx + 14 - i * 2, ledge - 56 - i * 34);
        ctx.fill();
    }

    // Палатка.
    const cx = w * 0.7;
    ctx.fillStyle = '#FF6A5C';
    ctx.beginPath();
    ctx.moveTo(cx - 56, ledge);
    ctx.lineTo(cx, ledge - 86);
    ctx.lineTo(cx + 56, ledge);
    ctx.fill();
    ctx.fillStyle = '#C43A3A';
    ctx.beginPath();
    ctx.moveTo(cx - 14, ledge);
    ctx.lineTo(cx, ledge - 58);
    ctx.lineTo(cx + 14, ledge);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(cx - 20, ledge - 56);
    ctx.lineTo(cx, ledge - 86);
    ctx.lineTo(cx + 20, ledge - 56);
    ctx.quadraticCurveTo(cx, ledge - 64, cx - 20, ledge - 56);
    ctx.fill();
}
