import type { Haptics } from './Haptics';
import { NoopHaptics, PatternHaptics } from './Haptics';

/** Есть ли в браузере navigator.vibrate (Android Chrome — да; iOS Safari и десктопный Firefox — нет). */
export function canVibrate (): boolean
{
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

/**
 * Веб-вибрация через navigator.vibrate. Браузер может игнорировать вызов до первого касания страницы —
 * это нормально, ошибок не будет.
 */
export class WebHaptics extends PatternHaptics
{
    constructor (isEnabled: () => boolean)
    {
        super(
            (pattern) =>
            {
                navigator.vibrate(typeof pattern === 'number' ? pattern : [ ...pattern ]);
            },
            isEnabled,
            () => performance.now()
        );
    }
}

/** Лучшая доступная реализация для браузера: WebHaptics, если API есть, иначе NoopHaptics (iOS Safari). */
export function createWebHaptics (isEnabled: () => boolean): Haptics
{
    return canVibrate() ? new WebHaptics(isEnabled) : new NoopHaptics();
}
