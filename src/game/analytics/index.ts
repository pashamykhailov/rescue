import { ANALYTICS } from '../../config/analytics';
import type { Analytics } from './Analytics';
import { NoopAnalytics } from './Analytics';
import { loadPostHog } from './postHog';
import { QueuedAnalytics } from './QueuedAnalytics';

export type { Analytics } from './Analytics';
export { runSummary } from './Analytics';
export { emptyUsage } from './runUsage';
export type { RunUsage } from './runUsage';

/**
 * Статистика уходит только из выложенной игры. Дев-сервер, автопроверка и `npm run preview`
 * (адрес с портом) ничего не отправляют, чтобы не портить цифры.
 */
export function createAnalytics (): Analytics
{
    if (!import.meta.env.PROD || window.location.port !== '')
    {
        return new NoopAnalytics();
    }

    const analytics = new QueuedAnalytics(ANALYTICS);
    window.addEventListener('error', (e) => analytics.error(e.error ?? e.message));
    window.addEventListener('unhandledrejection', (e) => analytics.error(e.reason));
    setTimeout(() => void analytics.connect(loadPostHog), ANALYTICS.loadDelayMs);

    return analytics;
}
