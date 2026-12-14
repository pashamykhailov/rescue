import type { LevelData } from '../core/level';
import { parseLevel } from '../core/level';

// Все уровни подхватываются автоматически: каждый *.json в src/levels/ — один уровень.
// Чтобы добавить уровень, достаточно положить туда новый файл; порядок задаётся полем id.
const modules = import.meta.glob('../levels/*.json', { eager: true, import: 'default' });

function buildRegistry (): LevelData[]
{
    const levels = Object.entries(modules).map(([ path, raw ]) => parseLevel(raw, path));
    const seen = new Set<number>();

    for (const level of levels)
    {
        if (seen.has(level.id))
        {
            throw new Error(`Duplicate level id ${level.id} in src/levels/`);
        }

        seen.add(level.id);
    }

    return levels.sort((a, b) => a.id - b.id);
}

export const LEVELS: readonly LevelData[] = buildRegistry();

export function getLevel (id: number): LevelData | undefined
{
    return LEVELS.find((l) => l.id === id);
}

/** Следующий уровень по порядку id (id могут идти с пропусками). */
export function getNextLevel (id: number): LevelData | undefined
{
    return LEVELS.find((l) => l.id > id);
}
