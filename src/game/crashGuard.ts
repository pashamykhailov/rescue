import type Phaser from 'phaser';
import { STRINGS } from '../config/strings';
import { SceneKeys } from './scenes/keys';

/** Через сколько после ошибки проверяем, рисует ли ещё игра кадры, и сколько ждём застрявшую загрузку (мс). */
const FROZEN_CHECK_MS = 1500;
const LOADING_CHECK_MS = 8000;

/**
 * Плашка «Перезапустить», если после ошибки игра застыла. Мелкая ошибка, которую игра пережила, игрока не беспокоит.
 * Обычный HTML, а не Phaser: он в этот момент уже не работает.
 */
export function installCrashGuard (game: Phaser.Game): void
{
    const check = (): void =>
    {
        const frame = game.loop.frame;

        setTimeout(() =>
        {
            // Свёрнутая игра кадры не рисует — это не поломка.
            if (!document.hidden && game.loop.frame === frame)
            {
                showPlate();
            }
        }, FROZEN_CHECK_MS);
        setTimeout(() =>
        {
            if (!document.hidden && game.scene.isActive(SceneKeys.Preload))
            {
                showPlate();
            }
        }, LOADING_CHECK_MS);
    };

    window.addEventListener('error', check);
    window.addEventListener('unhandledrejection', check);
}

function showPlate (): void
{
    if (document.getElementById('crash-plate'))
    {
        return;
    }

    const plate = document.createElement('div');
    plate.id = 'crash-plate';
    const box = document.createElement('div');
    const title = document.createElement('h1');
    title.textContent = STRINGS.crash.title;
    const text = document.createElement('p');
    text.textContent = STRINGS.crash.text;
    const button = document.createElement('button');
    button.textContent = STRINGS.crash.button;
    button.addEventListener('click', () => window.location.reload());
    box.append(title, text, button);
    plate.append(box);
    document.body.append(plate);
}
