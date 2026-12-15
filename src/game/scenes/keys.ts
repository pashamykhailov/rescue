import type { Challenge } from '../../core/challenge';
import type { Stars } from '../../core/rescueRun';

export const SceneKeys = {
    Boot: 'Boot',
    Preload: 'Preload',
    Menu: 'Menu',
    Level: 'Level',
    Result: 'Result'
} as const;

export interface LevelSceneData
{
    readonly levelId: number;
    /** Уровень открыт по вызову друга. */
    readonly challenge?: Challenge;
}

export interface ResultSceneData
{
    readonly levelId: number;
    readonly won: boolean;
    /** Звёзды за этот забег (при поражении не показываются). */
    readonly stars: Stars;
    /** Сколько звёзд добавил домик. */
    readonly bonus: number;
    readonly challenge?: Challenge;
}
