import { Capacitor } from '@capacitor/core';
import type { PostHog } from 'posthog-js';
import { ANALYTICS } from '../../config/analytics';
import type { Send, StatsService } from './QueuedAnalytics';

let client: PostHog | null = null;

/** Всё, что библиотека хранит на устройстве: номер игрока, номер сеанса, отметка о согласии. */
function wipe (store: Storage): void
{
    Object.keys(store)
        .filter((k) => k.startsWith('ph_') || k.startsWith('__ph_opt_in_out_'))
        .forEach((k) => store.removeItem(k));
}

/**
 * PostHog (данные в Европе). Берём облегчённую сборку без записи экрана, автосбора нажатий и догрузки чужого кода;
 * настройки ниже выключают то же самое ещё раз. Игрок — случайный номер в localStorage, без cookie и профиля.
 * Вызывается только после согласия; до него библиотека даже не загружается.
 */
export const postHogService: StatsService = {
    async load (): Promise<Send>
    {
        const { default: posthog } = await import('posthog-js/dist/module.slim.no-external');

        if (!client)
        {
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
                advanced_disable_flags: true,
                save_referrer: false,
                save_campaign_params: false,
                opt_out_capturing_by_default: true,
                opt_out_persistence_by_default: true,
                // Без пачек: после «выключить» ничего не уйдёт вдогонку.
                request_batching: false,
                // Не определять город и страну по IP.
                before_send: (e) =>
                {
                    if (e)
                    {
                        e.properties.$geoip_disable = true;
                    }

                    return e;
                }
            });
            client = posthog as unknown as PostHog;
        }

        const ph = client;
        ph.opt_in_capturing({ captureEventName: false });
        // Откуда играют: web, android или ios.
        ph.register({ platform: Capacitor.getPlatform() });

        return (event, props, at) => void ph.capture(event, props, { timestamp: at });
    },

    forget (): void
    {
        client?.reset(true);
        client?.opt_out_capturing();
        wipe(window.localStorage);
        wipe(window.sessionStorage);
    },

    playerId: () => client?.get_distinct_id() ?? null
};
