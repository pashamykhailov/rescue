import Phaser from 'phaser';
import { UI_COLORS } from '../config/gameConfig';
import { bindBackButton, goBack } from './backButton';
import { installCrashGuard } from './crashGuard';
import { Boot } from './scenes/Boot';
import { Level } from './scenes/Level';
import { Menu } from './scenes/Menu';
import { Preload } from './scenes/Preload';
import { Result } from './scenes/Result';
import { audio, settings } from './services';
import { initRenderScale, installHiResText, installRenderGovernor, renderZoom, setRenderZoom, textureResolution } from './view/renderScale';

/**
 * Конфигурация игры. Режим EXPAND: безопасная область 720×1280 (9:16) видна всегда,
 * а лишнее место на вытянутых экранах заполняется фоном (см. view/safeArea.ts).
 * Холст — в «множитель» раз крупнее 720×1280 под плотность экрана (view/renderScale.ts).
 */
const config = (size: { width: number; height: number }): Phaser.Types.Core.GameConfig => ({
    type: Phaser.AUTO,
    backgroundColor: UI_COLORS.background,
    scale: {
        mode: Phaser.Scale.EXPAND,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: size.width,
        height: size.height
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
});

export default function startGame (parent: string): Phaser.Game
{
    installHiResText();
    const game = new Phaser.Game({ ...config(initRenderScale()), parent });
    installRenderGovernor(game);
    installCrashGuard(game);
    bindBackButton(game);

    // Только в dev-сборке: доступ к игре из консоли браузера и автотестов.
    if (import.meta.env.DEV)
    {
        const render = { zoom: renderZoom, textures: textureResolution, setZoom: (z: number) => setRenderZoom(game, z) };
        Object.assign(window as unknown as Record<string, unknown>, { __game: game, __audio: audio, __settings: settings, __render: render, __back: () => goBack(game) });
    }

    return game;
}
