import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type Phaser from 'phaser';

/** Сцена, которая сама решает, что делать по «Назад». false — возвращаться некуда, можно свернуть игру. */
interface BackAware
{
    onBack (): boolean;
}

const isBackAware = (s: object): s is BackAware => 'onBack' in s;

/** Шаг назад на открытом экране. Пока экран сменяется (касания выключены), нажатие пропускаем. */
export function goBack (game: Phaser.Game): boolean
{
    const scene = game.scene.getScenes(true).find((s) => isBackAware(s));

    return scene !== undefined && isBackAware(scene) && (!scene.input.enabled || scene.onBack());
}

/** Кнопка и жест «Назад» на Android: уровень → пауза, результат → карта, вкладка → карта, с карты — свернуть игру. */
export function bindBackButton (game: Phaser.Game): void
{
    if (Capacitor.isNativePlatform())
    {
        void App.addListener('backButton', () =>
        {
            if (!goBack(game))
            {
                void App.minimizeApp();
            }
        });
    }
}
