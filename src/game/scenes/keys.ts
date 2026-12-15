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
}

export interface ResultSceneData
{
    readonly levelId: number;
    readonly won: boolean;
    /** Звёзды за этот забег (при поражении не показываются). */
    readonly stars: Stars;
}
