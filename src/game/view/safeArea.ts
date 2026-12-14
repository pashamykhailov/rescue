import Phaser from 'phaser';
import { SAFE_AREA } from '../../config/gameConfig';

/**
 * Игра работает в режиме Scale.EXPAND: безопасная область 720×1280 (9:16) видна всегда,
 * а на вытянутых или широких экранах игра получает дополнительное место по одной оси.
 *
 * Все сцены рисуют в координатах безопасной области (0..720, 0..1280),
 * а камера сдвигается так, чтобы эта область оказалась по центру экрана.
 * Фон сцены должен заходить за края области (см. visibleRect).
 */
export function fitCameraToSafeArea (scene: Phaser.Scene, onLayout?: (visible: Phaser.Geom.Rectangle) => void): void
{
    const apply = () =>
    {
        const { width, height } = scene.scale.gameSize;
        const cam = scene.cameras.main;
        cam.setScroll(-(width - SAFE_AREA.width) / 2, -(height - SAFE_AREA.height) / 2);
        onLayout?.(visibleRect(scene));
    };

    apply();

    scene.scale.on(Phaser.Scale.Events.RESIZE, apply);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        scene.scale.off(Phaser.Scale.Events.RESIZE, apply);
    });
}

/** Видимый прямоугольник в координатах безопасной области (может выходить за 0..720 / 0..1280). */
export function visibleRect (scene: Phaser.Scene): Phaser.Geom.Rectangle
{
    const { width, height } = scene.scale.gameSize;

    return new Phaser.Geom.Rectangle(
        -(width - SAFE_AREA.width) / 2,
        -(height - SAFE_AREA.height) / 2,
        width,
        height
    );
}
