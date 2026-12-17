import { STRINGS } from '../../../../config/strings';
import type Phaser from 'phaser';
import type { ThreatType } from '../../../../core/level';
import type { HeroView } from '../../HeroView';
import type { ThreatArea } from '../ThreatRenderer';
import { clamp01, lerp, Poly, rand, SceneThreatRenderer } from './SceneThreatRenderer';

const PANIC = 0.6;

const SAND = {
    top: 0xffe3a1,
    mid: 0xf5c46a,
    deep: 0xd98e3a,
    band: 0xb86e28,
    rim: 0xfff3cf,
    stream: 0xe8a94e
};

/**
 * Пустыня — «Храм майя» (макет survival-picks.html): тёплые каменные блоки, нефритовая и терракотовая
 * ленты ступенчатого узора, арка-проход (ложный свод) с солнечным лучом. Из пастей двух змей-стражей
 * сыплется песок, куча с горками под струями поднимается вокруг мишки-исследователя: пол → грудь (60%) →
 * подбородок. Сбор фишек — «шурх!»: мишка втыкает лопату, поддевает ком и бросает через плечо, струи
 * на миг стихают, куча оседает.
 */
export class TempleThreatRenderer extends SceneThreatRenderer
{
    readonly type: ThreatType = 'sand';

    private readonly poly = new Poly();
    private readonly bx: number;
    private readonly floorY: number;
    private readonly jaws: ReadonlyArray<{ x: number; y: number }>;
    private readonly shovel: Phaser.GameObjects.Image;
    private readonly sparkles: Float32Array;

    constructor (scene: Phaser.Scene, area: ThreatArea, hero: HeroView)
    {
        super(scene, area, hero);
        this.bx = this.L + this.W * 0.5;
        this.floorY = this.B - 6;
        const sy = this.T + this.H * 0.3;
        const left = { x: this.L + this.W * 0.08, y: sy };
        const right = { x: this.L + this.W * 0.8, y: sy };
        this.jaws = [ { x: left.x + 18, y: sy + 40 }, { x: right.x - 18, y: sy + 40 } ];
        const archX = this.W * 0.26;
        this.backdrop('temple', (ctx, w, h) => drawTemple(ctx, w, h, archX));

        this.prop('temple-serpent', 70, 64, 35, 30, drawSerpent).setPosition(left.x, left.y).setScale(1.6).setDepth(area.depthWall + 0.1);
        this.prop('temple-serpent', 70, 64, 35, 30, drawSerpent).setPosition(right.x, right.y).setScale(1.6).setFlipX(true).setDepth(area.depthWall + 0.1);
        const u = this.heroUnit(0.8);
        this.shovel = this.prop('temple-shovel', 120, 30, 18, 15, drawShovel).setScale(u * 1.1).setDepth(area.depthFront - 0.5);

        const r = rand(31);
        this.sparkles = new Float32Array(16);

        for (let i = 0; i < 16; i += 2)
        {
            this.sparkles[i] = this.L + r() * this.W;
            this.sparkles[i + 1] = 6 + r() * 24;
        }
    }

    protected draw (t: number, act: number): void
    {
        const time = this.time;
        const u = this.heroUnit(0.8);
        const chest = this.floorY - 46 * u;
        const chin = this.floorY - 67 * u;
        // Лопата отбрасывает песок: куча оседает на время действия.
        const relief = act >= 0 ? Math.sin(act * Math.PI) * 14 : 0;
        const level = (t <= PANIC ? lerp(this.floorY + 6, chest, t / PANIC) : lerp(chest, chin + 6, (t - PANIC) / (1 - PANIC))) + relief;
        const flow = act >= 0 ? clamp01(Math.abs(act - 0.5) * 3 - 0.2) : 1;
        const peakH = (26 + t * 26) * (u / 1.2);

        this.drawLight(time);

        // Струи из пастей змей (за мишкой).
        for (let i = 0; i < this.jaws.length; i++)
        {
            const j = this.jaws[i];
            this.drawStream(j.x, j.y, level - peakH * 0.9, time + i * 0.5, (26 + t * 12) * (u / 1.2), flow);
        }

        this.placeHero(this.bx, this.floorY, 0, 0.8);
        this.drawDig(act, u, level, time);

        // Куча песка с горками под струями.
        const peaks = this.jaws;
        const pw = this.W * 0.07;
        const f = (x: number): number =>
        {
            let y = level + Math.sin(x * 0.02 + 1) * 5 + Math.sin(x * 0.06) * 2;

            for (const p of peaks)
            {
                const d = (x - p.x) / pw;
                y -= peakH * Math.exp(-d * d);
            }

            return y;
        };

        const g = this.front;
        const x0 = this.L - 6;
        const x1 = this.R + 6;
        const bottom = this.B + 10;
        g.fillStyle(SAND.deep, 1);
        this.poly.surface(f, x0, x1, bottom).fill(g);
        g.fillStyle(SAND.mid, 1);
        this.poly.surface((x) => f(x) + 2, x0, x1, bottom).fill(g);
        g.fillStyle(SAND.top, 1);
        this.poly.surface((x) => f(x), x0, x1, Math.min(bottom, level + 26)).fill(g);
        g.fillStyle(SAND.mid, 1);
        this.poly.surface((x) => f(x) + 14 + Math.sin(x * 0.05) * 3, x0, x1, bottom).fill(g);
        g.fillStyle(SAND.deep, 0.55);
        this.poly.surface((x) => f(x) + 40 + Math.sin(x * 0.04 + 2) * 4, x0, x1, bottom).fill(g);

        for (let i = 0; i < 3; i++)
        {
            g.lineStyle(2.5, SAND.band, 0.3);
            this.poly.line((x) => f(x) + 24 + i * 18 + Math.sin(x * 0.06 + i) * 3, x0, x1).stroke(g);
        }

        g.lineStyle(3, SAND.rim, 1);
        this.poly.line(f, x0, x1).stroke(g);

        for (let i = 0; i < 16; i += 2)
        {
            const x = this.sparkles[i];
            const a = 0.5 + 0.5 * Math.sin(time * 3 + i);
            g.fillStyle(0xffffff, a);
            g.fillCircle(x, f(x) + this.sparkles[i + 1], 2.4);
        }

        if (act >= 0.3 && act < 0.85)
        {
            this.say('dig', STRINGS.scene.dig, this.bx - 120 * u, Math.min(level, this.floorY) - 150 * u, act < 0.75 ? 1 : (0.85 - act) / 0.1);
        }
    }

    /** Пылинки в солнечном луче из арки. */
    private drawLight (time: number): void
    {
        const g = this.wall;
        const ax = this.L + this.W * 0.26;

        for (let i = 0; i < 12; i++)
        {
            const k = (time * 0.08 + i / 12) % 1;
            g.fillStyle(0xffffff, 0.7 * Math.sin(k * Math.PI));
            g.fillCircle(ax - 40 + ((i * 37) % 120) + Math.sin(time + i) * 6, lerp(this.B, this.T + this.H * 0.3, k), 1.8);
        }
    }

    /** Струя песка: тело, кромка, падающие песчинки, пыльное облачко внизу. */
    private drawStream (x: number, y0: number, y1: number, time: number, w: number, a: number): void
    {
        if (a <= 0.02 || y1 <= y0)
        {
            return;
        }

        const g = this.back;
        const wob = Math.sin(time * 6) * 1.5;
        this.poly.begin()
            .add(x - w * 0.3, y0)
            .add(x - w * 0.28 + wob * 0.5, lerp(y0, y1, 0.4))
            .add(x - w * 0.6 + wob, y1)
            .add(x + w * 0.6 + wob, y1)
            .add(x + w * 0.28 + wob * 0.5, lerp(y0, y1, 0.4))
            .add(x + w * 0.3, y0);
        g.fillStyle(SAND.stream, 0.8 * a);
        this.poly.fill(g);
        g.fillStyle(SAND.mid, a);
        g.fillRect(x - w * 0.08 + wob * 0.5, y0, w * 0.14, y1 - y0);
        g.lineStyle(1.5, SAND.band, a);
        this.poly.stroke(g, true);

        for (let i = 0; i < 14; i++)
        {
            const k = (time * 1.6 + i / 14) % 1;
            g.fillStyle(i % 2 ? SAND.top : SAND.band, a);
            g.fillCircle(x + Math.sin(i * 7) * w * (0.3 + k * 0.6), lerp(y0, y1, k), 2.2);
        }

        this.front.fillStyle(SAND.top, 0.5 * a);
        this.front.fillEllipse(x, y1 + 4, w * 3.6 + Math.sin(time * 4) * 4, 12);
    }

    /**
     * Лопата: в покое воткнута в песок справа от мишки. Действие: втыкает глубже (0–0.3) → поддевает и
     * замахивается через плечо (0.3–0.6) → ком летит дугой назад, рассыпаясь (0.6–1).
     */
    private drawDig (act: number, u: number, level: number, time: number): void
    {
        const gx = this.bx + 46 * u;
        const gy = Math.min(this.floorY - 72 * u, level - 40);
        let ang = 0.62 + Math.sin(time * 1.4) * 0.03;
        let push = 0;

        if (act >= 0)
        {
            if (act < 0.3)
            {
                ang = 0.62 + (act / 0.3) * 0.3;
                push = (act / 0.3) * 10;
            }
            else if (act < 0.6)
            {
                const k = (act - 0.3) / 0.3;
                ang = lerp(0.92, -0.75, k * k);
                push = lerp(10, -6, k);
            }
            else
            {
                ang = lerp(-0.75, 0.62, (act - 0.6) / 0.4);
            }
        }

        this.shovel.setPosition(gx, gy + push).setRotation(ang);
        const len = 100 * u * 1.1;

        // Ком на штыке, пока замахивается.
        if (act > 0.3 && act < 0.62)
        {
            const g = this.front;
            g.fillStyle(SAND.mid, 1);
            g.fillEllipse(gx + Math.cos(ang) * len + Math.sin(ang) * 12, gy + push + Math.sin(ang) * len - Math.cos(ang) * 12, 34 * u, 18 * u);
        }

        // Ком улетает дугой через плечо и рассыпается.
        if (act >= 0.6)
        {
            const k = (act - 0.6) / 0.4;
            const sx = gx + Math.cos(-0.75) * len;
            const sy = gy + Math.sin(-0.75) * len;
            const g = this.front;

            for (let i = 0; i < 9; i++)
            {
                const spread = (i - 4) * 6 * k;
                g.fillStyle(i % 2 ? SAND.mid : SAND.top, 1 - k * 0.6);
                g.fillCircle(sx + k * 130 + spread, sy - Math.sin(k * Math.PI) * 70 + k * 40 + Math.abs(spread) * 0.4, (5 - k * 2) * u);
            }
        }
    }
}

/** Каменная кладка, ленты меандра, ступенчатая арка с далёкой пирамидой и лучом света. */
function drawTemple (ctx: CanvasRenderingContext2D, w: number, h: number, ax: number): void
{
    ctx.fillStyle = '#E8B98A';
    ctx.fillRect(-10, -10, w + 20, h + 20);
    const bh = 30;

    for (let row = 0; row * bh < h + bh; row++)
    {
        const y = row * bh - 4;

        for (let x = (row % 2) * -32; x < w + 10; x += 64)
        {
            ctx.fillStyle = (row * 7 + Math.round(x)) % 3 ? '#E3AE7C' : '#DBA06C';
            ctx.beginPath();
            ctx.roundRect(x + 2, y + 2, 60, bh - 4, 5);
            ctx.fill();
        }
    }

    fret(ctx, -10, 4, w + 20, 24, '#FFE3A1', '#1E9C7A');
    fret(ctx, -10, h * 0.62, w + 20, 18, '#FFE3A1', '#B8502E');

    // Ступенчатая арка майя (ложный свод).
    const aw = Math.max(130, w * 0.24);
    const top = h * 0.3;
    const base = h * 0.62 + 2;
    const step = (aw * 0.36) / 4;
    const rise = (base - top) * 0.4 / 4;
    const spring = top + rise * 4;
    const arch = (gap: number): void =>
    {
        const l = ax - aw / 2 - gap;
        const r = ax + aw / 2 + gap;
        ctx.beginPath();
        ctx.moveTo(l, base + 40);
        ctx.lineTo(l, spring);

        for (let i = 0; i < 4; i++)
        {
            ctx.lineTo(l + i * step, spring - i * rise);
            ctx.lineTo(l + (i + 1) * step, spring - i * rise);
        }

        ctx.lineTo(r - 4 * step, top - gap);

        for (let i = 3; i >= 0; i--)
        {
            ctx.lineTo(r - (i + 1) * step, spring - i * rise);
            ctx.lineTo(r - i * step, spring - i * rise);
        }

        ctx.lineTo(r, base + 40);
        ctx.closePath();
    };

    arch(10);
    ctx.fillStyle = '#9A4A26';
    ctx.fill();
    arch(0);
    const gr = ctx.createLinearGradient(0, top, 0, base);
    gr.addColorStop(0, '#FF9E5C');
    gr.addColorStop(0.6, '#FFD39A');
    gr.addColorStop(1, '#FFF0C8');
    ctx.fillStyle = gr;
    ctx.fill();

    // Далёкая пирамида в проёме.
    ctx.save();
    arch(0);
    ctx.clip();
    ctx.fillStyle = 'rgba(184,80,46,.45)';
    const pb = base + 40;
    ctx.beginPath();
    ctx.moveTo(ax - aw * 0.4, pb);

    for (let i = 0; i < 5; i++)
    {
        const y = pb - (i + 1) * 16;
        ctx.lineTo(ax - aw * 0.4 + i * aw * 0.06, y + 16);
        ctx.lineTo(ax - aw * 0.4 + i * aw * 0.06, y);
    }

    for (let i = 4; i >= 0; i--)
    {
        const y = pb - (i + 1) * 16;
        ctx.lineTo(ax + aw * 0.4 - i * aw * 0.06, y);
        ctx.lineTo(ax + aw * 0.4 - i * aw * 0.06, y + 16);
    }

    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Луч света из арки на пол.
    ctx.fillStyle = 'rgba(255,240,190,.32)';
    ctx.beginPath();
    ctx.moveTo(ax - aw * 0.3, top + 30);
    ctx.lineTo(ax + aw * 0.3, top + 30);
    ctx.lineTo(ax + aw * 1.4, h + 10);
    ctx.lineTo(ax - aw * 0.9, h + 10);
    ctx.closePath();
    ctx.fill();

    // Факелы-чаши по сторонам комнаты.
    for (const fx of [ w * 0.42, w * 0.66 ])
    {
        ctx.fillStyle = '#8A5A34';
        ctx.fillRect(fx - 4, h * 0.36, 8, 34);
        ctx.fillStyle = '#B8502E';
        ctx.beginPath();
        ctx.moveTo(fx - 18, h * 0.36);
        ctx.lineTo(fx + 18, h * 0.36);
        ctx.lineTo(fx + 10, h * 0.36 + 12);
        ctx.lineTo(fx - 10, h * 0.36 + 12);
        ctx.fill();
        ctx.fillStyle = '#FFB13B';
        ctx.beginPath();
        ctx.moveTo(fx - 12, h * 0.36);
        ctx.quadraticCurveTo(fx - 8, h * 0.36 - 20, fx, h * 0.36 - 28);
        ctx.quadraticCurveTo(fx + 8, h * 0.36 - 20, fx + 12, h * 0.36);
        ctx.fill();
        ctx.fillStyle = '#FFF1B0';
        ctx.beginPath();
        ctx.ellipse(fx, h * 0.36 - 6, 5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

/** Ступенчатый меандр майя (лента узора). */
function fret (ctx: CanvasRenderingContext2D, x0: number, y: number, w: number, h: number, col: string, bg: string): void
{
    ctx.fillStyle = bg;
    ctx.fillRect(x0, y, w, h);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'miter';
    const step = h * 1.6;

    for (let x = x0; x < x0 + w; x += step)
    {
        ctx.beginPath();
        ctx.moveTo(x, y + h - 4);
        ctx.lineTo(x, y + 4);
        ctx.lineTo(x + step * 0.6, y + 4);
        ctx.lineTo(x + step * 0.6, y + h * 0.5);
        ctx.lineTo(x + step * 0.3, y + h * 0.5);
        ctx.moveTo(x + step * 0.3, y + h - 4);
        ctx.lineTo(x + step, y + h - 4);
        ctx.stroke();
    }
}

/** Милая голова змея-стража (образ пернатого змея): нефритовая, с перьями, пасть открыта. Смотрит вправо. */
function drawSerpent (ctx: CanvasRenderingContext2D): void
{
    ctx.translate(35, 30);
    [ '#FF6A5C', '#FFD84A', '#3BDDB0' ].forEach((col, i) =>
    {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(-22 - i * 2, -16 + i * 7, 14, 6, -0.8 + i * 0.4, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.fillStyle = '#1E9C7A';
    ctx.beginPath();
    ctx.roundRect(-24, -18, 46, 34, 12);
    ctx.fill();
    ctx.fillStyle = '#2BC79B';
    ctx.beginPath();
    ctx.roundRect(-24, -18, 46, 16, 10);
    ctx.fill();
    ctx.fillStyle = '#1E9C7A';
    ctx.beginPath();
    ctx.roundRect(-14, 18, 36, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#6E1F2A';
    ctx.fillRect(-10, 12, 30, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(2, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B2E33';
    ctx.beginPath();
    ctx.arc(4, -6, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFD84A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-12, 2, 5, 0, Math.PI * 1.5);
    ctx.stroke();
}

/** Лопата: черенок вдоль +x от ручки (точка вращения — у ручки). */
function drawShovel (ctx: CanvasRenderingContext2D): void
{
    ctx.translate(18, 15);
    const len = 78;
    ctx.fillStyle = '#8A5A34';
    ctx.beginPath();
    ctx.roundRect(-12, -3, len - 10, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#5E3410';
    ctx.beginPath();
    ctx.roundRect(-16, -8, 6, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#B9C4CE';
    ctx.beginPath();
    ctx.moveTo(len - 16, -11);
    ctx.quadraticCurveTo(len + 18, -12, len + 22, 0);
    ctx.quadraticCurveTo(len + 18, 12, len - 16, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.fillRect(len - 12, -7, 16, 3);
}
