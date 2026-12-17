import type { Difficulty } from '../../core/rescueRun';
import type { TourId } from '../../core/tour';
import type { SettingKey } from '../../storage/SettingsStore';
import type { TabId } from '../assets/tabArt';
import type { RunUsage } from './runUsage';

interface RunProps
{
    readonly level: number;
    readonly world: string;
    readonly difficulty: Difficulty;
    /** Уровень открыт по вызову друга. */
    readonly challenge: boolean;
}

interface RunEndProps extends RunProps, Readonly<RunUsage>
{
    /** Секунды игры: без заставки, пауз и выбора цвета. */
    readonly seconds: number;
    readonly moves: number;
    readonly seconds_per_move: number | null;
    /** Угроза в конце, %. */
    readonly threat: number;
}

interface PurchaseProps
{
    readonly kind: 'talent' | 'wear' | 'house' | 'shop';
    readonly item: string;
    readonly price: number;
    /** Сколько звёзд осталось. */
    readonly balance: number;
}

/** Все события игры. Имени, почты и рекламного номера здесь нет и быть не должно. */
export interface AnalyticsEvents
{
    game_opened: { readonly level: number; readonly difficulty: Difficulty; readonly balance: number; readonly invited: boolean };
    level_started: RunProps;
    level_won: RunEndProps & { readonly stars: number; readonly first_time: boolean };
    level_lost: RunEndProps;
    /** Ушёл посреди уровня кнопкой в паузе. Закрыл игру — видно по level_started без конца. */
    level_left: RunEndProps & { readonly by: 'restart' | 'menu' };
    /** Обучение про новинку закончилось: дошёл до конца или пропустил (и на каком шаге). */
    tour_finished: { readonly tour: TourId; readonly how: 'done' | 'skip'; readonly step: number };
    difficulty_changed: { readonly difficulty: Difficulty };
    purchase: PurchaseProps;
    /** Открыл вкладку нижнего меню (карта — не в счёт). */
    tab_opened: { readonly tab: TabId };
    /** Переключил звук, музыку, вибрацию или тряску. */
    setting_changed: { readonly setting: SettingKey; readonly on: boolean };
    challenge_shared: { readonly level: number; readonly stars: number; readonly how: string };
    challenge_accepted: { readonly level: number; readonly friend_stars: number };
    postcard_shared: { readonly postcard: string; readonly how: string };
}

/** Статистика. Сервис подставляется в services.ts — игра про него не знает. */
export interface Analytics
{
    track<K extends keyof AnalyticsEvents> (event: K, props: AnalyticsEvents[K]): void;
    /** Необработанная ошибка игры. */
    error (error: unknown): void;
    /** Решение игрока. Пока не разрешил — ничего не копится и не отправляется; запретил — номер стирается. */
    setAllowed (allowed: boolean): void;
    /** Случайный номер игрока в сервисе (чтобы он мог попросить удалить свои данные); нет — null. */
    playerId (): string | null;
}

/** Ничего не отправляет: разработка, автопроверки, тесты. */
export class NoopAnalytics implements Analytics
{
    track (): void { /* выключено */ }

    error (): void { /* выключено */ }

    setAllowed (): void { /* выключено */ }

    playerId (): null
    {
        return null;
    }
}

/** Общие итоги забега для level_won / level_lost / level_left. */
export function runSummary (seconds: number, moves: number, threat: number): Pick<RunEndProps, 'seconds' | 'moves' | 'seconds_per_move' | 'threat'>
{
    const round = (n: number): number => Math.round(n * 10) / 10;

    return { seconds: round(seconds), moves, seconds_per_move: moves > 0 ? round(seconds / moves) : null, threat: Math.round(threat * 100) };
}
