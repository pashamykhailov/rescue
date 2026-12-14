import Phaser from 'phaser';
import { SAFE_AREA, UI_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import type { LevelData } from '../../core/level';
import { TEX } from '../assets/textureKeys';
import { LEVELS } from '../levelRegistry';
import { progress } from '../services';
import { fitCameraToSafeArea } from '../view/safeArea';
import { makeButton, makeText } from '../view/ui';
import { SceneKeys } from './keys';

const PER_ROW = 5;

/** Главное меню: король, кнопка «Играть» и сетка уровней. */
export class Menu extends Phaser.Scene
{
    constructor ()
    {
        super(SceneKeys.Menu);
    }

    create (): void
    {
        this.cameras.main.setBackgroundColor(UI_COLORS.background);
        fitCameraToSafeArea(this);
        this.cameras.main.fadeIn(250, 27, 21, 48);

        const cx = SAFE_AREA.width / 2;

        makeText(this, cx, 100, STRINGS.title, 68, '#ffe9a8');

        const king = this.add.image(cx, 420, TEX.kingCalm).setOrigin(0.5, 1);
        this.tweens.add({ targets: king, y: 408, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        makeText(this, cx, 500, STRINGS.subtitle, 28, '#c9bfee', { lineSpacing: 6 });
        makeText(this, cx, 600, STRINGS.levels, 36);

        const ids = LEVELS.map((l) => l.id);
        LEVELS.forEach((level, i) => this.createLevelNode(level, i, ids));

        const rows = Math.ceil(LEVELS.length / PER_ROW);
        const playY = Math.min(1130, 720 + rows * 150 + 40);
        const next = this.firstPlayableLevel(ids);

        makeButton(this, cx, playY, next ? STRINGS.play : STRINGS.allDone, () =>
        {
            this.startLevel((next ?? LEVELS[0]).id);
        });

        const reset = makeText(this, cx, playY + 100, STRINGS.resetProgress, 24, '#8f84b8')
            .setInteractive({ useHandCursor: true });
        reset.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, async () =>
        {
            await progress.reset();
            this.scene.restart();
        });
    }

    /** Первый открытый, но не пройденный уровень. */
    private firstPlayableLevel (ids: number[]): LevelData | undefined
    {
        return LEVELS.find((l) => progress.isUnlocked(l.id, ids) && !progress.isCompleted(l.id));
    }

    private createLevelNode (level: LevelData, index: number, ids: number[]): void
    {
        const col = index % PER_ROW;
        const row = Math.floor(index / PER_ROW);
        const x = 104 + col * 128;
        const y = 720 + row * 150;
        const unlocked = progress.isUnlocked(level.id, ids);
        const done = progress.isCompleted(level.id);
        const key = !unlocked ? TEX.uiLevelLocked : done ? TEX.uiLevelDone : TEX.uiLevel;

        const node = this.add.image(x, y, key).setScale(0.9);

        if (unlocked)
        {
            makeText(this, x, y - 4, String(level.id), 44);
            makeText(this, x, y + 66, STRINGS.threatName[level.threatType], 20, '#c9bfee');

            node.setInteractive({ useHandCursor: true });
            node.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => node.setScale(0.84));
            node.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => node.setScale(0.9));
            node.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.startLevel(level.id));
        }
        else
        {
            this.add.image(x, y - 2, TEX.iconLock).setScale(0.8);
        }

        if (done)
        {
            this.add.image(x + 38, y - 38, TEX.iconCheck).setScale(0.8);
        }
    }

    private startLevel (levelId: number): void
    {
        this.input.enabled = false;
        this.cameras.main.fadeOut(200, 27, 21, 48);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
        {
            this.input.enabled = true;
            this.scene.start(SceneKeys.Level, { levelId });
        });
    }
}
