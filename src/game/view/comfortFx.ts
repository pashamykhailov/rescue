import { COMFORT } from '../../config/gameConfig';
import { FlashLimiter, HitStopChain } from '../../core/comfort';
import { settings } from '../services';

/*
 * Комфорт эффектов (скил game-feel). Все вспышки, тряски и стоп-кадры игры идут через эти функции:
 * - настройка «Тряска и вспышки» выключена → тряски нет, вспышки — мягким оттенком;
 * - всегда: яркие вспышки не чаще 3 в секунду, стоп-кадры подряд затухают.
 */

const flashes = new FlashLimiter(COMFORT.flash);
const hitStops = new HitStopChain(COMFORT.hitStop);

/** Включены ли тряска и яркие вспышки (настройка игрока). */
export function effectsEnabled (): boolean
{
    return settings.values.effects;
}

/** Непрозрачность, которую реально дать вспышке (с учётом настройки и лимита 3 в секунду). */
export function flashAlpha (alpha: number): number
{
    const wanted = effectsEnabled() ? alpha : Math.min(alpha, COMFORT.calmFlashAlpha);

    return flashes.allow(performance.now(), wanted);
}

/** Длительность стоп-кадра (мс) с затуханием в серии; 0 — не замирать. */
export function hitStopMs (baseMs: number): number
{
    return hitStops.next(performance.now(), baseMs);
}
