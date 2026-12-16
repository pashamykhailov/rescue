import { Capacitor } from '@capacitor/core';
import { createDefaultStorage } from '../storage/KeyValueStorage';
import { PlayerStore } from '../storage/PlayerStore';
import { PreferencesStorage } from '../storage/PreferencesStorage';
import { ProgressStore } from '../storage/ProgressStore';
import { SettingsStore } from '../storage/SettingsStore';
import { getLevel } from './levelRegistry';
import { GameAudio } from './audio';
import type { Haptics } from './haptics/Haptics';
import { createWebHaptics } from './haptics/WebHaptics';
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

// Вибрация — navigator.vibrate (Android: и браузер, и приложение — разрешение VIBRATE в манифесте; на iOS Safari API нет — тихий NoopHaptics).
// Для Capacitor: написать CapacitorHaptics на основе PatternHaptics (драйвер — Haptics.impact / vibrate
// из @capacitor/haptics) и подменить createWebHaptics(...) здесь — остальной код не изменится.
export const haptics: Haptics = createWebHaptics(() => settings.values.vibration);

/** Статистика (PostHog). Сменить сервис — здесь и в analytics/; в дев-режиме ничего не отправляет. */
export const analytics: Analytics = createAnalytics();

// Настройки применяются сразу (и после загрузки из хранилища).
settings.onChange((s) =>
{
    audio.setSfxEnabled(s.sfx);
    audio.setMusicEnabled(s.music);
});
