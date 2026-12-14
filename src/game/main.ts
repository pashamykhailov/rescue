import Phaser from 'phaser';
import { SAFE_AREA, UI_COLORS } from '../config/gameConfig';
import { Boot } from './scenes/Boot';
import { Level } from './scenes/Level';
import { Menu } from './scenes/Menu';
import { Preload } from './scenes/Preload';
import { Result } from './scenes/Result';
import { audio, settings } from './services';

/**
 * Конфигурация игры. Режим EXPAND: безопасная область 720×1280 (9:16) видна всегда,
 * а лишнее место на вытянутых экранах заполняется фоном (см. view/safeArea.ts).
 */
const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    backgroundColor: UI_COLORS.background,
    scale: {
        mode: Phaser.Scale.EXPAND,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: SAFE_AREA.width,
        height: SAFE_AREA.height
    },
    input: {
        activePointers: 1
    },
    // На экранах 90/120 Гц не рендерим чаще 60 кадров: для match-3 разницы не видно, а батарея и нагрев меньше.
    fps: {
        limit: 60
    },
    render: {
        antialias: true
    },
    scene: [ Boot, Preload, Menu, Level, Result ]
};

export default function startGame (parent: string): Phaser.Game
{
    const game = new Phaser.Game({ ...config, parent });

    // Только в dev-сборке: доступ к игре из консоли браузера и автотестов.
    if (import.meta.env.DEV)
    {
        Object.assign(window as unknown as Record<string, unknown>, { __game: game, __audio: audio, __settings: settings });
    }

    return game;
}
