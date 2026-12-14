import Phaser from 'phaser';
import { KING_ART, REACTIONS } from '../../config/gameConfig';
import { KING_BLINK } from '../assets/placeholders';
import { TEX } from '../assets/textureKeys';

export type KingState = 'calm' | 'panic' | 'saved';

const TEXTURE_BY_STATE: Record<KingState, string> = {
    calm: TEX.kingCalm,
    panic: TEX.kingPanic,
    saved: TEX.kingSaved
};

/** Сколько капель пота одновременно (пул картинок). */
const SWEAT_POOL = 3;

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
 * Король: три состояния (спокоен / паника / спасён), у каждого своя текстура и анимация.
 * Спрайт стоит «ногами» на точке (x, y).
 * Мелкие «живые» движения считаются в update (только не на паузе): моргание в спокойствии,
 * подскок при «Фух!», капли пота в панике.
 */
export class KingView
{
    readonly sprite: Phaser.GameObjects.Image;
    private readonly scene: Phaser.Scene;
    private readonly baseX: number;
    private readonly baseY: number;
    /** Масштаб спрайта: в высокой комнате король крупнее. */
    private readonly scale: number;
    private state: KingState | null = null;
    private loop: Phaser.Tweens.Tween | null = null;
    /** Закрытые глаза поверх спрайта (тот же origin в координатах текстуры короля). */
    private readonly blink: Phaser.GameObjects.Image;
    private blinkWait: number = REACTIONS.blinkMaxMs;
    private blinkLeft = 0;
    /** Подскок: прошедшее время (−1 — нет подскока). */
    private hopElapsed = -1;
    private readonly sweat: SweatDrop[] = [];
    private sweatWait = 0;
    private sweatSide = 1;

    constructor (scene: Phaser.Scene, x: number, y: number, depth: number, scale: number = KING_ART.scale)
    {
        this.scene = scene;
        this.baseX = x;
        this.baseY = y;
        this.scale = scale;
        this.sprite = scene.add.image(x, y, TEX.kingCalm)
            .setOrigin(0.5, 1)
            .setScale(scale)
            .setDepth(depth);

        // Кусок текстуры с закрытыми глазами: его origin — та же точка «ноги» в координатах текстуры короля.
        this.blink = scene.add.image(x, y, TEX.kingBlink)
            .setOrigin((KING_ART.width / 2 - KING_BLINK.x) / KING_BLINK.width, (KING_ART.height - KING_BLINK.y) / KING_BLINK.height)
            .setScale(scale)
            .setDepth(depth + 0.01)
            .setVisible(false);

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

    /** Линия подбородка в координатах мира: порог паники. */
    get chinY (): number
    {
        return this.baseY - (KING_ART.height - KING_ART.chinY) * this.scale;
    }

    /** Линия носа в координатах мира: уровень угрозы 1. */
    get noseY (): number
    {
        return this.baseY - (KING_ART.height - KING_ART.noseY) * this.scale;
    }

    /** Точка в координатах мира по точке рисунка короля (200×260, без учёта наклона и дыхания). */
    artX (x: number): number
    {
        return this.baseX + (x * KING_ART.width / 200 - KING_ART.width / 2) * this.scale;
    }

    artY (y: number): number
    {
        return this.baseY - (KING_ART.height - y * KING_ART.height / 260) * this.scale;
    }

    get current (): KingState
    {
        return this.state ?? 'calm';
    }

    setState (state: KingState): void
    {
        if (state === this.state)
        {
            return;
        }

        this.state = state;
        this.sprite.setTexture(TEXTURE_BY_STATE[state]);

        this.loop?.stop();
        this.hopElapsed = -1;
        this.blinkLeft = 0;
        this.blink.setVisible(false);
        this.sprite.setPosition(this.baseX, this.baseY).setAngle(0).setScale(this.scale);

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
                    x: { from: this.baseX - 3, to: this.baseX + 3 },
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
                    y: this.baseY - 26,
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
            this.sprite.setY(this.baseY);

            return;
        }

        this.sprite.setY(this.baseY - Math.abs(Math.sin(k * Math.PI * 2)) * REACTIONS.hopHeight * (1 - k));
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

            d.img.setPosition(d.x + this.sweatDrift(d) * k, d.y + k * k * 46 * this.scale)
                .setAlpha(k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
        }

        if (this.state !== 'panic')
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
        // С висков (над ушами), поочерёдно слева и справа.
        drop.x = this.artX(100 + this.sweatSide * 50);
        drop.y = this.artY(70);
        drop.img.setScale(this.scale * 1.6).setFlipX(this.sweatSide < 0).setPosition(drop.x, drop.y).setAlpha(1).setVisible(true);
    }

    private sweatDrift (d: SweatDrop): number
    {
        return (d.img.flipX ? -1 : 1) * 14 * this.scale;
    }
}
