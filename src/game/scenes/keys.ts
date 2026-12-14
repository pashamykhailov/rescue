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
}

export interface ResultSceneData
{
    readonly levelId: number;
    readonly won: boolean;
    /** Сколько секунд оставалось на таймере. */
    readonly timeLeftSec: number;
    /** Причина поражения. */
    readonly reason?: 'threat' | 'time';
}
