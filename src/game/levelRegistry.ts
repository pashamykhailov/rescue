import type { LevelData } from '../core/level';
import { parseLevel } from '../core/level';
import { generateLevel } from '../core/levelGen';

// Ручные уровни подхватываются автоматически: каждый *.json в src/levels/ — один уровень (порядок — по полю id).
// Уровни бесконечные: всё, чего нет в JSON, создаёт generateLevel (src/core/levelGen.ts).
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

/** Ручные уровни из JSON (только они; остальные генерируются). */
export const LEVELS: readonly LevelData[] = buildRegistry();

const byId = new Map(LEVELS.map((l) => [ l.id, l ]));

/** Уровень с любым номером ≥ 1: ручной из JSON или сгенерированный. */
export function getLevel (id: number | undefined): LevelData
{
    const n = Math.max(1, Math.floor(id ?? 1));

    return byId.get(n) ?? generateLevel(n);
}

/** Следующий уровень — всегда есть (уровни бесконечные). */
export function getNextLevel (id: number): LevelData
{
    return getLevel(id + 1);
}
