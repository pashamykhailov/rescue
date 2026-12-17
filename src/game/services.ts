import { Capacitor } from '@capacitor/core';
import { createDefaultStorage } from '../storage/KeyValueStorage';
import { PlayerStore } from '../storage/PlayerStore';
import { PreferencesStorage } from '../storage/PreferencesStorage';
import { ProgressStore } from '../storage/ProgressStore';
import { SettingsStore } from '../storage/SettingsStore';
import { getLevel } from './levelRegistry';
import { GameAudio } from './audio';
import { CapacitorHaptics } from './haptics/CapacitorHaptics';
import type { Haptics } from './haptics/Haptics';
import { canVibrate, createWebHaptics } from './haptics/WebHaptics';
import { currentInvite } from './invite';
import type { Analytics } from './analytics';
import { createAnalytics } from './analytics';

// Общие сервисы игры. В приложении сохраняем в настройки телефона, на сайте — в браузер.
export const storage = Capacitor.isNativePlatform() ? new PreferencesStorage() : createDefaultStorage();
export const progress = new ProgressStore(storage);
export const settings = new SettingsStore(storage);
/** Кошелёк звёзд, таланты, одежда, домик, покупки магазина. */
export const player = new PlayerStore(storage, () => progress.totalStars((id) => getLevel(id).timeLimitSec));

/** Звук (WebAudio, всё синтезируется кодом). К звуку Phaser подключается в сцене Boot. */
export const audio = new GameAudio();

// Вибрация: Android (браузер и приложение) — navigator.vibrate, приложение для iPhone — отклик системы.
// В Safari и на iPad вибрации нет — там молчим и прячем выключатель.
const vibrationOn = (): boolean => settings.values.vibration;
const iPhoneApp = Capacitor.getPlatform() === 'ios' && !/iPad|Macintosh/.test(navigator.userAgent);
export const hapticsAvailable = iPhoneApp || canVibrate();
export const haptics: Haptics = iPhoneApp ? new CapacitorHaptics(vibrationOn) : createWebHaptics(vibrationOn);

/** Статистика (PostHog). Сменить сервис — здесь и в analytics/; в дев-режиме ничего не отправляет. */
export const analytics: Analytics = createAnalytics();

export function trackGameOpened (): void
{
    analytics.track('game_opened', { level: progress.currentLevel(), difficulty: settings.difficulty, balance: player.balance, invited: currentInvite() !== null });
}

/** Ответ игрока про статистику: запоминаем и сразу включаем или выключаем. */
export function setStatsConsent (allowed: boolean): void
{
    const changed = settings.statsConsent !== allowed;
    void settings.setStatsConsent(allowed);
    analytics.setAllowed(allowed);

    if (allowed && changed)
    {
        trackGameOpened();
    }
}

// Настройки применяются сразу (и после загрузки из хранилища).
settings.onChange((s) =>
{
    audio.setSfxEnabled(s.sfx);
    audio.setMusicEnabled(s.music);
});
