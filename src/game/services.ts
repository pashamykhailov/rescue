import { createDefaultStorage } from '../storage/KeyValueStorage';
import { ProgressStore } from '../storage/ProgressStore';
import { SettingsStore } from '../storage/SettingsStore';
import { GameAudio } from './audio';
import type { Haptics } from './haptics/Haptics';
import { createWebHaptics } from './haptics/WebHaptics';

// Общие сервисы игры. Чтобы перейти на Capacitor Preferences,
// замените createDefaultStorage() на адаптер Capacitor — остальной код не изменится.
export const storage = createDefaultStorage();
export const progress = new ProgressStore(storage);
export const settings = new SettingsStore(storage);

/** Звук (WebAudio, всё синтезируется кодом). К звуку Phaser подключается в сцене Boot. */
export const audio = new GameAudio();

// Вибрация. Сейчас — navigator.vibrate (Android Chrome; на iOS Safari API нет — тихий NoopHaptics).
// Для Capacitor: написать CapacitorHaptics на основе PatternHaptics (драйвер — Haptics.impact / vibrate
// из @capacitor/haptics) и подменить createWebHaptics(...) здесь — остальной код не изменится.
export const haptics: Haptics = createWebHaptics(() => settings.values.vibration);

// Настройки применяются сразу (и после загрузки из хранилища).
settings.onChange((s) =>
{
    audio.setSfxEnabled(s.sfx);
    audio.setMusicEnabled(s.music);
});
