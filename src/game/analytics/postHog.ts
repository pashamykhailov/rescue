import { Capacitor } from '@capacitor/core';
import { ANALYTICS } from '../../config/analytics';
import type { Send } from './QueuedAnalytics';

/**
 * PostHog (данные в Европе). Берём облегчённую сборку без записи экрана, автосбора нажатий и догрузки чужого кода;
 * настройки ниже выключают то же самое ещё раз. Игрок — случайный номер в localStorage, без cookie и профиля.
 */
export async function loadPostHog (): Promise<Send>
{
    const { default: posthog } = await import('posthog-js/dist/module.slim.no-external');
    posthog.init(ANALYTICS.key, {
        api_host: ANALYTICS.host,
        persistence: 'localStorage',
        person_profiles: 'identified_only',
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        capture_performance: false,
        capture_heatmaps: false,
        capture_dead_clicks: false,
        disable_session_recording: true,
        disable_surveys: true,
        disable_external_dependency_loading: true,
        advanced_disable_flags: true
    });

    // Откуда играют: web, android или ios.
    posthog.register({ platform: Capacitor.getPlatform() });

    return (event, props, at) => void posthog.capture(event, props, { timestamp: at });
}
