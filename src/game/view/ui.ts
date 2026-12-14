import Phaser from 'phaser';
import { TEX } from '../assets/textureKeys';

export const FONT_FAMILY = '"Trebuchet MS", "Segoe UI", Roboto, Arial, sans-serif';

export function makeText (
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    size: number,
    color = '#ffffff',
    extra: Phaser.Types.GameObjects.Text.TextStyle = {}
): Phaser.GameObjects.Text
{
    return scene.add.text(x, y, text, {
        fontFamily: FONT_FAMILY,
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color,
        stroke: '#1b1530',
        strokeThickness: Math.max(2, Math.round(size / 8)),
        align: 'center',
        ...extra
    }).setOrigin(0.5);
}

export interface ButtonOptions
{
    readonly small?: boolean;
    readonly textColor?: string;
}

/** Кнопка: текстура-подложка + подпись. Нажатие срабатывает на отпускание (так работают и тач, и мышь). */
export function makeButton (
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    options: ButtonOptions = {}
): Phaser.GameObjects.Container
{
    const key = options.small ? TEX.uiButtonSmall : TEX.uiButton;
    const bg = scene.add.image(0, 0, key);
    const text = makeText(scene, 0, -4, label, options.small ? 30 : 40, options.textColor ?? '#3a2500', {
        stroke: '#ffe9a8',
        strokeThickness: 2
    });
    const button = scene.add.container(x, y, [ bg, text ]);

    button.setSize(bg.width, bg.height);
    button.setInteractive({ useHandCursor: true });

    button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => button.setScale(0.95));
    button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => button.setScale(1));
    button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
    {
        button.setScale(1);
        onClick();
    });

    return button;
}
