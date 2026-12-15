import { describe, expect, it } from 'vitest';
import type { TourFacts } from '../../src/core';
import { Board, FEATURES, findCollectMove, findMatches, ledTip, newPlaces, nextLead, seenTip, tourOnOpen } from '../../src/core';

const NEW: TourFacts = { completed: 0, balance: 0, lost: false, modeChanged: false, dressed: false, upgraded: false, shopped: false };
const none = (): boolean => false;

describe('обучение и новинки', () =>
{
    it('первый запуск: ведём только к «Играть», наклеек нет', () =>
    {
        expect(nextLead(NEW, none)).toBe('start');
        expect(newPlaces(NEW, none)).toEqual([]);
    });

    it('новинки идут по одной и по порядку, каждая — один раз', () =>
    {
        const tips = new Set<string>();
        const has = (t: string): boolean => tips.has(t);
        const facts = { ...NEW, completed: 8, balance: 20, lost: true };
        const order: string[] = [];

        for (let id = nextLead(facts, has); id; id = nextLead(facts, has))
        {
            order.push(id);
            tips.add(ledTip(id));
        }

        expect(order).toEqual([ 'mode', 'hero', 'talents', 'shop', 'social' ]);
        // Пропустил — наклейки остались, пока сам не зайдёт.
        expect(newPlaces(facts, has)).toEqual([ 'hero', 'talents', 'shop', 'social' ]);
        tips.add(seenTip('hero'));
        expect(newPlaces(facts, has)).not.toContain('hero');
        expect(tourOnOpen('hero', facts, has)).toBeNull();
    });

    it('вкладку открыли раньше срока — рассказываем сразу', () =>
    {
        expect(tourOnOpen('shop', NEW, none)).toBe('shop');
    });

    it('чем игрок уже пользовался, про то не рассказываем', () =>
    {
        const facts = { ...NEW, completed: 40, balance: 50, lost: true, modeChanged: true, dressed: true, upgraded: true, shopped: true };
        expect(nextLead(facts, none)).toBe('social');
        expect(newPlaces(facts, none)).toEqual([ 'social' ]);
    });

    it('номера новинок не повторяются', () =>
    {
        expect(new Set(FEATURES.map((x) => x.id)).size).toBe(FEATURES.length);
    });

    it('ход для урока правда собирает три фишки нужного цвета', () =>
    {
        let found = 0;

        for (let i = 0; i < 60; i++)
        {
            const { grid } = new Board({ cols: 7, rows: 8, colors: 4, rng: Math.random });
            const m = findCollectMove(grid, 1);

            if (m)
            {
                found++;
                expect(m.cells.length).toBeGreaterThanOrEqual(4);
                grid.swap(m.from, m.to);
                expect(findMatches(grid).some((g) => g.color === 1)).toBe(true);
            }
        }

        expect(found).toBeGreaterThan(30);
    });
});
