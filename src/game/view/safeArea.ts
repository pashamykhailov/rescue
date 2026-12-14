import Phaser from 'phaser';
import { SAFE_AREA } from '../../config/gameConfig';
import { applyRenderZoom, renderZoom, settleRenderGovernor } from './renderScale';

/** Настройки раскладки сцены: доля лишней высоты сверху и свободное место под содержимым. */
interface SceneFit
{
    readonly topShare: number;
    readonly bottomReserve: number;
}

const fitByScene = new WeakMap<Phaser.Scene, SceneFit>();

/**
 * Игра работает в режиме Scale.EXPAND: безопасная область 720×1280 (9:16) видна всегда,
 * а на вытянутых или широких экранах игра получает дополнительное место по одной оси.
 *
 * Все сцены рисуют в координатах безопасной области (0..720, 0..1280),
 * а камера сдвигается так, чтобы эта область оказалась на экране: по ширине — по центру,
 * по высоте — по центру или (topShare > 0.5) ближе к низу, чтобы лишнее место ушло наверх.
 * bottomReserve — сколько пикселей внизу безопасной области свободно (под лотком и т.п.):
 * если полоса «домой» (safe-area-inset-bottom) больше, область сдвигается вверх.
 * Фон сцены должен заходить за края области (см. visibleRect).
 */
export function fitCameraToSafeArea (
    scene: Phaser.Scene,
    onLayout?: (visible: Phaser.Geom.Rectangle) => void,
    topShare = 0.5,
    bottomReserve = 0
): void
{
    fitByScene.set(scene, { topShare, bottomReserve });

    const apply = () =>
    {
        const vis = visibleRect(scene);
        // Камера приближена на множитель чёткости (renderScale.ts): координаты сцены остаются 0..720.
        applyRenderZoom(scene.cameras.main);
        scene.cameras.main.setScroll(vis.x, vis.y);
        onLayout?.(vis);
    };

    apply();
    // Старт сцены запекает текстуры — первые секунды не считаем телефон медленным.
    settleRenderGovernor();

    scene.scale.on(Phaser.Scale.Events.RESIZE, apply);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        scene.scale.off(Phaser.Scale.Events.RESIZE, apply);
    });
}

/** Видимый прямоугольник в координатах безопасной области (может выходить за 0..720 / 0..1280). */
export function visibleRect (scene: Phaser.Scene): Phaser.Geom.Rectangle
{
    // Холст крупнее 720×1280 в renderZoom() раз — переводим в координаты сцены.
    const z = renderZoom();
    const width = scene.scale.gameSize.width / z;
    const height = scene.scale.gameSize.height / z;
    const fit = fitByScene.get(scene) ?? { topShare: 0.5, bottomReserve: 0 };
    const extraY = height - SAFE_AREA.height;
    // Лишняя высота (extraY > 0) делится по topShare; нехватка (широкий экран) — всегда по центру.
    let top = extraY > 0 ? Math.round(extraY * fit.topShare) : extraY / 2;

    if (extraY > 0)
    {
        // Полоса «домой» внизу не должна наезжать на содержимое: отдаём ей нижнюю часть лишней высоты.
        const needBottom = safeInsets(scene).bottom - fit.bottomReserve;
        top = Math.max(0, Math.min(top, extraY - needBottom));
    }

    return new Phaser.Geom.Rectangle(-(width - SAFE_AREA.width) / 2, -top, width, height);
}

/** Отступы от вырезов экрана («чёлка» сверху, полоса «домой» снизу) в пикселях игры. */
export interface SafeInsets
{
    readonly top: number;
    readonly bottom: number;
}

let probe: HTMLElement | null = null;

/**
 * Читает CSS env(safe-area-inset-top/bottom) через скрытый элемент (переменные --safe-top / --safe-bottom
 * в public/style.css) и переводит CSS-пиксели в пиксели игры. На десктопе и без выреза — 0.
 * Работает, потому что в index.html задано viewport-fit=cover.
 */
export function safeInsets (scene: Phaser.Scene): SafeInsets
{
    if (typeof document === 'undefined' || !document.body)
    {
        return { top: 0, bottom: 0 };
    }

    if (!probe || !probe.isConnected)
    {
        probe = document.createElement('div');
        probe.id = 'safe-probe';
        document.body.appendChild(probe);
    }

    const style = getComputedStyle(probe);
    const css = (v: string) => (Number.isFinite(parseFloat(v)) ? Math.max(0, parseFloat(v)) : 0);
    // Сколько пикселей игры в одном CSS-пикселе (холст растянут на весь экран).
    const k = (scene.scale.displayScale.y || 1) / renderZoom();

    return { top: Math.round(css(style.paddingTop) * k), bottom: Math.round(css(style.paddingBottom) * k) };
}
