import { STRINGS } from '../../../../config/strings';
import type Phaser from 'phaser';
import type { ThreatType } from '../../../../core/level';
import type { HeroView } from '../../HeroView';
import type { ThreatArea } from '../ThreatRenderer';
import { clamp01, lerp, Poly, rand, SceneThreatRenderer } from './SceneThreatRenderer';

const C = {
    rib: 0xc6b8f5,
    frame: 0x5a4aa8,
    ink: 0x0b2e33,
    air: 0x5a4aa8,
    frost: 0xffffff,
    alarm: 0xff3b5c,
    alarmOff: 0xe89aae,
    tape: 0xffd86b
};

/** Заплатка скотча на трещине. */
interface Tape
{
    readonly img: Phaser.GameObjects.Image;
    readonly ang: number;
    readonly dx: number;
}

const MAX_TAPES = 6;
const ITEMS = [ 'cup', 'sock', 'duck', 'cookie' ] as const;

/**
 * Космос — «Пробоина в ракете» (макет survival-picks.html): каюта ракеты (рёбра обшивки, трубы, лестница,
 * пульт со стрелкой «Воздух»), в иллюминаторах летят звёзды. Большое окно треснуло — туда со свистом
 * утекает воздух, затягивает чашку, носок, утёнка и печеньку; трещина растёт, по краю иней, в панике
 * мигает красная лампа. Мишка парит в невесомости с рулоном скотча.
 * Сбор фишек — «тррр-ШЛЁП!»: мишка подлетает и клеит полоску скотча крест-накрест, заплатки копятся.
 */
export class RocketThreatRenderer extends SceneThreatRenderer
{
    readonly type: ThreatType = 'air';

    private readonly poly = new Poly();
    private readonly hx: number;
    private readonly hy: number;
    private readonly hr: number;
    private readonly smalls: ReadonlyArray<{ x: number; y: number; r: number }>;
    private readonly items: Phaser.GameObjects.Image[];
    private readonly roll: Phaser.GameObjects.Image;
    private readonly tapes: Tape[] = [];
    private readonly crack: Float32Array;
    private readonly panelX: number;
    private readonly panelY: number;
    private tapedThisAction = false;
    private lastLevel = 0;

    constructor (scene: Phaser.Scene, area: ThreatArea, hero: HeroView)
    {
        super(scene, area, hero);
        this.hr = this.H * 0.21;
        this.hx = this.L + this.W * 0.36;
        this.hy = this.T + this.H * 0.44;
        this.smalls = [
            { x: this.L + this.W * 0.1, y: this.T + this.H * 0.36, r: this.H * 0.09 },
            { x: this.L + this.W * 0.6, y: this.T + this.H * 0.2, r: this.H * 0.075 }
        ];
        this.panelX = this.L + this.W * 0.08;
        this.panelY = this.B - this.H * 0.3;
        const local = (p: { x: number; y: number; r: number }) => ({ x: p.x - this.L, y: p.y - this.T, r: p.r });
        this.backdrop('rocket', (ctx, w, h) => drawCabin(ctx, w, h, [ local({ x: this.hx, y: this.hy, r: this.hr }), ...this.smalls.map(local) ],
            this.panelX - this.L, this.panelY - this.T));

        // Трещины: для каждой ветки — угол и изгибы (детерминированно).
        const r = rand(7);
        this.crack = new Float32Array(9 * 6);

        for (let i = 0; i < 9; i++)
        {
            this.crack[i * 6] = (i / 9) * Math.PI * 2 + r() * 0.5;
            this.crack[i * 6 + 1] = 0.5 + r() * 0.5;

            for (let j = 0; j < 4; j++)
            {
                this.crack[i * 6 + 2 + j] = (r() - 0.5) * 0.8;
            }
        }

        this.items = ITEMS.map((kind) => this.prop(`rocket-${kind}`, 36, 36, 18, 18, (ctx) => drawItem(ctx, kind)).setDepth(area.depthWall + 0.1));
        this.roll = this.prop('rocket-roll', 30, 30, 15, 15, (ctx) =>
        {
            ctx.fillStyle = '#E0B23A';
            ctx.beginPath();
            ctx.arc(15, 16, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFD86B';
            ctx.beginPath();
            ctx.arc(15, 14, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#EFE9FF';
            ctx.beginPath();
            ctx.arc(15, 14, 6, 0, Math.PI * 2);
            ctx.fill();
        }).setDepth(area.depthFront + 0.1);

        for (let i = 0; i < MAX_TAPES; i++)
        {
            const img = this.prop('rocket-tape', 96, 26, 48, 13, drawTape).setDepth(area.depthWall + 0.15).setVisible(false);
            this.tapes.push({ img, ang: (i % 2 ? -0.7 : 0.7) + (r() - 0.5) * 0.4, dx: (r() - 0.5) * 22 });
        }
    }

    protected override onAction (): void
    {
        this.tapedThisAction = false;
    }

    protected draw (t: number, act: number): void
    {
        const time = this.time;
        const u = this.heroUnit(0.72);
        const ix = this.hx - this.hr * 0.2;
        const iy = this.hy + this.hr * 0.12;

        // Угроза сильно упала (новый уровень, рестарт) — заплатки снимаем.
        if (t < this.lastLevel - 0.3 || t < 0.02)
        {
            this.tapes.forEach((tp) => tp.img.setVisible(false));
        }

        this.lastLevel = t;
        this.drawWindows(time);
        this.drawCrack(ix, iy, t);

        // Шлёп: на середине действия появляется новая полоска.
        if (act >= 0.5 && !this.tapedThisAction)
        {
            this.tapedThisAction = true;
            const free = this.tapes.find((tp) => !tp.img.visible) ?? this.tapes[0];
            free.img.setVisible(true).setPosition(ix + free.dx, iy).setRotation(free.ang).setScale(this.hr / 70);
        }

        this.drawAir(ix, iy, t, time);
        this.drawPanel(t, time, act);

        // Мишка парит; на сбор фишек подлетает к окну.
        const reach = act >= 0 ? Math.sin(act * Math.PI) : 0;
        const fx = lerp(this.L + this.W * 0.57, ix + this.hr * 1.2, reach * 0.8);
        const fy = this.B - this.H * 0.1 + Math.sin(time * 1.3) * 8 - reach * this.H * 0.2;
        const rot = Math.sin(time * 0.8) * 0.12 + 0.15 * t - reach * 0.35;
        this.placeHero(fx, fy, rot, 0.72);
        const pawX = fx + Math.cos(rot) * -52 * u - Math.sin(rot) * -74 * u;
        const pawY = fy + Math.sin(rot) * -52 * u + Math.cos(rot) * -74 * u;
        this.roll.setPosition(pawX, pawY).setRotation(time * (act >= 0 ? 8 : 0.5));

        if (act >= 0.35 && act < 0.85)
        {
            this.say('tape', STRINGS.scene.tape, ix, this.hy - this.hr - 30, act < 0.75 ? 1 : (0.85 - act) / 0.1);
        }
    }

    /** Звёзды в иллюминаторах летят вниз — ракета в полёте. */
    private drawWindows (time: number): void
    {
        const g = this.wall;
        const wins = [ { x: this.hx, y: this.hy, r: this.hr }, ...this.smalls ];

        for (let w = 0; w < wins.length; w++)
        {
            const { x, y, r } = wins[w];
            const rr = rand(31 + w);

            for (let i = 0; i < 14; i++)
            {
                const sx = x - r + rr() * r * 2;
                const sy = y - r + ((rr() * r * 2 + time * (24 + rr() * 30)) % (r * 2));

                if ((sx - x) ** 2 + (sy - y) ** 2 > (r - 4) ** 2)
                {
                    continue;
                }

                g.fillStyle(0xffffff, 0.9);
                g.fillRect(sx, sy - 5, 1.6, 5);
            }
        }
    }

    /** Трещина растёт с угрозой, дырочка, иней по краю окна. */
    private drawCrack (ix: number, iy: number, t: number): void
    {
        const g = this.wall;
        const max = this.hr * 1.1;
        g.lineStyle(2.6, 0xffffff, 0.95);

        for (let i = 0; i < 9; i++)
        {
            const len = max * this.crack[i * 6 + 1] * clamp01(t * 1.4 - i * 0.04);

            if (len < 3)
            {
                continue;
            }

            let x = ix;
            let y = iy;
            let a = this.crack[i * 6];
            this.poly.begin().add(x, y);

            for (let j = 0; j < 4; j++)
            {
                a += this.crack[i * 6 + 2 + j];
                const nx = x + Math.cos(a) * len / 4;
                const ny = y + Math.sin(a) * len / 4;

                // Трещина только по стеклу.
                if ((nx - this.hx) ** 2 + (ny - this.hy) ** 2 > (this.hr - 3) ** 2)
                {
                    break;
                }

                x = nx;
                y = ny;
                this.poly.add(x, y);
            }

            this.poly.stroke(g);
        }

        g.fillStyle(0x0d0b33, 1);
        g.fillCircle(ix, iy, 3 + t * 7);

        // Иней по ободу: растёт с угрозой.
        g.fillStyle(C.frost, 0.3 + t * 0.45);

        for (let i = 0; i < 18; i++)
        {
            const a = (i / 18) * Math.PI * 2;
            const r = this.hr + 12 + Math.sin(i * 3) * 3;
            g.fillCircle(this.hx + Math.cos(a) * r, this.hy + Math.sin(a) * r, 3 + t * 8);
        }
    }

    /** Струйки воздуха и вещи, которые тянет к дырке. */
    private drawAir (ix: number, iy: number, t: number, time: number): void
    {
        const g = this.wall;
        const r = rand(12);
        const n = 16 + Math.round(t * 14);

        for (let i = 0; i < n; i++)
        {
            const a = r() * Math.PI * 2;
            const d0 = this.hr * 1.2 + r() * this.H * 0.55;
            const k = (time * (0.35 + t * 0.9) + r()) % 1;
            const d = d0 * (1 - k);
            const x = ix + Math.cos(a) * d;
            const y = iy + Math.sin(a) * d;
            const tail = 10 + t * 26;
            g.lineStyle(3.4, C.air, 0.75 * Math.sin(k * Math.PI));
            g.lineBetween(x, y, x + Math.cos(a) * tail, y + Math.sin(a) * tail);
        }

        const starts = [ [ 0.06, 0.8 ], [ 0.9, 0.78 ], [ 0.24, 0.12 ], [ 0.8, 0.4 ] ];

        for (let i = 0; i < this.items.length; i++)
        {
            const k = (time * (0.07 + t * 0.1) + i * 0.27) % 1;
            const e = k * k;
            const sx = this.L + this.W * starts[i][0];
            const sy = this.T + this.H * starts[i][1];
            this.items[i].setPosition(lerp(sx, ix, e), lerp(sy, iy, e)).setRotation(time * (1 + i * 0.3)).setScale(1.35 * (1 - e * 0.6));
        }
    }

    /** Пульт: мигающие кнопки, стрелка «Воздух»; лампа тревоги на потолке. */
    private drawPanel (t: number, time: number, act: number): void
    {
        const g = this.wall;
        const px = this.panelX;
        const py = this.panelY;
        const air = clamp01(1 - t + (act >= 0 ? 0.06 : 0));
        const cx = px + 46;
        const cy = py + 62;
        g.lineStyle(4, air < 0.4 ? C.alarm : 0x3bddb0, 1);
        g.lineBetween(cx, cy, cx + Math.cos(Math.PI + air * Math.PI) * 30, cy + Math.sin(Math.PI + air * Math.PI) * 30);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(cx, cy, 4);
        const colors = [ 0xff6a8a, 0xffd86b, 0x3bddb0, 0x7fb8ff ];

        for (let i = 0; i < 4; i++)
        {
            const on = Math.sin(time * 3 + i * 1.7) > 0;
            g.fillStyle(colors[i], on ? 1 : 0.35);
            g.fillCircle(px + 112 + (i % 2) * 26, py + 30 + Math.floor(i / 2) * 26, 8);
        }

        const alarm = t >= 0.6 && Math.sin(time * 6) > 0;
        const lx = this.L + this.W * 0.5;
        g.fillStyle(alarm ? C.alarm : C.alarmOff, 1);
        g.slice(lx, this.T + 30, 14, Math.PI, 0, false);
        g.fillPath();

        if (alarm)
        {
            g.fillStyle(C.alarm, 0.12);
            g.fillRect(this.L, this.T, this.W, this.H);
        }
    }
}

/** Каюта ракеты: обшивка с рёбрами, трубы, лестница, пол-решётка, иллюминаторы, корпус пульта. */
function drawCabin (ctx: CanvasRenderingContext2D, w: number, h: number, wins: ReadonlyArray<{ x: number; y: number; r: number }>, px: number, py: number): void
{
    let gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#F2EDFF');
    gr.addColorStop(1, '#D6CBFF');
    ctx.fillStyle = gr;
    ctx.fillRect(-10, -10, w + 20, h + 20);

    // Рёбра обшивки — дугами, как внутри цилиндра.
    ctx.strokeStyle = '#C6B8F5';
    ctx.lineWidth = 4;

    for (let x = 40; x < w; x += 120)
    {
        ctx.beginPath();
        ctx.moveTo(x, -10);
        ctx.quadraticCurveTo(x + 18, h / 2, x, h + 10);
        ctx.stroke();
    }

    ctx.fillStyle = '#B7A6EE';

    for (let x = 40; x < w; x += 120)
    {
        for (let y = 30; y < h; y += 60)
        {
            ctx.beginPath();
            ctx.arc(x + 9, y, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Трубы под потолком.
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#9C8BDB';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-10, 18);
    ctx.lineTo(w + 10, 18);
    ctx.stroke();
    ctx.strokeStyle = '#FF9EC7';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-10, 36);
    ctx.lineTo(w * 0.42, 36);
    ctx.quadraticCurveTo(w * 0.46, 36, w * 0.46, 50);
    ctx.lineTo(w * 0.46, 70);
    ctx.stroke();

    // Лестница справа.
    ctx.strokeStyle = '#9C8BDB';
    ctx.lineWidth = 5;
    const lx = w * 0.8;
    ctx.beginPath();
    ctx.moveTo(lx, h * 0.3);
    ctx.lineTo(lx, h);
    ctx.moveTo(lx + 34, h * 0.3);
    ctx.lineTo(lx + 34, h);

    for (let y = h * 0.34; y < h; y += 26)
    {
        ctx.moveTo(lx, y);
        ctx.lineTo(lx + 34, y);
    }

    ctx.stroke();

    // Пол-решётка.
    const fy = h - h * 0.06;
    ctx.fillStyle = '#9C8BDB';
    ctx.fillRect(-10, fy, w + 20, h - fy + 10);
    ctx.fillStyle = '#B7A6EE';

    for (let x = 0; x < w; x += 22)
    {
        ctx.fillRect(x, fy + 5, 11, h);
    }

    // Иллюминаторы: тёмный космос, планетка в большом, обод с заклёпками.
    wins.forEach(({ x, y, r }, i) =>
    {
        ctx.fillStyle = '#5A4AA8';
        ctx.beginPath();
        ctx.arc(x, y + 3, r + 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7A6AD0';
        ctx.beginPath();
        ctx.arc(x, y, r + 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#C6B8F5';

        for (let k = 0; k < 10; k++)
        {
            const a = (k / 10) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7), 2.6, 0, Math.PI * 2);
            ctx.fill();
        }

        gr = ctx.createRadialGradient(x, y, 2, x, y, r * 1.2);
        gr.addColorStop(0, '#2B2A7A');
        gr.addColorStop(1, '#0D0B33');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        if (i === 0)
        {
            ctx.save();
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = '#FF9EC7';
            ctx.beginPath();
            ctx.arc(x + r * 0.4, y + r * 0.35, r * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFD86B';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(x + r * 0.4, y + r * 0.35, r * 0.5, r * 0.12, -0.3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        ctx.strokeStyle = 'rgba(255,255,255,.45)';
        ctx.lineWidth = Math.max(3, r * 0.1);
        ctx.beginPath();
        ctx.arc(x, y, r * 0.78, -2.5, -1.7);
        ctx.stroke();
    });

    // Корпус пульта со шкалой «Воздух».
    ctx.fillStyle = '#3B2F8A';
    ctx.beginPath();
    ctx.roundRect(px - 4, py + 4, 172, 98, 16);
    ctx.fill();
    ctx.fillStyle = '#5A4AA8';
    ctx.beginPath();
    ctx.roundRect(px - 4, py, 172, 98, 16);
    ctx.fill();
    ctx.fillStyle = '#2B2370';
    ctx.beginPath();
    ctx.roundRect(px + 6, py + 10, 82, 78, 10);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px + 46, py + 62, 32, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 13px "Arial Black", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(STRINGS.scene.airGauge, px + 46, py + 82, 76);
}

function drawItem (ctx: CanvasRenderingContext2D, kind: typeof ITEMS[number]): void
{
    ctx.translate(18, 18);

    if (kind === 'cup')
    {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(-10, -10, 20, 20, 4);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(11, 0, 6, -1.4, 1.4);
        ctx.stroke();
        ctx.fillStyle = '#FF6AA2';
        ctx.fillRect(-10, -4, 20, 5);
    }
    else if (kind === 'sock')
    {
        ctx.fillStyle = '#3BDDB0';
        ctx.beginPath();
        ctx.moveTo(-6, -15);
        ctx.lineTo(5, -15);
        ctx.lineTo(5, 5);
        ctx.lineTo(15, 8);
        ctx.lineTo(12, 15);
        ctx.lineTo(-6, 12);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-6, -15, 11, 5);
    }
    else if (kind === 'duck')
    {
        ctx.fillStyle = '#FFD84A';
        ctx.beginPath();
        ctx.ellipse(0, 4, 13, 8, 0, 0, Math.PI * 2);
        ctx.arc(-6, -6, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FF8A2A';
        ctx.fillRect(-17, -7, 6, 4);
        ctx.fillStyle = '#0B2E33';
        ctx.beginPath();
        ctx.arc(-7, -8, 1.6, 0, Math.PI * 2);
        ctx.fill();
    }
    else
    {
        ctx.fillStyle = '#C98A4A';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5E3410';

        for (const [ dx, dy ] of [ [ -4, -4 ], [ 4, 1 ], [ -1, 5 ] ])
        {
            ctx.beginPath();
            ctx.arc(dx, dy, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

/** Полоска жёлтого скотча с зубчатыми концами. */
function drawTape (ctx: CanvasRenderingContext2D): void
{
    ctx.translate(48, 13);
    ctx.fillStyle = '#FFD86B';
    ctx.beginPath();
    ctx.moveTo(-44, -10);

    for (let i = 0; i <= 4; i++)
    {
        ctx.lineTo(44 + (i % 2 ? 3 : 0), -10 + i * 5);
    }

    for (let i = 0; i <= 4; i++)
    {
        ctx.lineTo(-44 - (i % 2 ? 3 : 0), 10 - i * 5);
    }

    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fillRect(-44, -7, 88, 4);
}
