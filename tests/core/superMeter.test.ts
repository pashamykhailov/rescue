import { describe, expect, it } from 'vitest';
import { Board } from '../../src/core/Board';
import type { CascadeStep, PlacedTile } from '../../src/core/Board';
import { Grid } from '../../src/core/Grid';
import { hasMatches } from '../../src/core/matches';
import { createSeededRng } from '../../src/core/rng';
import { SUPER_METER_RULE, superChargeForStep, SuperMeter } from '../../src/core/superMeter';
import type { SpecialKind } from '../../src/core/types';

const boardFrom = (layout: (number | string)[][], colors = 5, seed = 1) =>
    new Board({ cols: layout[0].length, rows: layout.length, colors, rng: createSeededRng(seed), grid: Grid.fromLayout(layout) });

let nextId = 1;
const placed = (color: number, special: SpecialKind = 'none'): PlacedTile =>
    ({ tile: { id: nextId++, color, special }, pos: { row: 0, col: 0 } });

const step = (cleared: PlacedTile[], created = 0): CascadeStep => ({
    cleared,
    activated: [],
    created: Array.from({ length: created }, () => placed(0, 'row')),
    falls: [],
    spawns: []
});

describe('superChargeForStep', () =>
{
    it('+1 за фишку целевого цвета, другие цвета и бомба не считаются', () =>
    {
        const s = step([ placed(2), placed(2), placed(2), placed(1), placed(-1, 'colorBomb') ]);
        expect(superChargeForStep(s, 0, 2)).toBe(3);
    });

    it('+2 за каждую созданную спецфишку', () =>
    {
        expect(superChargeForStep(step([ placed(1), placed(1), placed(1), placed(1) ], 1), 0, 2)).toBe(2);
    });

    it('+1 за шаг каскада начиная со второго', () =>
    {
        const s = step([ placed(1), placed(1), placed(1) ]);
        expect(superChargeForStep(s, 0, 2)).toBe(0);
        expect(superChargeForStep(s, 1, 2)).toBe(1);
        expect(superChargeForStep(s, 4, 2)).toBe(1);
    });

    it('линейная фишка целевого цвета считается как целевая', () =>
    {
        expect(superChargeForStep(step([ placed(3, 'row'), placed(3, 'col') ]), 0, 3)).toBe(2);
    });
});

describe('SuperMeter', () =>
{
    const rule = { ...SUPER_METER_RULE, capacity: 10 };

    it('копит заряд и сообщает о заполнении один раз', () =>
    {
        const m = new SuperMeter(rule);
        expect(m.add(4)).toBe(false);
        expect(m.fraction).toBeCloseTo(0.4);
        expect(m.add(6)).toBe(true);
        expect(m.full).toBe(true);
        expect(m.add(3)).toBe(false);
    });

    it('не растёт, пока полная, и не переполняется', () =>
    {
        const m = new SuperMeter(rule);
        m.add(25);
        expect(m.charge).toBe(10);
        m.add(5);
        expect(m.charge).toBe(10);
    });

    it('consume: только при полной шкале, обнуляет заряд', () =>
    {
        const m = new SuperMeter(rule);
        m.add(7);
        expect(m.consume()).toBe(false);
        expect(m.charge).toBe(7);
        m.add(3);
        expect(m.consume()).toBe(true);
        expect(m.charge).toBe(0);
        expect(m.full).toBe(false);
    });

    it('addStep считает шаг каскада по правилу', () =>
    {
        const m = new SuperMeter(rule);
        m.addStep(step([ placed(2), placed(2), placed(2) ], 1), 1, 2);
        expect(m.charge).toBe(3 + 2 + 1);
    });

    it('новая шкала (новый уровень) начинается с нуля', () =>
    {
        expect(new SuperMeter().charge).toBe(0);
        expect(new SuperMeter().rule.capacity).toBeGreaterThan(0);
    });
});

describe('Board.clearColor (молния по цвету)', () =>
{
    it('убирает все фишки выбранного цвета первым шагом, поле успокаивается', () =>
    {
        const board = boardFrom([
            [ 0, 1, 2, 3 ],
            [ 2, 3, 0, 1 ],
            [ 0, 1, 2, 3 ],
            [ 3, 2, 1, 0 ]
        ]);

        const r = board.clearColor(0);

        expect(r.struck).toHaveLength(4);
        expect(r.steps.length).toBeGreaterThan(0);
        const first = r.steps[0];
        expect(first.cleared).toHaveLength(4);
        expect(first.cleared.every((c) => c.tile.color === 0)).toBe(true);
        expect(first.spawns).toHaveLength(4);
        expect(hasMatches(board.grid)).toBe(false);
        board.grid.forEach((t) => expect(t).not.toBeNull());
    });

    it('линейная спецфишка этого цвета срабатывает и чистит свой ряд', () =>
    {
        const board = boardFrom([
            [ 1, 2, 3, 1 ],
            [ 'R0', 3, 1, 2 ],
            [ 2, 1, 2, 3 ]
        ]);

        const r = board.clearColor(0);
        const first = r.steps[0];

        expect(first.activated).toHaveLength(1);
        expect(first.activated[0].tile.special).toBe('row');
        // Весь ряд 1 (4 фишки): линия + 3 соседа.
        expect(first.cleared).toHaveLength(4);
        expect(first.cleared.every((c) => c.pos.row === 1)).toBe(true);
    });

    it('цветная бомба не задевается', () =>
    {
        const board = boardFrom([
            [ 0, 1, 2, 3 ],
            [ 'B', 3, 0, 1 ],
            [ 2, 1, 2, 3 ]
        ]);

        const r = board.clearColor(0);

        expect(r.steps[0].cleared.some((c) => c.tile.special === 'colorBomb')).toBe(false);
        expect(r.steps[0].cleared).toHaveLength(2);
    });

    it('нет фишек цвета — поле не меняется', () =>
    {
        const layout = [
            [ 1, 2, 3 ],
            [ 2, 3, 1 ],
            [ 3, 1, 2 ]
        ];
        const board = boardFrom(layout);
        const r = board.clearColor(4);

        expect(r.struck).toHaveLength(0);
        expect(r.steps).toHaveLength(0);
        expect(board.grid.toLayout()).toEqual(layout);
    });
});
