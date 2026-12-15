import Phaser from 'phaser';
import type { JellyKind } from '../../config/gameConfig';
import { DEPTH, SAFE_AREA, STYLE_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import { TEX } from '../assets/textureKeys';
import { audio, haptics } from '../services';
import { visibleRect } from './safeArea';
import { CREAM_CSS, FONT_HEAVY, makeJellyPill, makeToyText } from './ui';

/** Заставка цели (координаты безопасной области; y — от центра видимой области). */
const INTRO = {
    pillY: -330,
    leadY: -244,
    wordY: -140,
    tileY: 60,
    tileSize: 210,
    threatY: 262,
    tapY: 350,
    /** Сколько заставка висит, если её не коснулись, мс. */
    holdMs: 2600,
    /** Раньше этого касание не закрывает (чтобы случайно не пролистнуть), мс. */
    tapAfterMs: 500,
    /** Уезд вверх и полёт фишки в плашку цели, мс. */
    leaveMs: 460,
    flyMs: 700
} as const;

export interface GoalIntroOptions
{
    readonly levelId: number;
    /** Подпись угрозы мира («Вода прибывает!»). */
    readonly threat: string;
    /** Текстура целевой фишки. */
    readonly tileKey: string;
    /** Фон заставки (тёмный цвет мира) и свечение фишки. */
    readonly bgColor: number;
    readonly glowColor: number;
    readonly pillKind: JellyKind;
    /** Куда прилетает фишка: центр и размер фишки в плашке цели. */
    readonly target: () => { x: number; y: number; size: number };
    /** Фишка долетела — уровень начинается (фишка подпрыгивает). */
    readonly onDone: () => void;
}

/**
 * Заставка начала уровня на весь экран: «Уровень N · Чтобы спасти Лапкинса, собирай [большая фишка] ·
 * Вода прибывает!». Висит ~2,5 с (касание — сразу дальше), потом занавес уезжает вверх, надписи
 * улетают за ним, а фишка по дуге летит в плашку цели и встаёт на своё место. Пока заставка
 * на экране, уровень ждёт (onDone вызывается по прилёту фишки).
 */
export class GoalIntroView
{
    private readonly scene: Phaser.Scene;
    private readonly opts: GoalIntroOptions;
    private readonly curtain: Phaser.GameObjects.Container;
    private readonly content: Phaser.GameObjects.Container;
    private readonly rays: Phaser.GameObjects.Graphics;
    private readonly glow: Phaser.GameObjects.Image;
    private readonly tile: Phaser.GameObjects.Image;
    private readonly tileScale: number;
    private readonly sparkles: Phaser.GameObjects.Particles.ParticleEmitter;
    private readonly cy: number;
    private readonly height: number;
    private closing = false;

    constructor (scene: Phaser.Scene, opts: GoalIntroOptions)
    {
        this.scene = scene;
        this.opts = opts;
        const depth = DEPTH.hud + 3;
        const vis = visibleRect(scene);
        const cx = SAFE_AREA.width / 2;
        const cy = Math.round((vis.top + vis.bottom) / 2);
        this.cy = cy;
        this.height = vis.bottom - vis.top;
        // На низких экранах (9:16) всё чуть мельче, чтобы поместилось.
        const fit = Math.min(1.15, (this.height - 80) / 820);

        // Занавес цвета мира с волнистым низом (уезжает вверх целиком).
        const bg = scene.add.graphics();
        const left = vis.left - 10;
        const right = vis.right + 10;
        const bottom = vis.bottom + 40;
        bg.fillStyle(opts.bgColor, 0.96);
        bg.fillRect(left, vis.top - 10, right - left, bottom - vis.top);
        bg.fillStyle(opts.bgColor, 0.96);

        for (let x = left; x < right; x += 60)
        {
            bg.fillCircle(x + 30, bottom, 30);
        }

        this.rays = scene.add.graphics({ x: cx, y: cy + INTRO.tileY * fit });

        for (let i = 0; i < 12; i++)
        {
            const a = (i / 12) * Math.PI * 2;
            const b = a + Math.PI / 12;
            const r = 900;
            this.rays.fillStyle(0xffffff, 0.06);
            this.rays.fillTriangle(0, 0, Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r);
        }

        this.curtain = scene.add.container(0, 0, [ bg, this.rays ]).setDepth(depth).setAlpha(0);

        // Надписи и фишка — в одном контейнере с центром посередине экрана.
        const pill = makeJellyPill(scene, 0, INTRO.pillY, STRINGS.level(opts.levelId), { kind: opts.pillKind, faceHeight: 60, fontSize: 32, minWidth: 240 });
        const lead = scene.add.text(0, INTRO.leadY, STRINGS.goalLead, {
            fontFamily: FONT_HEAVY, fontSize: '44px', fontStyle: '900', color: CREAM_CSS
        }).setOrigin(0.5);
        const word = makeToyText(scene, 0, INTRO.wordY, STRINGS.goalCollect, { size: 96 });
        this.glow = scene.add.image(0, INTRO.tileY, TEX.glowDot)
            .setDisplaySize(INTRO.tileSize * 2.2, INTRO.tileSize * 2.2)
            .setTint(opts.glowColor)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0.6);
        this.tile = scene.add.image(0, INTRO.tileY, opts.tileKey);
        this.tileScale = INTRO.tileSize / this.tile.width;
        this.tile.setScale(0);
        const threat = makeJellyPill(scene, 0, INTRO.threatY, opts.threat, { kind: 'cream', faceHeight: 64, fontSize: 34 });
        const tap = scene.add.text(0, INTRO.tapY, STRINGS.goalTap, {
            fontFamily: FONT_HEAVY, fontSize: '26px', fontStyle: '900', color: CREAM_CSS
        }).setOrigin(0.5).setAlpha(0);

        this.content = scene.add.container(cx, cy, [ pill, lead, word, this.glow, this.tile, threat, tap ])
            .setDepth(depth + 0.1)
            .setScale(fit);

        this.sparkles = scene.add.particles(0, 0, TEX.particleStar, {
            x: { min: cx - 150 * fit, max: cx + 150 * fit },
            y: { min: cy + (INTRO.tileY - 150) * fit, max: cy + (INTRO.tileY + 150) * fit },
            lifespan: 800,
            frequency: 90,
            scale: { start: 0, end: 0.7, ease: 'Sine.easeOut' },
            alpha: { start: 1, end: 0 },
            tint: [ 0xffffff, 0xffe27a ],
            emitting: false
        }).setDepth(depth + 0.2);

        // Появление: занавес, надписи выпрыгивают по очереди, потом фишка.
        scene.tweens.add({ targets: this.curtain, alpha: 1, duration: 200 });
        [ pill, lead, word, threat ].forEach((obj, i) =>
        {
            const y = obj.y;
            obj.setAlpha(0).setY(y + 40);
            scene.tweens.add({ targets: obj, alpha: 1, y, delay: 80 + i * 90, duration: 320, ease: 'Back.easeOut' });
        });
        scene.tweens.add({
            targets: this.tile,
            scale: this.tileScale,
            delay: 380,
            duration: 420,
            ease: 'Back.easeOut',
            onStart: () =>
            {
                this.sparkles.start();
                audio.sfx.countTick(0.8);
                haptics.tick();
            },
            onComplete: () =>
            {
                scene.tweens.add({ targets: this.tile, angle: { from: -7, to: 7 }, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            }
        });
        scene.tweens.add({ targets: this.glow, alpha: 0.9, scale: this.glow.scale * 1.12, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        scene.tweens.add({ targets: this.rays, angle: 360, duration: 24000, repeat: -1 });
        scene.tweens.add({ targets: tap, alpha: 0.75, delay: 900, duration: 400 });

        scene.time.delayedCall(INTRO.holdMs, () => this.close());
        scene.time.delayedCall(INTRO.tapAfterMs, () => scene.input.once(Phaser.Input.Events.POINTER_DOWN, () => this.close()));
    }

    /** Занавес уезжает вверх, надписи — за ним, фишка по дуге летит в плашку цели. */
    private close (): void
    {
        if (this.closing || !this.content.active)
        {
            return;
        }

        this.closing = true;
        const scene = this.scene;
        this.sparkles.stop();
        scene.tweens.killTweensOf(this.tile);

        // Фишку — из контейнера в сцену, на то же место.
        const k = this.content.scale;
        const sx = this.content.x + this.tile.x * k;
        const sy = this.content.y + this.tile.y * k;
        const startScale = this.tile.scale * k;
        this.content.remove(this.tile);
        this.tile.setPosition(sx, sy).setScale(startScale).setAngle(0).setDepth(this.content.depth + 0.5);
        scene.add.existing(this.tile);

        const up = -(this.height + 120);
        scene.tweens.add({ targets: this.curtain, y: up, duration: INTRO.leaveMs, ease: 'Cubic.easeIn', onComplete: () => this.curtain.destroy() });
        scene.tweens.add({
            targets: this.content,
            y: this.cy + up,
            alpha: 0,
            duration: INTRO.leaveMs,
            ease: 'Cubic.easeIn',
            onComplete: () => this.content.destroy()
        });
        audio.sfx.swap();

        // Полёт по дуге (квадратичная кривая) с уменьшением до размера фишки в плашке.
        const to = this.opts.target();
        const endScale = to.size / this.tile.width;
        const cx = sx + (to.x - sx) * 0.3;
        const cy = to.y + (sy - to.y) * 0.2;
        const trail = scene.add.particles(0, 0, TEX.particleStar, {
            follow: this.tile,
            lifespan: 420,
            frequency: 25,
            scale: { start: 0.55, end: 0 },
            alpha: { start: 0.9, end: 0 },
            tint: [ 0xffffff, 0xffe27a ]
        }).setDepth(this.tile.depth - 0.1);

        scene.tweens.addCounter({
            from: 0,
            to: 1,
            duration: INTRO.flyMs,
            ease: 'Cubic.easeInOut',
            onUpdate: (tw) =>
            {
                const t = tw.getValue() ?? 1;
                const u = 1 - t;
                this.tile.setPosition(u * u * sx + 2 * u * t * cx + t * t * to.x, u * u * sy + 2 * u * t * cy + t * t * to.y);
                this.tile.setScale(Phaser.Math.Linear(startScale, endScale, t));
                this.tile.setAngle(t * 360);
            },
            onComplete: () =>
            {
                trail.stop();
                scene.time.delayedCall(450, () => trail.destroy());
                this.tile.destroy();
                this.sparkles.destroy();
                const ring = scene.add.image(to.x, to.y, TEX.fxRing).setTint(STYLE_COLORS.mint).setDepth(DEPTH.hud + 2).setScale(0.6);
                scene.tweens.add({ targets: ring, scale: 1.8, alpha: 0, duration: 380, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
                audio.sfx.click();
                haptics.tick();
                this.opts.onDone();
            }
        });
    }
}
