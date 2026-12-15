import Phaser from 'phaser';
import { HERO_ART, REACTIONS } from '../../config/gameConfig';
import type { HeroOutfit } from '../../core/level';
import type { HeroState } from '../assets/heroArt';
import { HERO_BLINK, HERO_LINES } from '../assets/heroArt';
import { ensureHeroTextures } from '../assets/loadTextures';
import { heroTextureKey, TEX } from '../assets/textureKeys';

export type { HeroState } from '../assets/heroArt';

/** Сколько капель пота одновременно (пул картинок). */
const SWEAT_POOL = 3;

/**
 * Поза мишки поверх его места: сдвиг, наклон вокруг ступней (радианы) и масштаб.
 * Ей управляет сцена угрозы: мишка плавает, качается на лиане, парит в невесомости.
 */
export interface HeroPose
{
    readonly x: number;
    readonly y: number;
    readonly rot: number;
    readonly scale: number;
}

/** Капля пота: картинка из пула и её время жизни. */
interface SweatDrop
{
    readonly img: Phaser.GameObjects.Image;
    elapsed: number;
    active: boolean;
    x: number;
    y: number;
}

/**
 * Герой — мишка Лапкинс в образе уровня: три состояния (спокоен / паника / спасён), у каждого своя текстура
 * и анимация. Спрайт стоит ступнями на точке (x, y). Текстуры образа рисуются при первом показе.
 * Мелкие «живые» движения считаются в update (только не на паузе): моргание в спокойствии,
 * подскок при «Фух!», капли пота в панике.
 */
export class HeroView
{
    readonly sprite: Phaser.GameObjects.Image;
    /** Контейнер в точке ступней: в нём спрайт и веки; его двигает поза (setPose). */
    private readonly root: Phaser.GameObjects.Container;
    private pose: HeroPose = { x: 0, y: 0, rot: 0, scale: 1 };
    private readonly scene: Phaser.Scene;
    private readonly baseX: number;
    private readonly baseY: number;
    readonly outfit: HeroOutfit;
    /** Масштаб спрайта: в высокой комнате мишка крупнее. */
    private readonly scale: number;
    private state: HeroState | null = null;
    /** Состояние, которое попросил уровень, и временное поверх него (сценка бонуса). */
    private wanted: HeroState = 'calm';
    private forced: HeroState | null = null;
    private hidden = false;
    private loop: Phaser.Tweens.Tween | null = null;
    /** Закрытые глаза поверх спрайта (тот же origin в координатах текстуры мишки). */
    private readonly blink: Phaser.GameObjects.Image;
    private blinkWait: number = REACTIONS.blinkMaxMs;
    private blinkLeft = 0;
    /** Подскок: прошедшее время (−1 — нет подскока). */
    private hopElapsed = -1;
    private readonly sweat: SweatDrop[] = [];
    private sweatWait = 0;
    private sweatSide = 1;

    constructor (scene: Phaser.Scene, outfit: HeroOutfit, x: number, y: number, depth: number, scale: number = HERO_ART.scale)
    {
        this.scene = scene;
        this.outfit = outfit;
        this.baseX = x;
        this.baseY = y;
        this.scale = scale;
        ensureHeroTextures(scene, outfit);
        // Спрайт и веки — внутри контейнера с началом в ступнях (координаты внутри — относительно ступней).
        this.sprite = scene.add.image(0, 0, heroTextureKey(outfit, 'calm'))
            .setOrigin(HERO_ART.footX / HERO_ART.width, HERO_ART.footY / HERO_ART.height)
            .setScale(scale);

        // Кусок текстуры с закрытыми глазами: его origin — та же точка «ступни» (в единицах мишки — 0, 0).
        this.blink = scene.add.image(0, 0, heroTextureKey(outfit, 'blink'))
            .setOrigin(-HERO_BLINK.x / HERO_BLINK.width, -HERO_BLINK.y / HERO_BLINK.height)
            .setScale(scale)
            .setVisible(false);
        this.root = scene.add.container(x, y, [ this.sprite, this.blink ]).setDepth(depth);

        for (let i = 0; i < SWEAT_POOL; i++)
        {
            this.sweat.push({
                img: scene.add.image(0, 0, TEX.fxSweat).setDepth(depth + 0.02).setVisible(false),
                elapsed: 0,
                active: false,
                x: 0,
                y: 0
            });
        }

        this.setState('calm');
    }

    /** Поза поверх места мишки (сцена угрозы двигает его). Пот и реплика следуют за позой. */
    setPose (pose: HeroPose): void
    {
        this.pose = pose;
        this.root.setPosition(this.baseX + pose.x, this.baseY + pose.y).setRotation(pose.rot).setScale(pose.scale);
    }

    get currentPose (): HeroPose
    {
        return this.pose;
    }

    get depth (): number
    {
        return this.root.depth;
    }

    /** Спрятать мишку целиком: помощник рисует его сам (в подлодке, в иглу). */
    setVisible (visible: boolean): void
    {
        this.root.setVisible(visible);
        this.hidden = !visible;

        if (!visible)
        {
            for (const d of this.sweat)
            {
                d.active = false;
                d.img.setVisible(false);
            }
        }
    }

    /** Временное состояние поверх обычного (радуется бриллианту, спокоен на верёвке); null — вернуть обычное. */
    force (state: HeroState | null): void
    {
        this.forced = state;
        this.apply(state ?? this.wanted);
    }

    /** Слой мишки: сцена угрозы может переложить его (например, за переднюю волну). */
    setDepth (depth: number): void
    {
        this.root.setDepth(depth);

        for (const d of this.sweat)
        {
            d.img.setDepth(depth + 0.02);
        }
    }

    /** Масштаб мишки без позы (в высокой комнате мишка крупнее). */
    get baseScale (): number
    {
        return this.scale;
    }

    /** Ступни без позы (место мишки в комнате). */
    get feetX (): number
    {
        return this.baseX;
    }

    get feetY (): number
    {
        return this.baseY;
    }

    /** Линия груди (верх животика) в координатах мира: порог паники. */
    get chestY (): number
    {
        return this.artY(HERO_LINES.chest);
    }

    /** Линия подбородка (низ мордочки) в координатах мира: уровень угрозы 1. */
    get chinY (): number
    {
        return this.artY(HERO_LINES.chin);
    }

    /**
     * Точка в координатах мира по точке рисунка мишки (единицы heroArt: 0 — ступни, вверх — минус).
     * С учётом сдвига и масштаба позы, без дыхания и наклона.
     */
    artX (x: number): number
    {
        return this.baseX + this.pose.x + x * HERO_ART.unit * this.scale * this.pose.scale;
    }

    artY (y: number): number
    {
        return this.baseY + this.pose.y + y * HERO_ART.unit * this.scale * this.pose.scale;
    }

    get current (): HeroState
    {
        return this.state ?? 'calm';
    }

    setState (state: HeroState): void
    {
        this.wanted = state;
        this.apply(this.forced ?? state);
    }

    private apply (state: HeroState): void
    {
        if (state === this.state)
        {
            return;
        }

        this.state = state;
        this.sprite.setTexture(heroTextureKey(this.outfit, state));

        this.loop?.stop();
        this.hopElapsed = -1;
        this.blinkLeft = 0;
        this.blink.setVisible(false);
        this.sprite.setPosition(0, 0).setAngle(0).setScale(this.scale);

        const s = this.scale;

        switch (state)
        {
            case 'calm':
                // Спокойное «дыхание».
                this.loop = this.scene.tweens.add({
                    targets: this.sprite,
                    scaleY: s * 1.03,
                    scaleX: s * 0.99,
                    duration: 900,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut'
                });
                break;

            case 'panic':
                // Мелкая дрожь и покачивание.
                this.loop = this.scene.tweens.add({
                    targets: this.sprite,
                    angle: { from: -4, to: 4 },
                    x: { from: -3, to: 3 },
                    duration: 110,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut'
                });
                break;

            case 'saved':
                // Радостные прыжки.
                this.loop = this.scene.tweens.add({
                    targets: this.sprite,
                    y: -26,
                    duration: 260,
                    yoyo: true,
                    repeat: -1,
                    repeatDelay: 120,
                    ease: 'Quad.easeOut'
                });
                break;
        }
    }

    /** «Фух!»: два затухающих подскока (только в спокойном состоянии — у спасённого свои прыжки). */
    hop (): void
    {
        if (this.state === 'calm')
        {
            this.hopElapsed = 0;
        }
    }

    /** Цвет капель, слетающих в панике (экран провала в лаве: вместо пота — хлопья сажи). */
    setSweatTint (tint: number): void
    {
        for (const d of this.sweat)
        {
            d.img.setTint(tint);
        }
    }

    /** Каждый кадр, пока игра не на паузе. */
    update (delta: number): void
    {
        this.updateHop(delta);
        this.updateBlink(delta);
        this.updateSweat(delta);
    }

    private updateHop (delta: number): void
    {
        if (this.hopElapsed < 0)
        {
            return;
        }

        this.hopElapsed += delta;
        const k = this.hopElapsed / REACTIONS.hopMs;

        if (k >= 1)
        {
            this.hopElapsed = -1;
            this.sprite.setY(0);

            return;
        }

        this.sprite.setY(-Math.abs(Math.sin(k * Math.PI * 2)) * REACTIONS.hopHeight * (1 - k));
    }

    private updateBlink (delta: number): void
    {
        if (this.state !== 'calm')
        {
            return;
        }

        if (this.blinkLeft > 0)
        {
            this.blinkLeft -= delta;
            // Веки следуют за «дыханием» и подскоком.
            this.blink.setPosition(this.sprite.x, this.sprite.y).setScale(this.sprite.scaleX, this.sprite.scaleY);

            if (this.blinkLeft <= 0)
            {
                this.blink.setVisible(false);
            }

            return;
        }

        this.blinkWait -= delta;

        if (this.blinkWait <= 0)
        {
            this.blinkWait = Phaser.Math.Between(REACTIONS.blinkMinMs, REACTIONS.blinkMaxMs);
            this.blinkLeft = REACTIONS.blinkMs;
            this.blink.setPosition(this.sprite.x, this.sprite.y).setScale(this.sprite.scaleX, this.sprite.scaleY).setVisible(true);
        }
    }

    /** Паника: капли пота по очереди слетают с висков и скатываются вниз. */
    private updateSweat (delta: number): void
    {
        for (const d of this.sweat)
        {
            if (!d.active)
            {
                continue;
            }

            d.elapsed += delta;
            const k = d.elapsed / REACTIONS.sweatMs;

            if (k >= 1)
            {
                d.active = false;
                d.img.setVisible(false);
                continue;
            }

            d.img.setPosition(d.x + this.sweatDrift(d) * k, d.y + k * k * 70 * this.scale * this.pose.scale)
                .setAlpha(k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
        }

        if (this.state !== 'panic' || this.hidden)
        {
            return;
        }

        this.sweatWait -= delta;

        if (this.sweatWait > 0)
        {
            return;
        }

        this.sweatWait = REACTIONS.sweatEveryMs;
        const drop = this.sweat.find((d) => !d.active);

        if (!drop)
        {
            return;
        }

        this.sweatSide = -this.sweatSide;
        drop.active = true;
        drop.elapsed = 0;
        // С висков, поочерёдно слева и справа.
        drop.x = this.artX(this.sweatSide * (HERO_LINES.headRx - 4));
        drop.y = this.artY(HERO_LINES.headY - 22);
        drop.img.setScale(this.scale * this.pose.scale * 1.6).setFlipX(this.sweatSide < 0).setPosition(drop.x, drop.y).setAlpha(1).setVisible(true);
    }

    private sweatDrift (d: SweatDrop): number
    {
        return (d.img.flipX ? -1 : 1) * 14 * this.scale * this.pose.scale;
    }
}
