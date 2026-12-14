import Phaser from 'phaser';
import { SAFE_AREA, TILE_COLORS, UI_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import { TEX } from '../assets/textureKeys';
import { getNextLevel } from '../levelRegistry';
import { progress } from '../services';
import { fitCameraToSafeArea } from '../view/safeArea';
import { makeButton, makeText } from '../view/ui';
import type { ResultSceneData } from './keys';
import { SceneKeys } from './keys';

/** Экран результата: король спасён или нет, и что дальше. */
export class Result extends Phaser.Scene
{
    private data_!: ResultSceneData;

    constructor ()
    {
        super(SceneKeys.Result);
    }

    init (data: ResultSceneData): void
    {
        this.data_ = data;
    }

    create (): void
    {
        this.cameras.main.setBackgroundColor(UI_COLORS.background);
        fitCameraToSafeArea(this);
        this.cameras.main.fadeIn(250, 27, 21, 48);

        const { levelId, won, timeLeftSec, reason } = this.data_;
        const cx = SAFE_AREA.width / 2;
        const next = getNextLevel(levelId);

        this.add.image(cx, 640, TEX.uiPanel).setScale(1.1, 1.72);

        makeText(this, cx, 330, STRINGS.level(levelId), 34, '#c9bfee');
        makeText(this, cx, 400, won ? STRINGS.won : STRINGS.lost, 60, won ? '#9dffb0' : '#ff9a9a');

        const king = this.add.image(cx, 770, won ? TEX.kingSaved : TEX.kingPanic).setOrigin(0.5, 1);

        if (won)
        {
            this.tweens.add({ targets: king, y: 745, duration: 300, yoyo: true, repeat: -1, repeatDelay: 150, ease: 'Quad.easeOut' });
            this.celebrate();

            makeText(this, cx, 810, STRINGS.timeLeft(timeLeftSec), 30);
            const best = progress.bestTimeLeft(levelId);

            if (best !== null)
            {
                makeText(this, cx, 854, STRINGS.best(best), 24, '#c9bfee');
            }
        }
        else
        {
            this.tweens.add({ targets: king, angle: { from: -3, to: 3 }, duration: 120, yoyo: true, repeat: -1 });
            makeText(this, cx, 820, reason === 'time' ? STRINGS.lostTime : STRINGS.lostThreat, 30);
        }

        if (won && next)
        {
            makeButton(this, cx, 950, STRINGS.next, () => this.go(SceneKeys.Level, { levelId: next.id }));
        }
        else
        {
            makeButton(this, cx, 950, won ? STRINGS.restart : STRINGS.retry, () => this.go(SceneKeys.Level, { levelId }));
        }

        makeButton(this, cx, 1065, STRINGS.menu, () => this.go(SceneKeys.Menu, {}));
    }

    private celebrate (): void
    {
        const confetti = this.add.particles(0, 0, TEX.particleStar, {
            emitting: false,
            speed: { min: 250, max: 620 },
            angle: { min: 235, max: 305 },
            gravityY: 700,
            lifespan: 2400,
            scale: { start: 0.9, end: 0.4 },
            rotate: { start: 0, end: 540 },
            tint: [ ...TILE_COLORS ]
        });

        confetti.explode(70, SAFE_AREA.width / 2, 760);
        this.time.delayedCall(450, () => confetti.explode(40, SAFE_AREA.width * 0.25, 800));
        this.time.delayedCall(800, () => confetti.explode(40, SAFE_AREA.width * 0.75, 800));
    }

    private go (key: string, data: object): void
    {
        this.input.enabled = false;
        this.cameras.main.fadeOut(200, 27, 21, 48);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
        {
            this.input.enabled = true;
            this.scene.start(key, data);
        });
    }
}
