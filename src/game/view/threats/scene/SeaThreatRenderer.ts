import { STRINGS } from '../../../../config/strings';
import type Phaser from 'phaser';
import type { ThreatType } from '../../../../core/level';
import type { HeroView } from '../../HeroView';
import type { ThreatArea } from '../ThreatRenderer';
import { clamp01, lerp, Poly, rand, SceneThreatRenderer } from './SceneThreatRenderer';

const C = {
    skyTop: '#8FE0FF',
    skyLow: '#E6FBFF',
    seaFar: '#5FD0EE',
    seaDeep: '#1E9CD0',
    back: 0x0d86bf,
    water: 0x22b8e0,
    waterLight: 0x7fe3f7,
    waterDeep: 0x0b6fa6,
    ring: 0xffd23a,
    ringDark: 0xd4920e,
    beak: 0xff7a2e,
    ink: 0x0b2e33,
    fin: 0x7a8ca8,
    finDark: 0x5a6a86,
    pump: 0xff4d5e
};

/** Доля высоты комнаты: линия горизонта и уровень воды у мишки. */
const HORIZON = 0.4;
const SEA_LINE = 0.66;

/**
 * Вода — «У острова и акула» (макет survival.html, вариант Б): бирюзовая бухта у острова с пальмой
 * и сундуком, на якоре кораблик. Мишка плавает в надувном утёнке; в круге дырочка — «пшшш»:
 * круг худеет, мишка садится глубже (это и есть шкала). С ростом угрозы акулий плавник (мультяшный)
 * кружит всё ближе. Сбор фишек — мишка качает насосом «пых-пых», круг раздувается, плавник отплывает.
 */
export class SeaThreatRenderer extends SceneThreatRenderer
{
    readonly type: ThreatType = 'water';

    private readonly ship: Phaser.GameObjects.Image;
    private readonly pumpBody: Phaser.GameObjects.Image;
    private readonly pumpHandle: Phaser.GameObjects.Image;
    private readonly poly = new Poly();
    private readonly bubX = new Float32Array(10);
    private readonly bubS = new Float32Array(10);
    private readonly bx: number;
    private readonly seaY: number;
    private readonly horizonY: number;
    /** Когда мишка последний раз качал насос (секунды сцены): плавник отплывает и снова подкрадывается. */
    private scaredAt = -99;

    constructor (scene: Phaser.Scene, area: ThreatArea, hero: HeroView)
    {
        super(scene, area, hero);
        this.horizonY = this.T + this.H * HORIZON;
        this.seaY = this.T + this.H * SEA_LINE;
        this.bx = this.L + this.W * 0.44;

        this.backdrop('sea', (ctx, w, h) => drawBay(ctx, w, h));
        this.ship = this.prop('sea-ship', 150, 120, 75, 96, drawShip)
            .setDepth(area.depthWall - 0.1)
            .setScale(Math.min(1, this.H / 520));
        this.pumpBody = this.prop('sea-pump', 40, 80, 20, 80, (ctx) =>
        {
            ctx.fillStyle = '#C42446';
            roundRect(ctx, 6, 14, 28, 66, 9);
            ctx.fill();
            ctx.fillStyle = '#FF4D5E';
            roundRect(ctx, 6, 10, 26, 66, 9);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.5)';
            ctx.fillRect(11, 18, 5, 48);
        }).setDepth(area.depthFront + 0.2).setVisible(false);
        this.pumpHandle = this.prop('sea-pump-handle', 50, 50, 25, 50, (ctx) =>
        {
            ctx.fillStyle = '#0B2E33';
            ctx.fillRect(22, 8, 6, 42);
            roundRect(ctx, 2, 2, 46, 11, 5);
            ctx.fill();
        }).setDepth(area.depthFront + 0.19).setVisible(false);

        const r = rand(17);

        for (let i = 0; i < this.bubX.length; i++)
        {
            this.bubX[i] = this.L + r() * this.W;
            this.bubS[i] = r();
        }
    }

    protected override onAction (): void
    {
        this.scaredAt = this.time;
    }

    protected draw (t: number, act: number): void
    {
        const time = this.time;
        const pulse = act >= 0 ? 1 - act : 0;
        const u = this.heroUnit(0.8);
        const swell = Math.sin(time * 1.1) * 5;
        const seaY = this.seaY + swell;

        // Кораблик на якоре качается.
        this.ship.setPosition(this.L + this.W * 0.13, this.horizonY + 8 + Math.sin(time * 1.2) * 1.5)
            .setRotation(Math.sin(time * 1.2) * 0.04);
        this.drawGlints(time);

        // Мишка в круге: чем сильнее сдулся круг, тем глубже сидит.
        const puff = clamp01(1 - t * 0.92 + pulse * 0.25);
        const rel = Math.min(74, lerp(20, 78, t) - pulse * 6);
        const bob = Math.sin(time * 2.2) * 2;
        const feetY = seaY + rel * u + bob;
        const ringY = seaY - 4 * u + bob;
        const tilt = Math.sin(time * 1.1 + 0.6) * 0.06;
        this.placeHero(this.bx, feetY, tilt, 0.8);

        // Плавник: кружит по эллипсу вокруг мишки, ближе с угрозой; после насоса отплывает.
        const scare = clamp01(1 - (time - this.scaredAt) / 2.4);
        const near = clamp01((t - 0.15) / 0.85);
        const fr = lerp(this.W * 0.46, 120 * u, near) + scare * scare * this.W * 0.25;
        const fa = time * 0.8;
        const fx = this.bx + Math.cos(fa) * fr;
        const fy = seaY + 26 * u + Math.sin(fa) * 22 * u;
        const finBehind = Math.sin(fa) < 0;

        // Задняя волна.
        const back = this.back;
        back.fillStyle(C.back, 1);
        this.poly.surface((x) => seaY - 8 + Math.sin(x * 0.03 + time * 2.1 + 2) * 4, this.L - 4, this.R + 4, this.B + 8).fill(back);

        if (finBehind)
        {
            this.drawFin(back, fx, fy, fa, u);
        }

        // Мишка в подлодке — круг ему не нужен.
        if (!this.helper)
        {
            this.drawRing(back, ringY, u, puff, 'back', tilt);
        }

        // Передняя вода (полупрозрачная: видно ноги мишки).
        const front = this.front;
        const wave = (x: number): number => seaY + Math.sin(x * 0.022 + time * 2.1) * 4 + Math.sin(x * 0.055 - time * 3) * 1.6;
        front.fillStyle(C.water, 0.72);
        this.poly.surface(wave, this.L - 4, this.R + 4, this.B + 8).fill(front);
        front.fillStyle(C.waterDeep, 0.35);
        this.poly.surface((x) => seaY + 70 + Math.sin(x * 0.02 + time) * 6, this.L - 4, this.R + 4, this.B + 8).fill(front);

        for (const d of [ 28, 62 ])
        {
            front.lineStyle(4, 0xffffff, 0.16);
            this.poly.line((x) => seaY + d + Math.sin(x * 0.02 + time * 1.6 + d) * 4, this.L, this.R).stroke(front);
        }

        front.lineStyle(4, 0xffffff, 0.9);
        this.poly.line(wave, this.L - 4, this.R + 4).stroke(front);

        if (!this.helper)
        {
            this.drawRing(front, ringY, u, puff, 'front', tilt);
        }

        if (!finBehind)
        {
            this.drawFin(front, fx, fy, fa, u);
        }

        if (!this.helper)
        {
            this.drawLeak(ringY, u, t, time);
        }

        this.drawBubbles(seaY, time);
        this.drawPump(pulse, ringY, u, act);
    }

    /** Блики на дальнем море и облака. */
    private drawGlints (time: number): void
    {
        const g = this.wall;

        for (let i = 0; i < 12; i++)
        {
            const y = this.horizonY + 8 + ((i * 17) % Math.max(20, this.seaY - this.horizonY - 20));
            const x = this.L + ((i * 97 + time * (8 + (i % 3) * 5)) % (this.W + 40)) - 20;
            g.fillStyle(0xffffff, 0.5);
            g.fillRoundedRect(x, y, 12 + (i % 3) * 5, 3, 1.5);
        }

        for (let i = 0; i < 2; i++)
        {
            const x = this.L + ((time * (5 + i * 3) + i * 330) % (this.W + 160)) - 80;
            const y = this.T + 46 + i * 44;
            const s = 1 - i * 0.25;
            g.fillStyle(0xffffff, 0.95);
            g.fillCircle(x, y, 16 * s);
            g.fillCircle(x + 18 * s, y - 7 * s, 20 * s);
            g.fillCircle(x + 38 * s, y, 15 * s);
            g.fillRect(x, y, 38 * s, 15 * s);
        }
    }

    /**
     * Круг-утёнок: тугая «трубка» из кружков по эллипсу (тёмная толщина, жёлтое лицо, блик).
     * half — задняя (за мишкой) или передняя половина. Толщина — насколько надут (puff).
     */
    private drawRing (g: Phaser.GameObjects.Graphics, y: number, u: number, puff: number, half: 'back' | 'front', tilt: number): void
    {
        const rx = 86 * u;
        const ry = 20 * u;
        const th = lerp(5, 17, puff) * u;
        const x0 = this.bx;
        const n = 54;
        const a0 = half === 'back' ? Math.PI : 0;
        const cos = Math.cos(tilt);
        const sin = Math.sin(tilt);
        const at = (a: number, dy: number): [ number, number ] =>
        {
            const ex = Math.cos(a) * rx;
            const ey = Math.sin(a) * ry + dy;

            return [ x0 + ex * cos - ey * sin, y + ex * sin + ey * cos ];
        };

        for (const [ color, dy, rr ] of [ [ C.ringDark, 4, 1 ], [ C.ring, 0, 1 ] ] as const)
        {
            g.fillStyle(color, 1);

            for (let i = 0; i <= n; i++)
            {
                const [ px, py ] = at(a0 + (i / n) * Math.PI, dy);
                g.fillCircle(px, py, th * rr);
            }
        }

        // Блик сверху трубки — тонкая светлая полоска.
        g.lineStyle(Math.max(2, th * 0.4), 0xffffff, 0.55);
        this.poly.begin();

        for (let i = 3; i <= n - 3; i++)
        {
            const [ px, py ] = at(a0 + (i / n) * Math.PI, -th * 0.5);
            this.poly.add(px, py);
        }

        this.poly.stroke(g);

        if (half === 'front')
        {
            // Голова утёнка спереди слева, клюв; сдулся — голова никнет и мельчает.
            const [ hx0, hy0 ] = at(Math.PI * 0.86, 0);
            const hr = lerp(12, 20, puff) * u;
            const hx = hx0;
            const hy = hy0 - th - 10 * u * (0.5 + puff * 0.5);
            g.fillStyle(C.ringDark, 1);
            g.fillCircle(hx, hy + 3, hr);
            g.fillStyle(C.ring, 1);
            g.fillCircle(hx, hy, hr);
            g.fillStyle(C.beak, 1);
            g.fillEllipse(hx - hr * 0.95, hy + 2, hr * 1.1, hr * 0.6);
            g.fillStyle(C.ink, 1);
            g.fillCircle(hx - hr * 0.35, hy - hr * 0.25, 2.6 * u + 0.6);
        }
    }

    /** Мультяшный акулий плавник с пенной дорожкой. */
    private drawFin (g: Phaser.GameObjects.Graphics, x: number, y: number, a: number, u: number): void
    {
        const dir = -Math.sin(a) >= 0 ? 1 : -1;
        const s = 1.15 * u;
        g.lineStyle(3, 0xffffff, 0.8);
        g.strokeEllipse(x, y + 2, 52 * s, 10 * s);
        g.fillStyle(C.finDark, 1);
        g.fillTriangle(x - 16 * dir * s, y + 1, x + 14 * dir * s, y + 1, x + 10 * dir * s, y - 34 * s);
        g.fillStyle(C.fin, 1);
        this.poly.begin()
            .add(x - 16 * dir * s, y)
            .add(x - 10 * dir * s, y - 14 * s)
            .add(x - 2 * dir * s, y - 26 * s)
            .add(x + 10 * dir * s, y - 34 * s)
            .add(x + 6 * dir * s, y - 18 * s)
            .add(x + 12 * dir * s, y)
            .fill(g);
        g.fillStyle(0xffffff, 0.35);
        g.fillTriangle(x - 8 * dir * s, y - 6 * s, x - 3 * dir * s, y - 18 * s, x + 1 * dir * s, y - 6 * s);
    }

    /** Дырочка в круге: пузырьки и «пшшш». */
    private drawLeak (ringY: number, u: number, t: number, time: number): void
    {
        const g = this.front;
        const hx = this.bx + 70 * u;
        const hy = ringY + 6;

        for (let i = 0; i < 6; i++)
        {
            const k = (time * 1.4 + i / 6) % 1;
            g.lineStyle(2, 0xffffff, (1 - k) * 0.9);
            g.strokeCircle(hx + k * 26 + Math.sin(k * 9 + i) * 4, hy - k * 40, 2 + k * 3);
        }

        if (t > 0.15)
        {
            this.say('hiss', STRINGS.scene.hiss, hx + 40, hy + 30, 0.55 + 0.3 * Math.sin(time * 8), 20, false);
        }
    }

    private drawBubbles (seaY: number, time: number): void
    {
        const g = this.front;
        const span = this.B - seaY - 10;

        if (span < 20)
        {
            return;
        }

        for (let i = 0; i < this.bubX.length; i++)
        {
            const y = this.B - ((time * (18 + this.bubS[i] * 26) + this.bubS[i] * 400) % span);
            g.lineStyle(2, 0xffffff, 0.65);
            g.strokeCircle(this.bubX[i] + Math.sin(time * 3 + i) * 3, y, 2 + this.bubS[i] * 3);
        }
    }

    /** Насос слева от круга: на сбор фишек — два качка ручкой и шланг к утёнку. */
    private drawPump (pulse: number, ringY: number, u: number, act: number): void
    {
        const on = act >= 0;
        this.pumpBody.setVisible(on);
        this.pumpHandle.setVisible(on);

        if (!on)
        {
            return;
        }

        const px = this.bx - 86 * u - 46;
        const py = ringY + 10;
        const down = Math.max(0, Math.sin(act * Math.PI * 4)) * 18;
        const pop = Math.min(1, act * 6) * (act > 0.85 ? (1 - act) / 0.15 : 1);
        this.pumpBody.setPosition(px, py).setScale(pop);
        this.pumpHandle.setPosition(px, py - 62 * pop + down * pop).setScale(pop);
        const g = this.front;
        g.lineStyle(4, C.ink, pop);
        g.beginPath();
        g.moveTo(px + 10, py - 12);
        g.lineTo(px + 26, py + 6);
        g.lineTo(this.bx - 80 * u, ringY + 4);
        g.strokePath();
        this.say('pump', STRINGS.scene.pump, px - 20, py + 40, pulse > 0.15 ? 1 : pulse / 0.15);
    }
}

function roundRect (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void
{
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

/** Бухта: небо, дальнее море, мель и остров с пальмой и сундуком (печётся один раз). */
function drawBay (ctx: CanvasRenderingContext2D, w: number, h: number): void
{
    const hz = h * HORIZON;
    let gr = ctx.createLinearGradient(0, 0, 0, hz);
    gr.addColorStop(0, C.skyTop);
    gr.addColorStop(1, C.skyLow);
    ctx.fillStyle = gr;
    ctx.fillRect(-10, -10, w + 20, hz + 10);
    gr = ctx.createLinearGradient(0, hz, 0, h);
    gr.addColorStop(0, C.seaFar);
    gr.addColorStop(1, C.seaDeep);
    ctx.fillStyle = gr;
    ctx.fillRect(-10, hz, w + 20, h - hz + 10);

    // Солнце-блин в углу.
    gr = ctx.createRadialGradient(w * 0.34, h * 0.12, 4, w * 0.34, h * 0.12, 80);
    gr.addColorStop(0, 'rgba(255,248,210,1)');
    gr.addColorStop(0.35, 'rgba(255,236,160,.8)');
    gr.addColorStop(1, 'rgba(255,236,160,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(w * 0.34 - 80, h * 0.12 - 80, 160, 160);

    // Остров справа: мель, песок, пальма, сундук.
    const ix = w * 0.76;
    const iy = hz + h * 0.1;
    ctx.fillStyle = '#7FE0E8';
    ctx.beginPath();
    ctx.ellipse(ix, iy + 18, w * 0.22, h * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFD98A';
    ctx.beginPath();
    ctx.ellipse(ix, iy + 8, w * 0.17, h * 0.1, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.fillRect(ix - w * 0.17, iy + 6, w * 0.34, 4);
    palm(ctx, ix - w * 0.05, iy - h * 0.04, h * 0.32, 0.22);
    palm(ctx, ix + w * 0.08, iy - h * 0.02, h * 0.22, -0.18);
    ctx.fillStyle = '#8A4A22';
    roundRect(ctx, ix + w * 0.02, iy - h * 0.06, 40, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#FFD86B';
    ctx.fillRect(ix + w * 0.02, iy - h * 0.06 + 9, 40, 4);
    ctx.fillRect(ix + w * 0.02 + 17, iy - h * 0.06 + 6, 6, 10);
    // Ракушки и морская звезда.
    ctx.fillStyle = '#FF8A6A';
    star(ctx, ix - w * 0.1, iy + 2, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ix + w * 0.12, iy + 2, 4, 0, Math.PI * 2);
    ctx.fill();
}

function star (ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void
{
    ctx.beginPath();

    for (let i = 0; i < 10; i++)
    {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        const rr = i % 2 ? r * 0.45 : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }

    ctx.closePath();
    ctx.fill();
}

function palm (ctx: CanvasRenderingContext2D, x: number, y: number, h: number, lean: number): void
{
    ctx.strokeStyle = '#A0662E';
    ctx.lineWidth = Math.max(5, h * 0.06);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + h * lean, y - h * 0.6, x + h * lean * 1.4, y - h);
    ctx.stroke();
    const tx = x + h * lean * 1.4;
    const ty = y - h;
    const r = rand(Math.round(h));

    for (let i = 0; i < 7; i++)
    {
        const a = -Math.PI / 2 + (i - 3) * 0.5 + (r() - 0.5) * 0.2;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(a);
        ctx.fillStyle = i % 2 ? '#2E9A55' : '#3BB86A';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(h * 0.28, -10, h * 0.55, 8);
        ctx.quadraticCurveTo(h * 0.28, 3, 0, 0);
        ctx.fill();
        ctx.restore();
    }

    ctx.fillStyle = '#6B3E1E';
    ctx.beginPath();
    ctx.arc(tx - 4, ty + 5, 5, 0, Math.PI * 2);
    ctx.arc(tx + 5, ty + 6, 5, 0, Math.PI * 2);
    ctx.fill();
}

/** Кораблик-парусник (свой): корпус, два паруса, флажок с лапкой. Ватерлиния — в точке (75, 96). */
function drawShip (ctx: CanvasRenderingContext2D): void
{
    ctx.translate(75, 96);
    ctx.fillStyle = '#8A4A22';
    ctx.beginPath();
    ctx.moveTo(-60, -18);
    ctx.lineTo(64, -18);
    ctx.quadraticCurveTo(58, 10, 38, 13);
    ctx.lineTo(-42, 13);
    ctx.quadraticCurveTo(-58, 5, -60, -18);
    ctx.fill();
    ctx.fillStyle = '#FFD86B';
    ctx.fillRect(-55, -13, 115, 4);
    ctx.fillStyle = '#5E3410';

    for (const px of [ -30, -5, 20 ])
    {
        ctx.beginPath();
        ctx.arc(px, -3, 3.2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.strokeStyle = '#5E3410';
    ctx.lineWidth = 4;

    for (const [ mx, mh ] of [ [ -14, 74 ], [ 28, 60 ] ])
    {
        ctx.beginPath();
        ctx.moveTo(mx, -18);
        ctx.lineTo(mx, -18 - mh);
        ctx.stroke();
        ctx.fillStyle = '#FFF6E6';
        ctx.beginPath();
        ctx.moveTo(mx + 3, -22 - mh * 0.9);
        ctx.quadraticCurveTo(mx + 30, -18 - mh * 0.55, mx + 3, -24);
        ctx.closePath();
        ctx.fill();
    }

    ctx.fillStyle = '#3BDDB0';
    ctx.beginPath();
    ctx.moveTo(-14, -92);
    ctx.lineTo(8, -86);
    ctx.lineTo(-14, -80);
    ctx.fill();
    // Якорная цепь.
    ctx.strokeStyle = '#5E3410';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-56, -14);
    ctx.lineTo(-68, 10);
    ctx.stroke();
}
