import { describe, expect, it } from 'vitest';
import { Board } from '../../src/core/Board';
import { Grid } from '../../src/core/Grid';
import { hasMatches } from '../../src/core/matches';
import { hasAnyMove } from '../../src/core/moves';
import { createSeededRng } from '../../src/core/rng';
import type { Tile } from '../../src/core/types';

const boardFrom = (layout: (number | string)[][], colors = 5, seed = 1) =>
    new Board({ cols: layout[0].length, rows: layout.length, colors, rng: createSeededRng(seed), grid: Grid.fromLayout(layout) });

/** Поле считается «спокойным»: нет совпадений, нет пустот. */
const expectSettled = (board: Board) =>
{
    expect(hasMatches(board.grid)).toBe(false);
    board.grid.forEach((t) => expect(t).not.toBeNull());
};

describe('Board.trySwap', () =>
{
    it('отклоняет обмен без совпадения и не меняет поле', () =>
    {
        const board = boardFrom([
            [ 0, 1, 2, 3 ],
            [ 2, 3, 0, 1 ],
            [ 0, 1, 2, 3 ]
        ]);
        const before = board.grid.toLayout();

        const result = board.trySwap({ row: 0, col: 0 }, { row: 0, col: 1 });

        expect(result.valid).toBe(false);
        expect(board.grid.toLayout()).toEqual(before);
    });

    it('простой ход: тройка удаляется, поле досыпается и успокаивается', () =>
    {
        const board = boardFrom([
            [ 0, 1, 0, 0 ],
            [ 2, 3, 2, 3 ],
            [ 3, 2, 3, 2 ],
            [ 1, 4, 1, 4 ]
        ]);

        const result = board.trySwap({ row: 0, col: 1 }, { row: 0, col: 0 });

        expect(result.valid).toBe(true);
        if (!result.valid) return;

        const first = result.steps[0];
        expect(first.cleared).toHaveLength(3);
        expect(first.cleared.every((c) => c.tile.color === 0)).toBe(true);
        expect(first.created).toHaveLength(0);
        expect(first.spawns).toHaveLength(3);
        expectSettled(board);
    });

    it('совпадение из 4 создаёт линейную спецфишку в клетке, куда передвинули фишку', () =>
    {
        const board = boardFrom([
            [ 0, 0, 1, 0, 2 ],
            [ 2, 3, 0, 3, 4 ],
            [ 3, 2, 3, 2, 3 ],
            [ 4, 1, 4, 1, 4 ]
        ]);

        // Фишка цвета 0 из (1,2) уходит вверх в (0,2): ряд 0 становится 0 0 0 0.
        const result = board.trySwap({ row: 1, col: 2 }, { row: 0, col: 2 });

        expect(result.valid).toBe(true);
        if (!result.valid) return;

        const first = result.steps[0];
        expect(first.cleared).toHaveLength(4);
        expect(first.created).toHaveLength(1);
        expect(first.created[0].pos).toEqual({ row: 0, col: 2 });
        expect(first.created[0].tile.special).toBe('row');
        expect(first.created[0].tile.color).toBe(0);
    });

    it('совпадение из 5 создаёт цветную бомбу', () =>
    {
        const board = boardFrom([
            [ 1, 1, 2, 1, 1 ],
            [ 2, 3, 1, 3, 4 ],
            [ 3, 2, 3, 2, 3 ],
            [ 4, 0, 4, 0, 4 ]
        ]);

        const result = board.trySwap({ row: 1, col: 2 }, { row: 0, col: 2 });

        expect(result.valid).toBe(true);
        if (!result.valid) return;

        const created = result.steps[0].created;
        expect(created).toHaveLength(1);
        expect(created[0].tile.special).toBe('colorBomb');
        expect(created[0].pos).toEqual({ row: 0, col: 2 });
    });

    it('линейная спецфишка в совпадении очищает весь ряд', () =>
    {
        const board = boardFrom([
            [ 'R0', 0, 1, 0, 2 ],
            [ 2, 3, 0, 3, 4 ],
            [ 3, 2, 3, 2, 3 ],
            [ 4, 1, 4, 1, 4 ]
        ]);

        const result = board.trySwap({ row: 1, col: 2 }, { row: 0, col: 2 });

        expect(result.valid).toBe(true);
        if (!result.valid) return;

        const first = result.steps[0];
        const clearedRow0 = first.cleared.filter((c) => c.pos.row === 0);
        expect(clearedRow0).toHaveLength(5);
        expect(first.activated.map((a) => a.tile.special)).toContain('row');
    });

    it('колоночная спецфишка, задетая другой спецфишкой, срабатывает по цепочке', () =>
    {
        const board = boardFrom([
            [ 'R0', 0, 1, 0, 'C2' ],
            [ 2, 3, 0, 3, 4 ],
            [ 3, 2, 3, 2, 3 ],
            [ 4, 1, 4, 1, 4 ]
        ]);

        const result = board.trySwap({ row: 1, col: 2 }, { row: 0, col: 2 });

        expect(result.valid).toBe(true);
        if (!result.valid) return;

        const first = result.steps[0];
        expect(first.activated.map((a) => a.tile.special).sort()).toEqual([ 'col', 'row' ]);
        // Колонка 4 очищена целиком.
        expect(first.cleared.filter((c) => c.pos.col === 4)).toHaveLength(4);
    });

    it('обмен бомбы с фишкой убирает все фишки цвета партнёра', () =>
    {
        const board = boardFrom([
            [ 'B', 1, 2, 3 ],
            [ 2, 3, 1, 4 ],
            [ 1, 4, 3, 1 ],
            [ 3, 1, 4, 2 ]
        ]);

        const ones: number[] = [];
        board.grid.forEach((t) =>
        {
            if (t && t.color === 1) ones.push(t.id);
        });

        const result = board.trySwap({ row: 0, col: 0 }, { row: 0, col: 1 });

        expect(result.valid).toBe(true);
        if (!result.valid) return;

        const first = result.steps[0];
        const clearedIds = first.cleared.map((c) => c.tile.id);

        for (const id of ones)
        {
            expect(clearedIds).toContain(id);
        }

        const bomb = first.activated.find((a) => a.tile.special === 'colorBomb');
        expect(bomb?.bombColor).toBe(1);
        expect(first.cleared.some((c) => c.tile.special === 'colorBomb')).toBe(true);
        expectSettled(board);
    });

    it('комбо «бомба + линия»: все фишки цвета линии становятся линиями и срабатывают', () =>
    {
        const board = boardFrom([
            [ 'B', 'R1', 2, 3, 4 ],
            [ 2, 3, 4, 1, 2 ],
            [ 3, 4, 2, 3, 4 ],
            [ 4, 1, 3, 4, 3 ],
            [ 2, 3, 4, 2, 1 ]
        ]);

        const result = board.trySwap({ row: 0, col: 0 }, { row: 0, col: 1 });

        expect(result.valid).toBe(true);
        if (!result.valid) return;

        const first = result.steps[0];
        const lines = first.activated.filter((a) => a.tile.special === 'row' || a.tile.special === 'col');
        // Сама линия + три обычные фишки цвета 1, превращённые в линии.
        expect(lines).toHaveLength(4);
        expect(lines.every((a) => a.tile.color === 1)).toBe(true);
        // Каждая линия очистила свой ряд или колонку: убрано намного больше, чем 4 фишки цвета.
        expect(first.cleared.length).toBeGreaterThan(12);
        expectSettled(board);
    });

    it('комбо «линия + линия» даёт крест, даже если обе линии горизонтальные', () =>
    {
        const board = boardFrom([
            [ 0, 1, 2, 3, 4 ],
            [ 2, 3, 4, 0, 1 ],
            [ 3, 'R4', 'R0', 1, 2 ],
            [ 4, 0, 1, 2, 3 ],
            [ 1, 2, 3, 4, 0 ]
        ]);

        const result = board.trySwap({ row: 2, col: 1 }, { row: 2, col: 2 });

        expect(result.valid).toBe(true);
        if (!result.valid) return;

        const first = result.steps[0];
        expect(first.activated.map((a) => a.tile.special).sort()).toEqual([ 'col', 'row' ]);
        // Весь ряд 2 и вся колонка 1 (место, куда ушла первая линия).
        expect(first.cleared.filter((c) => c.pos.row === 2)).toHaveLength(5);
        expect(first.cleared.filter((c) => c.pos.col === 1)).toHaveLength(5);
        expectSettled(board);
    });

    it('две бомбы очищают всё поле', () =>
    {
        const board = boardFrom([
            [ 'B', 'B', 2, 3 ],
            [ 2, 3, 1, 4 ],
            [ 1, 4, 3, 1 ]
        ]);

        const result = board.trySwap({ row: 0, col: 0 }, { row: 0, col: 1 });

        expect(result.valid).toBe(true);
        if (!result.valid) return;

        expect(result.steps[0].cleared).toHaveLength(12);
    });

    it('каскады и перемешивание: после любого хода поле стабильно и играбельно', () =>
    {
        // Длинная «игра» случайными допустимыми ходами на разных зёрнах.
        for (let seed = 1; seed <= 20; seed++)
        {
            const rng = createSeededRng(seed * 31);
            const board = new Board({ cols: 7, rows: 8, colors: 5, rng });

            for (let turn = 0; turn < 40; turn++)
            {
                const hint = board.findHint();
                expect(hint).not.toBeNull();

                const result = board.trySwap(hint!.a, hint!.b);
                expect(result.valid).toBe(true);

                expectSettled(board);
                expect(hasAnyMove(board.grid)).toBe(true);
            }
        }
    });

    it('шаги каскада согласованы: каждая фишка на поле либо стояла там, либо упала, либо появилась', () =>
    {
        const board = new Board({ cols: 7, rows: 8, colors: 4, rng: createSeededRng(77) });

        for (let turn = 0; turn < 30; turn++)
        {
            // Снимок id -> позиция до хода.
            const before = new Map<number, string>();
            board.grid.forEach((t, p) => before.set(t!.id, `${p.row},${p.col}`));

            const hint = board.findHint()!;
            const result = board.trySwap(hint.a, hint.b);
            if (!result.valid) throw new Error('hint must be valid');

            // Проигрываем шаги на модели «id -> позиция», как это делает view.
            const where = new Map(before);

            // Обмен.
            const idAt = (key: string) => [ ...where.entries() ].find(([ , k ]) => k === key)?.[0];
            const idA = idAt(`${hint.a.row},${hint.a.col}`)!;
            const idB = idAt(`${hint.b.row},${hint.b.col}`)!;
            where.set(idA, `${hint.b.row},${hint.b.col}`);
            where.set(idB, `${hint.a.row},${hint.a.col}`);

            for (const step of result.steps)
            {
                for (const c of step.cleared)
                {
                    expect(where.get(c.tile.id)).toBe(`${c.pos.row},${c.pos.col}`);
                    where.delete(c.tile.id);
                }

                for (const c of step.created) where.set(c.tile.id, `${c.pos.row},${c.pos.col}`);

                for (const f of step.falls)
                {
                    expect(where.get(f.tile.id)).toBe(`${f.from.row},${f.from.col}`);
                    where.set(f.tile.id, `${f.to.row},${f.to.col}`);
                }

                for (const s of step.spawns) where.set(s.tile.id, `${s.to.row},${s.to.col}`);
            }

            if (result.shuffle)
            {
                for (const m of result.shuffle.moves) where.set(m.tile.id, `${m.to.row},${m.to.col}`);
            }

            // Итоговая модель совпадает с реальным полем.
            const actual = new Map<number, string>();
            board.grid.forEach((t: Tile | null, p) => actual.set(t!.id, `${p.row},${p.col}`));
            expect(where).toEqual(actual);
        }
    });
});
