import './polyfills';
import { Capacitor, SystemBars, SystemBarType } from '@capacitor/core';
import { detectLanguage, language, setLanguage, STRINGS } from './config/strings';
import startGame from './game/main';
import { analytics, settings } from './game/services';

/** Язык и согласие на статистику нужны раньше игры: часть надписей запекается в картинки. */
async function start (): Promise<void>
{
    await settings.load();
    setLanguage(settings.language ?? detectLanguage(navigator.languages));
    document.documentElement.lang = language();
    document.title = STRINGS.heroName;
    analytics.setAllowed(settings.statsConsent === true);

    if (Capacitor.getPlatform() === 'ios')
    {
        // Плагин при запуске сам показывает строку состояния, настройки в Info.plist ему мало.
        void SystemBars.hide({ bar: SystemBarType.StatusBar }).catch(() => undefined);
    }

    startGame('game-container');
}

document.addEventListener('DOMContentLoaded', () => void start());
