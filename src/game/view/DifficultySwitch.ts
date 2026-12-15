import Phaser from 'phaser';
import type { JellyKind } from '../../config/gameConfig';
import { STYLE_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import type { Difficulty } from '../../core/rescueRun';
import { DIFFICULTIES } from '../../core/rescueRun';
import { MODE_ICON_SIZE } from '../assets/modeArt';
import { modeTextureKey } from '../assets/textureKeys';
import { analytics, settings } from '../services';
import { CREAM_CSS, JellyPill, makeHeavyText, uiPressFeedback } from './ui';

/** Размеры в пикселях игры (макет design-demos/difficulty.html, вариант А). */
export const SWITCH = { width: 644, height: 92 } as const;
const PAD = 11;
const SEGMENT = (SWITCH.width - PAD * 2) / DIFFICULTIES.length;
const THUMB_H = 68;
const ICON = 42;
const ICON_GAP = 8;

const THUMB_KIND: Readonly<Record<Difficulty, JellyKind>> = { calm: 'mint', normal: 'sun', brave: 'hot' };

/**
 * Переключатель сложности над «Играть»: «Спокойно · Обычно · Смело», желейная фишка переезжает на выбранное.
 * Выбор сохраняется сразу и действует со следующего уровня. Зоны нажатия — `mode-<сложность>`.
 */
export class DifficultySwitch extends Phaser.GameObjects.Container
{
    private readonly thumb: Phaser.GameObjects.Container;
    private readonly faces = new Map<Difficulty, JellyPill>();
    private readonly labels = new Map<Difficulty, Phaser.GameObjects.Text>();
    private readonly onPick: (mode: Difficulty) => void;

    constructor (scene: Phaser.Scene, x: number, y: number, onPick: (mode: Difficulty) => void)
    {
        super(scene, x, y);
        this.setName('mode-switch').setSize(SWITCH.width, SWITCH.height);
        this.onPick = onPick;
        this.add(new JellyPill(scene, 0, 0, '', { kind: 'water', width: SWITCH.width, faceHeight: SWITCH.height }));

        this.thumb = scene.add.container(0, -3);
        this.add(this.thumb);

        for (const mode of DIFFICULTIES)
        {
            const face = new JellyPill(scene, 0, 0, '', { kind: THUMB_KIND[mode], width: SEGMENT, faceHeight: THUMB_H });
            this.faces.set(mode, face);
            this.thumb.add(face);
        }

        DIFFICULTIES.forEach((mode, i) =>
        {
            const cx = this.segmentX(i);
            const label = makeHeavyText(scene, 0, -2, STRINGS.mode[mode].name, 27, CREAM_CSS).setOrigin(0, 0.5);
            const left = cx - (ICON + ICON_GAP + label.width) / 2;
            const icon = scene.add.image(left + ICON / 2, -3, modeTextureKey(mode)).setScale(ICON / MODE_ICON_SIZE);
            label.setX(left + ICON + ICON_GAP);
            this.labels.set(mode, label);

            const zone = scene.add.zone(cx, 0, SEGMENT, SWITCH.height + 16).setName(`mode-${mode}`).setInteractive({ useHandCursor: true });
            let down = false;
            zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => { down = true; });
            zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => { down = false; });
            zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
            {
                if (down)
                {
                    down = false;
                    this.pick(mode);
                }
            });
            this.add([ icon, label, zone ]);
        });

        this.show(settings.difficulty, false);
        scene.add.existing(this);
    }

    private segmentX (i: number): number
    {
        return (i - (DIFFICULTIES.length - 1) / 2) * SEGMENT;
    }

    private pick (mode: Difficulty): void
    {
        uiPressFeedback();

        if (mode !== settings.difficulty)
        {
            void settings.setDifficulty(mode);
            analytics.track('difficulty_changed', { difficulty: mode });
            this.show(mode, true);
        }

        this.onPick(mode);
    }

    private show (mode: Difficulty, animate: boolean): void
    {
        const x = this.segmentX(DIFFICULTIES.indexOf(mode));
        this.faces.forEach((face, m) => face.setVisible(m === mode));
        this.labels.forEach((label, m) => label.setColor(m === mode ? STYLE_COLORS.inkCss : CREAM_CSS));
        this.scene.tweens.killTweensOf(this.thumb);

        if (animate)
        {
            this.scene.tweens.add({ targets: this.thumb, x, duration: 300, ease: 'Back.easeOut' });
        }
        else
        {
            this.thumb.setX(x);
        }
    }
}
