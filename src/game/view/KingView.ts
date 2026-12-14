import Phaser from 'phaser';
import { KING_ART } from '../../config/gameConfig';
import { TEX } from '../assets/textureKeys';

export type KingState = 'calm' | 'panic' | 'saved';

const TEXTURE_BY_STATE: Record<KingState, string> = {
    calm: TEX.kingCalm,
    panic: TEX.kingPanic,
    saved: TEX.kingSaved
};

/**
 * Король: три состояния (спокоен / паника / спасён), у каждого своя текстура и анимация.
 * Спрайт стоит «ногами» на точке (x, y).
 */
export class KingView
{
    readonly sprite: Phaser.GameObjects.Image;
    private readonly scene: Phaser.Scene;
    private readonly baseX: number;
    private readonly baseY: number;
    private state: KingState | null = null;
    private loop: Phaser.Tweens.Tween | null = null;

    constructor (scene: Phaser.Scene, x: number, y: number, depth: number)
    {
        this.scene = scene;
        this.baseX = x;
        this.baseY = y;
        this.sprite = scene.add.image(x, y, TEX.kingCalm)
            .setOrigin(0.5, 1)
            .setScale(KING_ART.scale)
            .setDepth(depth);

        this.setState('calm');
    }

    /** Линия подбородка в координатах мира: уровень угрозы 1. */
    get chinY (): number
    {
        return this.baseY - (KING_ART.height - KING_ART.chinY) * KING_ART.scale;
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
        this.sprite.setPosition(this.baseX, this.baseY).setAngle(0).setScale(KING_ART.scale);

        const s = KING_ART.scale;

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
}
