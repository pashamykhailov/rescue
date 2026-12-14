import { createDefaultStorage } from '../storage/KeyValueStorage';
import { ProgressStore } from '../storage/ProgressStore';

// Общие сервисы игры. Чтобы перейти на Capacitor Preferences,
// замените createDefaultStorage() на адаптер Capacitor — остальной код не изменится.
export const storage = createDefaultStorage();
export const progress = new ProgressStore(storage);
