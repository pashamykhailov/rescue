import posthog from 'posthog-js';

const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN as string | undefined;
const host = import.meta.env.VITE_POSTHOG_HOST as string | undefined;

/** Однократная инициализация PostHog. Остальной код импортирует `posthog` из 'posthog-js'. */
export function initAnalytics(): void
{
    if (!token || !host)
    {
        const missing = !token ? 'VITE_POSTHOG_PROJECT_TOKEN' : 'VITE_POSTHOG_HOST';
        if (import.meta.env.DEV)
        {
            throw new Error(
                `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`
            );
        }
        return;
    }

    posthog.init(token, {
        api_host: host,
        defaults: '2026-08-30',
        // Глобальный перехват необработанных ошибок (window.onerror / unhandledrejection) -> $exception
        capture_exceptions: true,
        // Логи PostHog: уходят только строки, явно отправленные через posthog.logger (консоль не перехватывается)
        logs: {
            serviceName: 'rescue-web',
            environment: import.meta.env.MODE
        }
    });
}
