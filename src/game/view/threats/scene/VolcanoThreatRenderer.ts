import { STRINGS } from '../../../../config/strings';
import type Phaser from 'phaser';
import type { ThreatType } from '../../../../core/level';
import type { HeroView } from '../../HeroView';
import type { ThreatArea } from '../ThreatRenderer';
import { drawLava, LAVA, makeDomes } from './lavaKit';
import type { LavaDomes } from './lavaKit';
import { clamp01, lerp, Poly, SceneThreatRenderer } from './SceneThreatRenderer';

/** До порога паники язык лавы ползёт к камню, после — лава окружает камень и поднимается. */
const PANIC = 0.6;

/**
 * Лава — «Лава ползёт к камню» (макет survival-picks.html): вечер у подножия извергающегося вулкана,
 * мишка стоит на валуне, рядом бочка с водой, в лапах ведро. Язык лавы ползёт слева к камню (до паники
 * угроза — это расстояние), с паники лава окружает камень и поднимается к подбородку.
 * Сбор фишек — мишка выплёскивает ведро на край лавы: толстая струя, облако пара «ПШШ!»,
 * край застывает серыми камнями, лава отползает.
 */
export class VolcanoThreatRenderer extends SceneThreatRenderer
{
    readonly type: ThreatType = 'lava';

    private readonly poly = new Poly();
    private readonly domes: LavaDomes;
    private readonly bucket: Phaser.GameObjects.Image;
    private readonly bx: number;
    private readonly groundY: number;
    private readonly rockTop: number;
    private readonly rockLeft: number;
    private readonly craterX: number;
    private readonly craterY: number;
    /** Куда попала вода в последний раз (для пара и застывших камней). */
    private hitX = 0;
    private hitY = 0;

    constructor (scene: Phaser.Scene, area: ThreatArea, hero: HeroView)
    {
        super(scene, area, hero);
        this.groundY = this.T + this.H * 0.74;
        this.bx = this.L + this.W * 0.6;
        const u = this.heroUnit(0.78);
        this.rockTop = this.B - Math.max(46, this.H * 0.15);
        this.rockLeft = this.bx - 70 * u;
        this.craterX = this.L + this.W * 0.3;
        this.craterY = this.T + this.H * 0.3;
        this.domes = makeDomes(6, this.L, this.R, 5);

        const rockTop = this.rockTop - this.T;
        const rockL = this.rockLeft - this.L;
        const rockR = this.bx + 96 * u - this.L;
        this.backdrop('volcano', (ctx, w, h) => drawVolcano(ctx, w, h, this.craterX - this.L, this.craterY - this.T, this.groundY - this.T, rockL, rockR, rockTop));
        this.bucket = this.prop('volcano-bucket', 44, 44, 22, 22, drawBucket).setDepth(area.depthFront + 0.1).setScale(u / 1.1);
    }

    protected draw (t: number, act: number): void
    {
        const time = this.time;
        const u = this.heroUnit(0.78);
        this.drawEruption(time);

        // Бросок ведра: замах (0–0.25), выплеск (0.25–0.55), ведро опускается.
        let lean = 0;
        let bAng = 0.2;
        let bdx = 0;
        let bdy = 0;

        if (act >= 0)
        {
            if (act < 0.25)
            {
                const k = act / 0.25;
                lean = 0.12 * k;
                bAng = lerp(0.2, 0.9, k);
                bdx = 18 * k;
            }
            else if (act < 0.55)
            {
                const k = (act - 0.25) / 0.3;
                lean = lerp(0.12, -0.22, k);
                bAng = lerp(0.9, -2.2, k);
                bdx = lerp(18, -26, k);
                bdy = -16 * Math.sin(k * Math.PI);
            }
            else
            {
                const k = (act - 0.55) / 0.45;
                lean = lerp(-0.22, 0, k);
                bAng = lerp(-2.2, 0.2, k);
                bdx = lerp(-26, 0, k);
            }
        }

        const feetY = this.rockTop + 2;
        this.placeHero(this.bx, feetY, lean, 0.78);
        const chest = feetY - 46 * u;
        const chin = feetY - 67 * u;
        const bX = this.bx - 46 * u + bdx;
        const bY = chest + 8 + bdy;
        this.bucket.setPosition(bX, bY).setRotation(bAng);

        // Лава: до паники — язык слева до камня, после — разлив от земли до подбородка.
        const before = t <= PANIC;
        const recoil = act >= 0.45 ? 40 * Math.sin(clamp01((act - 0.45) / 0.55) * Math.PI) : 0;
        const frontX = before ? lerp(this.L - 40, this.rockLeft + 8, Math.pow(t / PANIC, 0.9)) - recoil : this.R + 10;
        const level = before ? this.B - lerp(10, 30, t / PANIC) : lerp(this.B - 30, chin + 4, (t - PANIC) / (1 - PANIC)) + recoil * 0.25;
        const g = this.front;

        if (frontX > this.L - 30)
        {
            drawLava(g, this.poly, this.domes, level, this.L - 4, Math.min(this.R + 4, frontX), this.B + 8, time);

            if (before)
            {
                // Бугристый край языка с кромкой.
                for (let i = 0; i < 4; i++)
                {
                    g.fillStyle(i === 0 ? LAVA.top : LAVA.mid, 1);
                    g.fillCircle(frontX, level + 5 + i * 7, 10 + Math.sin(time * 2 + i) * 3);
                }

                g.lineStyle(3, LAVA.rim, 1);
                g.beginPath();
                g.arc(frontX, level + 5, 12, -1.2, 1.2);
                g.strokePath();
            }
        }

        // Куда летит вода: край языка (до паники) или лава у подножия камня.
        if (act >= 0 && act < 0.3)
        {
            this.hitX = before ? Math.max(this.L + 30, frontX) : this.rockLeft - 30;
            this.hitY = level;
        }

        if (act >= 0.3)
        {
            this.drawSplash(act, bX, bY, u);
        }
    }

    /** Извержение: фонтан искр из кратера и клубы дыма. */
    private drawEruption (time: number): void
    {
        const g = this.wall;
        const cx = this.craterX;
        const cy = this.craterY;

        for (let i = 0; i < 4; i++)
        {
            const k = (time * 0.15 + i / 4) % 1;
            g.fillStyle(0x7a4a6a, 0.55 * (1 - k));
            g.fillCircle(cx + k * 50, cy - 16 - k * (this.H * 0.3), 18 + k * 36);
        }

        for (let i = 0; i < 12; i++)
        {
            const k = (time * 0.7 + i / 12) % 1;
            g.fillStyle(LAVA.top, 1 - k);
            g.fillCircle(cx + Math.sin(i * 2.3) * k * 60, cy - Math.sin(k * Math.PI) * this.H * 0.2 + k * 10, 3.2);
        }
    }

    /** Струя воды из ведра, пар «ПШШ!» и застывшие камни на месте удара. */
    private drawSplash (act: number, bX: number, bY: number, u: number): void
    {
        const g = this.front;
        const tx = this.hitX;
        const ty = this.hitY;

        // Застывшая корка — серые камни.
        const crust = clamp01((act - 0.4) / 0.2) * (1 - clamp01((act - 0.85) / 0.15) * 0.5);

        if (crust > 0)
        {
            g.fillStyle(0x5a4a55, crust);

            for (let i = 0; i < 6; i++)
            {
                g.fillEllipse(tx - 30 + i * 12, ty + 3 + (i % 2) * 4, 20, 13);
            }
        }

        // Толстая дуга воды (квадратичная кривая), три слоя: синий, голубой, белый блик.
        if (act < 0.7)
        {
            const k = clamp01((act - 0.3) / 0.25);
            const fade = 1 - clamp01((act - 0.55) / 0.15);
            const sx = bX - 8;
            const sy = bY - 12;
            const cx = (sx + tx) / 2;
            const cy = Math.min(sy, ty) - 90;
            const pt = (v: number): [ number, number ] => [
                (1 - v) * (1 - v) * sx + 2 * (1 - v) * v * cx + v * v * tx,
                (1 - v) * (1 - v) * sy + 2 * (1 - v) * v * cy + v * v * ty
            ];

            for (const [ w, color ] of [ [ 16, 0x2f8fd8 ], [ 10, 0x7fe3f7 ], [ 3, 0xffffff ] ] as const)
            {
                g.lineStyle(w * Math.max(0.8, u), color, fade);
                this.poly.begin();

                for (let i = 0; i <= 20; i++)
                {
                    const [ x, y ] = pt((i / 20) * k);
                    this.poly.add(x, y);
                }

                this.poly.stroke(g);
            }

            for (let i = 0; i < 8; i++)
            {
                const [ x, y ] = pt(Math.max(0, k - i * 0.06));
                g.fillStyle(0xbff3ff, fade);
                g.fillCircle(x + Math.sin(i * 5) * 8, y + Math.cos(i * 3) * 7, 3);
            }
        }

        // Облако пара.
        if (act > 0.48)
        {
            const sp = 1 - clamp01((act - 0.48) / 0.52);
            const k = 1 - sp;

            for (let i = 0; i < 6; i++)
            {
                g.fillStyle(0xffffff, sp * 0.85);
                g.fillCircle(tx - 40 + i * 16, ty - 20 - k * 80 - (i % 2) * 16, 16 + k * 26);
            }

            this.say('steam', STRINGS.scene.steam, tx + 10, ty - 120, sp > 0.3 ? 1 : sp / 0.3);
        }
    }
}

/** Вечернее небо, вулкан с ручьём лавы, земля и валун (печётся один раз). */
function drawVolcano (ctx: CanvasRenderingContext2D, w: number, h: number, cx: number, cy: number, gy: number, rockL: number, rockR: number, rockTop: number): void
{
    let gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#3A1550');
    gr.addColorStop(0.55, '#C2486A');
    gr.addColorStop(1, '#FF9A5C');
    ctx.fillStyle = gr;
    ctx.fillRect(-10, -10, w + 20, h + 20);

    // Звёзды на вечернем небе.
    ctx.fillStyle = 'rgba(255,240,220,.7)';

    for (let i = 0; i < 24; i++)
    {
        ctx.fillRect((i * 137) % w, (i * 53) % (h * 0.35), 2, 2);
    }

    // Дальние горы.
    ctx.fillStyle = '#5A2148';
    ctx.beginPath();
    ctx.moveTo(w * 0.35, gy);
    ctx.lineTo(w * 0.55, gy - h * 0.22);
    ctx.lineTo(w * 0.7, gy - h * 0.12);
    ctx.lineTo(w * 0.86, gy - h * 0.26);
    ctx.lineTo(w + 10, gy - h * 0.1);
    ctx.lineTo(w + 10, gy);
    ctx.fill();

    // Свечение кратера.
    gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, h * 0.32);
    gr.addColorStop(0, 'rgba(255,226,122,.95)');
    gr.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(cx - h * 0.32, cy - h * 0.32, h * 0.64, h * 0.64);

    // Вулкан.
    const half = w * 0.06;
    ctx.fillStyle = '#2E0D1F';
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.36, gy + 4);
    ctx.lineTo(cx - half, cy);
    ctx.quadraticCurveTo(cx, cy + 10, cx + half, cy);
    ctx.lineTo(cx + w * 0.34, gy + 4);
    ctx.fill();
    ctx.fillStyle = '#FFB13B';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, half * 0.9, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ручей лавы по склону.
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,138,42,.45)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy + 6);
    ctx.quadraticCurveTo(cx + w * 0.05, cy + (gy - cy) * 0.6, cx - w * 0.06, gy + 2);
    ctx.stroke();
    ctx.strokeStyle = '#FF7A22';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#FFE27A';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Земля.
    gr = ctx.createLinearGradient(0, gy, 0, h);
    gr.addColorStop(0, '#5A2140');
    gr.addColorStop(1, '#3A1530');
    ctx.fillStyle = gr;
    ctx.fillRect(-10, gy, w + 20, h - gy + 10);
    ctx.fillStyle = 'rgba(255,138,42,.25)';
    ctx.fillRect(-10, gy, w + 20, 4);

    // Валун и бочка с водой.
    ctx.fillStyle = '#2E0D1F';
    ctx.beginPath();
    ctx.moveTo(rockL, h + 6);
    ctx.quadraticCurveTo(rockL - 8, rockTop + 14, rockL + 40, rockTop);
    ctx.lineTo(rockR - 30, rockTop + 2);
    ctx.quadraticCurveTo(rockR + 6, rockTop + 22, rockR + 8, h + 6);
    ctx.fill();
    ctx.fillStyle = '#55203F';
    ctx.beginPath();
    ctx.ellipse((rockL + rockR) / 2, rockTop + 2, (rockR - rockL) * 0.42, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const bx = rockR - 30;
    ctx.fillStyle = '#8A5A34';
    ctx.beginPath();
    ctx.roundRect(bx - 18, rockTop - 50, 36, 48, 8);
    ctx.fill();
    ctx.fillStyle = '#5E3410';
    ctx.fillRect(bx - 18, rockTop - 40, 36, 4);
    ctx.fillRect(bx - 18, rockTop - 18, 36, 4);
    ctx.fillStyle = '#7FE3F7';
    ctx.beginPath();
    ctx.ellipse(bx, rockTop - 50, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
}

/** Синее ведро с водой (центр — середина ведра). */
function drawBucket (ctx: CanvasRenderingContext2D): void
{
    ctx.translate(22, 22);
    ctx.strokeStyle = '#1B5E8F';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -10, 17, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#2F8FD8';
    ctx.beginPath();
    ctx.moveTo(-17, -10);
    ctx.lineTo(17, -10);
    ctx.lineTo(12, 18);
    ctx.lineTo(-12, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7FC8FF';
    ctx.fillRect(-17, -10, 34, 5);
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.fillRect(-12, -2, 4, 17);
    ctx.fillStyle = '#7FE3F7';
    ctx.beginPath();
    ctx.ellipse(0, -10, 14, 3, 0, 0, Math.PI * 2);
    ctx.fill();
}
