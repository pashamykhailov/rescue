import Phaser from 'phaser';
import { HERO_ART, RESCUE, STYLE_COLORS } from '../../../config/gameConfig';
import { STRINGS } from '../../../config/strings';
import type { WorldId } from '../../../core/chapters';
import { SURPRISE_RULES } from '../../../core/surprises';
import type { BearStamp } from '../../assets/bonusArt';
import { drawAlien, drawDog, drawHeli, drawIgloo, drawSub, drawVacuum, drawWhirl } from '../../assets/bonusArt';
import type { Ctx } from '../../assets/heroKit';
import { heroTextureKey, TEX, tileTextureKey } from '../../assets/textureKeys';
import type { HeroView } from '../HeroView';
import { BURST_MINT } from '../ComicBurst';
import { addHiResCanvas, renderZoom } from '../renderScale';
import type { ThreatArea } from '../threats/ThreatRenderer';
import { clamp01, lerp, Poly } from '../threats/scene/SceneThreatRenderer';
import { FONT_HEAVY } from '../ui';

/** Пока вспышка с портретом летит в сцену, помощник ещё не вышел (age < 0). */
const FLY = SURPRISE_RULES.helperFlySec;
const IN = SURPRISE_RULES.helperIntroSec;
const OUT = 0.8;
/** Сколько мишка держит радужный бриллиант, с. */
const GEM_SEC = 2.8;
/** Холст помощника в «единицах мишки»: размер и точка опоры (0, 0) рисунка. */
const BOX = { w: 320, h: 344, ox: 168, oy: 312 } as const;
/** Холст перерисовывается не каждый кадр: 30 раз в секунду хватает, телефону легче. */
const REDRAW_SEC = 1 / 30;
const MAX_RES = 1.5;
const PORTRAIT_SCALE = 1.8;
const GEM_TILES = 14;
const LIVE_TEXTURE = 'bonus-live';
/** Портрет помощника для вспышки: текстура и рамка рисунка каждого (слева, сверху, справа, снизу от точки опоры). */
const PORTRAIT = 'bonus-portrait';
const PORTRAIT_BOX: Readonly<Record<WorldId, readonly [number, number, number, number]>> = {
    water: [ -134, -200, 116, 4 ],
    lava: [ -74, -136, 98, 6 ],
    sand: [ -156, -121, 74, 19 ],
    snow: [ -109, -190, 108, 12 ],
    vines: [ -158, -114, 116, 18 ],
    air: [ -90, -154, 101, 9 ]
};
/** Где помощник выходит — относительно мишки (туда летит вспышка). */
const LAND_DX: Readonly<Record<WorldId, number>> = { water: -15, lava: -130, sand: -130, snow: -60, vines: -20, air: -135 };

const easeOut = (u: number): number => 1 - Math.pow(1 - clamp01(u), 3);
const back = (u: number): number =>
{
    const v = clamp01(u) - 1;

    return 1 + 2.7 * v * v * v + 1.7 * v * v;
};

export interface BonusPlace
{
    readonly area: ThreatArea;
    readonly world: WorldId;
    /** Верх свободной части комнаты (ниже HUD). */
    readonly top: number;
    /** Помощник прилетел / улетел: сцена мира прячет то, что держал мишка (круг, насос), и замедляется. */
    readonly onHelper: (on: boolean) => void;
    /** Сколько секунд помощник держит угрозу (растёт с талантом «Помогает дольше»). */
    readonly holdSec: number;
}

/**
 * Сценки бонусов поверх сцены выживания. Помощник мира (свой в каждом) прилетает, держит угрозу несколько секунд
 * и улетает; радужная фишка — мишка поднимает бриллиант, фишки летят в него.
 * Сложный рисунок помощника живёт на одном небольшом холсте, остальное (струйки, верёвка, пар) — Graphics.
 */
export class BonusScene
{
    /** Время бонуса стоит (игрок выбирает цвет для молнии), но рисунок живёт. */
    hold = false;
    /** Угроза 0..1 — чтобы помощник стоял на поверхности песка или над лавой. */
    threat = 0;
    private readonly hero: HeroView;
    private readonly place: BonusPlace;
    private readonly L: number;
    private readonly R: number;
    private readonly T: number;
    private readonly B: number;
    private readonly W: number;
    private readonly canvas: HTMLCanvasElement;
    private readonly ctx: Ctx | null;
    private readonly res: number;
    private readonly texture: Phaser.Textures.CanvasTexture | null;
    private readonly img: Phaser.GameObjects.Image;
    private readonly haze: Phaser.GameObjects.Image;
    /** Слой за мишкой (верёвка) и слой перед сценой. */
    private readonly under: Phaser.GameObjects.Graphics;
    private readonly over: Phaser.GameObjects.Graphics;
    private readonly clockText: Phaser.GameObjects.Text;
    private readonly clockUnit: Phaser.GameObjects.Text;
    private readonly word: Phaser.GameObjects.Text;
    private readonly gem: Phaser.GameObjects.Image;
    private readonly rays: Phaser.GameObjects.Image;
    private readonly gemTiles: Phaser.GameObjects.Image[] = [];
    private readonly poly = new Poly();
    private readonly bear: BearStamp;
    private mode: 'helper' | 'gem' | null = null;
    private age = 0;
    private time = 0;
    private sinceDraw = 0;
    private onArrive: (() => void) | null = null;

    constructor (scene: Phaser.Scene, hero: HeroView, place: BonusPlace)
    {
        this.hero = hero;
        this.place = place;
        const { area } = place;
        const ceiling = area.ceilingY ?? place.top;
        this.L = area.left;
        this.R = area.right;
        this.T = place.top;
        this.B = area.bottomY;
        this.W = this.R - this.L;
        this.res = Math.min(MAX_RES, Math.max(1, renderZoom()));
        this.canvas = document.createElement('canvas');
        this.canvas.width = Math.round(BOX.w * this.res);
        this.canvas.height = Math.round(BOX.h * this.res);
        this.ctx = this.canvas.getContext('2d');

        // Холст прошлого уровня больше не нужен.
        if (scene.textures.exists(LIVE_TEXTURE))
        {
            scene.textures.remove(LIVE_TEXTURE);
        }

        this.texture = scene.textures.addCanvas(LIVE_TEXTURE, this.canvas);
        const front = area.depthFront + 0.2;
        const text = (size: number): Phaser.GameObjects.Text => scene.add.text(0, 0, '', { fontFamily: FONT_HEAVY, fontSize: `${size}px`, fontStyle: '900', color: STYLE_COLORS.inkCss })
            .setOrigin(0.5).setDepth(front + 0.3).setVisible(false);
        this.img = scene.add.image(0, 0, LIVE_TEXTURE).setOrigin(BOX.ox / BOX.w, BOX.oy / BOX.h).setVisible(false);
        this.haze = scene.add.image((this.L + this.R) / 2, (ceiling + this.B) / 2, TEX.bonusHaze)
            .setDisplaySize(this.W, this.B - ceiling).setDepth(front - 0.05).setVisible(false);
        this.under = scene.add.graphics().setDepth(hero.depth - 0.05);
        this.over = scene.add.graphics().setDepth(front + 0.1);
        this.clockText = text(52).setColor('#ffffff').setStroke(STYLE_COLORS.inkCss, 12);
        this.clockUnit = text(22).setText(STRINGS.surprise.sec);
        this.word = text(26);
        this.rays = scene.add.image(0, 0, TEX.gemRays).setDepth(hero.depth - 0.04).setVisible(false);
        this.gem = scene.add.image(0, 0, TEX.gem).setDepth(front + 0.12).setVisible(false);

        for (let i = 0; i < GEM_TILES; i++)
        {
            this.gemTiles.push(scene.add.image(0, 0, tileTextureKey(0, 'none')).setDepth(front + 0.11).setVisible(false));
        }

        // Мишка на холсте — готовая картинка образа уровня, а не повторный рисунок.
        const { unit, width, height, footX, footY } = HERO_ART;
        this.bear = (c, x, y, s) =>
        {
            const art = scene.textures.get(heroTextureKey(hero.outfit, 'calm')).getSourceImage() as HTMLCanvasElement;
            c.drawImage(art, x - (footX / unit) * s, y - (footY / unit) * s, (width / unit) * s, (height / unit) * s);
        };
        this.paintPortrait(scene);
    }

    /** Текстура с портретом помощника этого мира. */
    get portraitKey (): string
    {
        return PORTRAIT;
    }

    /** Куда должен прилететь взгляд: место, где выйдет помощник. */
    get landing (): { x: number; y: number }
    {
        return { x: this.hero.feetX + LAND_DX[this.place.world], y: this.hero.artY(-90) };
    }

    private paintPortrait (scene: Phaser.Scene): void
    {
        const { world } = this.place;
        const [ x0, y0, x1, y1 ] = PORTRAIT_BOX[world];

        // Портрет прошлого уровня — другой мир или другой образ мишки.
        if (scene.textures.exists(PORTRAIT))
        {
            scene.textures.remove(PORTRAIT);
        }

        addHiResCanvas(scene, PORTRAIT, (x1 - x0) * PORTRAIT_SCALE, (y1 - y0) * PORTRAIT_SCALE, (c) =>
        {
            c.scale(PORTRAIT_SCALE, PORTRAIT_SCALE);
            c.translate(-x0, -y0);
            const t = 0.5;

            switch (world)
            {
                case 'water': drawSub(c, t, this.bear); break;
                case 'snow': drawIgloo(c, t, this.bear); break;
                case 'sand': drawVacuum(c, t); break;
                case 'lava': drawDog(c, t); break;
                case 'vines': drawHeli(c, t); break;
                case 'air': drawAlien(c, t); break;
            }
        });
    }

    get active (): boolean
    {
        return this.mode !== null;
    }

    /** Помощник выйдет, когда долетит вспышка (FLY с); onArrive — в этот миг (звук, вибрация). */
    startHelper (onArrive: () => void): void
    {
        this.stop();
        this.mode = 'helper';
        this.age = -FLY;
        this.sinceDraw = REDRAW_SEC;
        this.onArrive = onArrive;
    }

    /** colors — сколько цветов фишек на поле: они и полетят в бриллиант. */
    startGem (colors: number): void
    {
        // Помощник важнее: он держит угрозу, прерывать его нельзя.
        if (this.mode === 'helper')
        {
            return;
        }

        this.stop();
        this.mode = 'gem';
        this.age = 0;
        this.gemTiles.forEach((t, i) => t.setTexture(tileTextureKey(i % colors, 'none')));
    }

    /** Убрать всё сразу (победа, проигрыш, новый бонус). */
    stop (): void
    {
        if (!this.mode)
        {
            return;
        }

        if (this.mode === 'helper' && !this.onArrive)
        {
            this.place.onHelper(false);
        }

        this.onArrive = null;
        this.mode = null;
        this.hero.setVisible(true);
        this.hero.force(null);
        this.under.clear();
        this.over.clear();
        [ this.img, this.haze, this.clockText, this.clockUnit, this.word, this.gem, this.rays, ...this.gemTiles ].forEach((o) => o.setVisible(false));
    }

    /** Каждый кадр после сцены мира (она уже поставила мишку). */
    update (delta: number): void
    {
        if (!this.mode)
        {
            return;
        }

        const dt = Math.min(delta, 50) / 1000;
        this.time += dt;
        this.sinceDraw += dt;
        this.age += this.hold ? 0 : delta / 1000;

        if (this.age >= (this.mode === 'helper' ? IN + this.place.holdSec + OUT : GEM_SEC))
        {
            this.stop();

            return;
        }

        if (this.age < 0)
        {
            return;
        }

        if (this.mode === 'helper' && this.onArrive)
        {
            const arrived = this.onArrive;
            this.onArrive = null;
            this.place.onHelper(true);
            arrived();
        }

        this.under.clear();
        this.over.clear();
        this.word.setVisible(false);

        if (this.mode === 'gem')
        {
            this.drawGemScene();

            return;
        }

        const a = this.age;
        this.haze.setVisible(true).setAlpha(clamp01((a - 0.5) / 0.4) * clamp01((IN + this.place.holdSec + 0.2 - a) / 0.3) * 0.7);

        switch (this.place.world)
        {
            case 'water':
            case 'snow':
                this.drawDressUp();
                break;
            case 'sand':
                this.drawVacuumScene();
                break;
            case 'lava':
                this.drawDogScene();
                break;
            case 'vines':
                this.drawHeliScene();
                break;
            case 'air':
                this.drawAlienScene();
                break;
        }

        this.drawClock();
    }

    // ---------- помощники ----------

    /** Пикселей в одной единице мишки (с учётом позы). */
    private get unit (): number
    {
        return HERO_ART.unit * this.hero.baseScale * this.hero.currentPose.scale;
    }

    /** Перерисовать холст помощника (не чаще 30 раз в секунду) и поставить его на место. */
    private paint (x: number, y: number, rot: number, scale: number, depth: number, draw: (c: Ctx, t: number) => void): void
    {
        const c = this.ctx;

        if (c && this.sinceDraw >= REDRAW_SEC)
        {
            this.sinceDraw = 0;
            c.save();
            c.clearRect(0, 0, this.canvas.width, this.canvas.height);
            c.scale(this.res, this.res);
            c.translate(BOX.ox, BOX.oy);
            draw(c, this.time);
            c.restore();
            this.texture?.refresh();
        }

        this.img.setPosition(x, y).setRotation(rot).setScale(scale / this.res).setDepth(depth).setVisible(true);
    }

    /** Вода и мороз: смерч закручивает мишку, и он выходит подлодкой или в иглу; в конце — обратно. */
    private drawDressUp (): void
    {
        const a = this.age;
        const p = this.hero.currentPose;
        const sub = this.place.world === 'water';
        const x = this.hero.feetX + p.x;
        this.hero.setVisible(false);
        this.paint(x, this.hero.feetY + p.y, p.rot * 0.5, this.unit, this.hero.depth, (c, t) =>
        {
            c.save();

            if (a < IN * 0.5 || a > IN + this.place.holdSec + OUT * 0.5)
            {
                c.scale(Math.cos(t * 24), 1);
                this.bear(c, 0, 0, 1);
            }
            else
            {
                const pop = a < IN + 0.4 ? back((a - IN * 0.5) / 0.7) : 1;
                c.scale(pop * (2 - Math.min(1.08, pop)), pop);

                if (sub)
                {
                    c.translate(0, -14 + Math.sin(t * 3) * 5);
                    c.rotate(Math.sin(t * 2.2) * 0.05);
                    drawSub(c, t, this.bear);
                }
                else
                {
                    c.translate(0, -50);
                    c.scale(1.1, 1.1);
                    drawIgloo(c, t, this.bear);
                }
            }

            c.restore();

            if (a < IN || a > IN + this.place.holdSec)
            {
                const u = a < IN ? a / IN : (a - IN - this.place.holdSec) / OUT;
                c.save();
                c.translate(0, -34);
                drawWhirl(c, t, Math.pow(Math.sin(clamp01(u) * Math.PI), 0.45));
                c.restore();
            }
        });

        if (a > IN && a < IN + 1.8)
        {
            this.say(STRINGS.surprise.helper[this.place.world], x - this.unit * 170, this.hero.artY(sub ? -150 : -120));
        }
    }

    /** Высота засыпки: пол — грудь на 60 % — подбородок на 100 %. */
    private fillY (bottom: number): number
    {
        const p = RESCUE.panicThreshold;

        return this.threat <= p
            ? lerp(bottom, this.hero.chestY, this.threat / p)
            : lerp(this.hero.chestY, this.hero.chinY, (this.threat - p) / (1 - p));
    }

    /** Пустыня: слева выезжает пылесос-слоник и втягивает песок. */
    private drawVacuumScene (): void
    {
        const a = this.age;
        const k = a < IN ? easeOut(a / IN) : a > IN + this.place.holdSec ? 1 - Math.pow((a - IN - this.place.holdSec) / OUT, 2) : 1;
        const s = this.unit * 0.95;
        const x = lerp(this.L - 170, this.L + this.W * 0.31, k);
        const y = Math.min(this.B - 6, this.fillY(this.B) + 26);
        const on = a > IN * 0.8 && a < IN + this.place.holdSec ? 1 : 0;
        const nx = -112 + Math.sin(this.time * 2.6) * 26 * on;

        this.paint(x, y, Math.sin(this.time * 5) * 0.015, s, this.place.area.depthFront + 0.25, (c, t) => drawVacuum(c, t, nx, 2, on));

        if (on)
        {
            for (let i = 0; i < 22; i++)
            {
                const u = (this.time * 1.9 + i * 0.137) % 1;
                const ang = Math.PI + (i * 2.4) % Math.PI;
                const d = (1 - u) * 92;
                this.over.fillStyle(i % 3 ? 0xffd98a : 0xc98a3a, 1);
                this.over.fillCircle(x + nx * s + Math.cos(ang) * d * 1.3, y - 12 + Math.sin(ang) * d * 0.7, 6 - u * 3);
            }
        }

        if (a > IN && a < IN + 1.8)
        {
            this.say(STRINGS.surprise.helper.sand, x, y - 150 * s);
        }
    }

    /** Лава: на камень слева запрыгивает пёсик и тушит лаву по-своему. */
    private drawDogScene (): void
    {
        const a = this.age;
        const t = this.threat;
        const p = RESCUE.panicThreshold;
        const lava = t <= p ? this.B - lerp(10, 30, t / p) : lerp(this.B - 30, this.hero.chinY, (t - p) / (1 - p));
        const s = this.unit * 0.95;
        const px = this.L + this.W * 0.31;
        const k = a < IN ? a / IN : a < IN + this.place.holdSec ? 1 : 1 - (a - IN - this.place.holdSec) / OUT;
        const sy = lerp(this.B + 30, Math.min(this.B - 74, lava - 22), back(k * 1.6));
        const g = this.over;

        // Камень-площадка.
        if (sy < this.B - 24)
        {
            g.fillStyle(0x2e0d1f, 1);
            g.fillRoundedRect(px - 92, sy + 10, 184, this.B + 4 - sy - 10, 12);
            g.fillStyle(0x7a4a62, 1);
            g.fillRoundedRect(px - 92, sy, 184, 28, 14);
            g.fillStyle(0xffffff, 0.25);
            g.fillRoundedRect(px - 66, sy + 7, 60, 6, 3);
        }

        const lift = clamp01((a - IN) / 0.25) * clamp01((IN + this.place.holdSec - a) / 0.25);
        const u = a < IN ? clamp01((a - 0.2) / (IN - 0.2)) : 1;
        const v = a > IN + this.place.holdSec ? (a - IN - this.place.holdSec) / OUT : 0;
        const x = lerp(this.L - 120, px, u) - v * (this.W * 0.31 + 130);
        const y = sy + 4 - (u < 1 ? Math.sin(u * Math.PI) * 150 : 0) - Math.sin(v * Math.PI * 0.8) * 100;

        if (lift > 0.5)
        {
            this.drawStream(px - 46 * s, sy - 48 * s, Math.max(this.L + 34, px - 150), lava + 8);
        }

        this.paint(x, y, u < 1 ? -(1 - u) * 0.4 : -v * 0.4, s, this.place.area.depthFront + 0.35, (c, time) => drawDog(c, time, lift));

        if (a > IN + 0.3 && a < IN + 2)
        {
            this.say(STRINGS.surprise.helper.lava, px + 30, sy - 150 * s);
        }
    }

    /** Струйка пёсика из (x0, y0) в лаву (x1, y1): лава каменеет и парит. */
    private drawStream (x0: number, y0: number, x1: number, y1: number): void
    {
        const g = this.over;
        const topY = y0 - 34 + Math.sin(this.time * 14) * 3;

        for (const [ w, col ] of [ [ 11, 0xe0a81e ], [ 6, 0xffe76a ] ] as const)
        {
            g.lineStyle(w, col, 1);
            this.poly.begin();

            for (let i = 0; i <= 12; i++)
            {
                const q = i / 12;
                const r = 1 - q;
                this.poly.add(r * r * x0 + 2 * q * r * (x1 + 8) + q * q * x1, r * r * y0 + 2 * q * r * topY + q * q * y1);
            }

            this.poly.stroke(g);
        }

        const crust = clamp01((this.age - IN) / 1.2);

        for (let i = 0; i < 7; i++)
        {
            g.fillStyle(i % 2 ? 0x6b5a66 : 0x8a7886, 1);
            g.fillEllipse(Math.max(this.L + 10, x1 - 54 + i * 20), y1 + 6 + (i % 2) * 9, 38 * crust, 24 * crust);
        }

        for (let i = 0; i < 7; i++)
        {
            const q = (this.time * 0.9 + i / 7) % 1;
            g.fillStyle(0xffffff, (1 - q) * 0.75);
            g.fillCircle(x1 - 24 + i * 9 + Math.sin(q * 6 + i) * 12, y1 - 10 - q * 150, 14 + q * 20);
        }
    }

    /** Джунгли: вертолётик цепляет мишку верёвкой и держит над ущельем. */
    private drawHeliScene (): void
    {
        const a = this.age;
        const inn = easeOut(a / IN);
        const out = a > IN + this.place.holdSec ? (a - IN - this.place.holdSec) / OUT : 0;
        const pose = this.hero.currentPose;
        const unit = this.unit;
        const s = unit * 0.9;
        const hx = lerp(this.R + 160, this.L + this.W * 0.5, inn) - out * out * this.W * 0.95 + Math.sin(this.time * 1.7) * 9 * inn;
        const hy = this.T + 118 * s - Math.sin(inn * Math.PI) * 16 - out * 60 + Math.sin(this.time * 3) * 5;
        const grab = clamp01((a - IN * 0.45) / (IN * 0.55)) * (1 - clamp01(out * 2.2));
        const g = grab * grab * (3 - 2 * grab);
        const sway = Math.sin(this.time * 2.1) * 0.07;
        // Ступни мишки на верёвке: под вертолётом, но не ниже края сцены.
        const ry = Math.min(this.B - 24, hy + 250 * unit) + Math.sin(this.time * 3) * 5;
        const fx = lerp(this.hero.feetX + pose.x, hx + Math.sin(sway) * (ry - hy), g);
        const fy = lerp(this.hero.feetY + pose.y, ry, g);
        const rot = lerp(pose.rot, -sway, g);
        this.hero.setPose({ x: fx - this.hero.feetX, y: fy - this.hero.feetY, rot, scale: pose.scale });
        this.hero.force(g > 0.6 ? 'calm' : null);

        if (out < 0.45)
        {
            const ex = grab > 0 ? fx : hx;
            const ey = grab > 0 ? fy - 42 * unit : hy + 60;
            this.under.lineStyle(9, 0x8a5a34, 1);
            this.under.lineBetween(hx, hy, ex, ey);
            this.under.lineStyle(4, 0xe8c48a, 1);
            this.under.lineBetween(hx, hy, ex, ey);
        }

        if (g > 0.6)
        {
            this.drawBelt(fx, fy, rot, unit);
        }

        this.paint(hx, hy, a < IN ? -0.3 * (1 - inn) : out * -0.25, s, this.place.area.depthFront + 0.35, (c, t) => drawHeli(c, t));

        if (a > IN && a < IN + 1.8)
        {
            this.say(STRINGS.surprise.helper.vines, hx + 150 * s, hy + 60);
        }
    }

    /** Спасательный пояс: передняя половина петли вокруг мишки. */
    private drawBelt (x: number, y: number, rot: number, unit: number): void
    {
        const g = this.over;
        const arc = (from: number, to: number, dy: number, w: number, col: number): void =>
        {
            g.lineStyle(w * unit, col, 1);
            this.poly.begin();

            for (let i = 0; i <= 14; i++)
            {
                const a = lerp(from, to, i / 14);
                const px = Math.cos(a) * 52 * unit;
                const py = (-38 + dy + Math.sin(a) * 14) * unit;
                this.poly.add(x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot));
            }

            this.poly.stroke(g);
        };

        arc(0.05, Math.PI - 0.05, 4, 17, 0xc43a3a);
        arc(0.05, Math.PI - 0.05, 0, 15, 0xff6a5c);
        [ 0.5, 1.4, 2.3 ].forEach((a) => arc(a, a + 0.35, 0, 15, 0xfff3da));
    }

    /** Космос: малыш-пришелец щёлкает фонариком, по каюте идёт одна мягкая волна, вещи замирают. */
    private drawAlienScene (): void
    {
        const a = this.age;
        const inn = easeOut(a / IN);
        const out = a > IN + this.place.holdSec ? Math.pow((a - IN - this.place.holdSec) / OUT, 2) : 0;
        const s = this.unit;
        const x = lerp(this.L - 130, this.L + this.W * 0.27, inn) + out * this.W * 1.1 + Math.sin(this.time * 1.6) * 7;
        const y = lerp(this.T, this.B, 0.64) - Math.sin(inn * Math.PI) * 60 - out * 190 + Math.sin(this.time * 2.6) * 8;
        const flash = clamp01((a - IN) / 0.12) * clamp01((IN + 0.8 - a) / 0.65);
        const r = (a - IN) * 820;
        const far = this.W * 1.1;

        if (a > IN && r < far)
        {
            this.ringInRoom(x + 80 * s, y - 108 * s, r, 26, 0.7 * (1 - r / far));
        }

        this.paint(x, y, Math.sin(this.time * 2) * 0.06 + (a < IN ? 0.2 * (1 - inn) : out * -0.3), s, this.place.area.depthFront + 0.35, (c, t) => drawAlien(c, t, flash));

        if (a > IN + 0.5 && a < IN + 2.2)
        {
            this.say(STRINGS.surprise.helper.air, x + 120 * s, y - 175 * s);
        }
    }

    /** Кольцо света только внутри комнаты: на поле и рамку не заходит. */
    private ringInRoom (x: number, y: number, r: number, width: number, alpha: number): void
    {
        const top = this.place.area.ceilingY ?? this.T;
        this.over.lineStyle(width, 0xfff6c8, alpha);
        this.poly.begin();

        for (let i = 0; i <= 72; i++)
        {
            const ang = (i / 72) * Math.PI * 2;
            const px = x + Math.cos(ang) * r;
            const py = y + Math.sin(ang) * r;

            if (px > this.L + 8 && px < this.R - 8 && py > top + 8 && py < this.B - 14)
            {
                this.poly.add(px, py);
            }
            else
            {
                this.poly.stroke(this.over);
                this.poly.begin();
            }
        }

        this.poly.stroke(this.over);
    }

    // ---------- радужный бриллиант ----------

    private drawGemScene (): void
    {
        const a = this.age;
        const unit = this.unit;
        const up = Math.max(0, back((a - 0.25) / 0.45) * (1 - clamp01((a - GEM_SEC + 0.3) / 0.3)));
        const x = this.hero.artX(0);
        const y = lerp(this.hero.artY(-60), Math.max(this.T + 56 * unit, this.hero.artY(-222)), Math.min(1.05, up));
        const size = 128 * unit * Math.max(0.01, up);
        this.hero.force(a > 0.15 && a < GEM_SEC - 0.15 ? 'saved' : null);
        this.rays.setVisible(a > 0.25).setPosition(x, y).setAlpha(clamp01(up)).setRotation(this.time * 0.5).setDisplaySize(400 * unit, 400 * unit);
        this.gem.setVisible(a > 0.25 && up > 0.02).setPosition(x, y).setRotation(Math.sin(this.time * 4) * 0.08).setDisplaySize(size, size);

        this.gemTiles.forEach((t, i) =>
        {
            const u = clamp01((a - 0.45 - i * 0.1) / 0.62);

            if (u <= 0 || u >= 1)
            {
                t.setVisible(false);

                return;
            }

            const e = u * u * (3 - 2 * u);
            const x0 = this.L + 40 + ((i * 157) % Math.max(1, this.W - 80));
            t.setVisible(true)
                .setPosition(lerp(x0, x, e) + Math.sin(u * Math.PI) * (i % 2 ? 90 : -90), lerp(this.B + 40, y, e))
                .setRotation(u * 5 * (i % 2 ? 1 : -1))
                .setDisplaySize(64 * (1 - u * 0.65), 64 * (1 - u * 0.65));
        });
    }

    // ---------- общее ----------

    /** Секундомер паузы: сколько ещё помощник держит угрозу. */
    private drawClock (): void
    {
        const a = this.age;
        const on = a > IN * 0.6 && a < IN + this.place.holdSec + 0.25;
        this.clockText.setVisible(on);
        this.clockUnit.setVisible(on);

        if (!on)
        {
            return;
        }

        const pop = Math.max(0.01, back((a - IN * 0.6) / 0.35) * clamp01((IN + this.place.holdSec + 0.25 - a) / 0.25));
        const left = IN + this.place.holdSec - Math.max(a, IN);
        // Звёздочка того же вида, что вспышка: сколько секунд ещё держит. Каждую секунду подпрыгивает.
        const beat = 1 + 0.1 * Math.max(0, (left % 1) * 4 - 3);
        // В низкой комнате (экран 9:16) мельче: не наезжает на помощника.
        const size = this.B - this.T < 420 ? 0.76 : 1;
        const k = size * pop * (a > IN ? beat : 1);
        const x = this.L + 98 * size;
        const y = this.T + 66 * size;
        const star = (rx: number, ry: number, dy = 0): Phaser.Math.Vector2[] => Array.from({ length: 22 }, (_, i) =>
        {
            const q = (i / 22) * Math.PI * 2 - Math.PI / 2;
            const cut = i % 2 === 0 ? 1 : 0.82;

            return new Phaser.Math.Vector2(x + Math.cos(q) * rx * cut * k, y + Math.sin(q) * ry * cut * k + dy);
        });
        const g = this.over;
        g.fillStyle(STYLE_COLORS.ink, 0.3).fillPoints(star(92, 70, 6), true);
        g.fillStyle(STYLE_COLORS.ink, 1).fillPoints(star(92, 70), true);
        g.fillStyle(BURST_MINT.fill, 1).fillPoints(star(83, 61), true);
        this.clockText.setPosition(x, y - 9 * k).setScale(k).setText(String(Math.max(1, Math.ceil(left))));
        this.clockUnit.setPosition(x, y + 28 * k).setScale(k);
    }

    /** Реплика в белом облачке (держим внутри комнаты, левее колбы). */
    private say (text: string, x0: number, y0: number): void
    {
        this.word.setText(text).setVisible(true);
        const w = this.word.width + 30;
        const h = this.word.height + 12;
        const x = Phaser.Math.Clamp(x0, this.L + w / 2 + 12, this.R - w / 2 - 110);
        const y = Math.max(this.T + 120, y0);
        this.word.setPosition(x, y);
        this.over.fillStyle(0xffffff, 0.95);
        this.over.fillRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
    }
}
