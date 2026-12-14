import { describe, expect, it } from 'vitest';
import {
    chapterAtY, decorOf, levelY, MAP, MAP_WIDTH, MapLayout, pathX, rubberBand, seamY, stepScroll, uOfY, worldOfChapter, yOfU
} from '../src/game/view/map/layout';

describe('раскладка карты уровней', () =>
{
    it('уровни идут вверх, между главами — добавка', () =>
    {
        expect(levelY(1)).toBe(0);
        expect(levelY(2)).toBeCloseTo(-MAP.step);
        // 5 → 6: шаг + промежуток главы.
        expect(levelY(5) - levelY(6)).toBeCloseTo(MAP.step + MAP.gap);

        for (let n = 1; n < 500; n++)
        {
            expect(levelY(n + 1)).toBeLessThan(levelY(n));
        }
    });

    it('uOfY — обратная к yOfU', () =>
    {
        for (const u of [ -1, 0.3, 1, 2.5, 5.5, 6, 17.25, 123.4, 2001 ])
        {
            expect(uOfY(yOfU(u))).toBeCloseTo(u, 4);
        }
    });

    it('глава по высоте совпадает с главой уровня; шов — между главами', () =>
    {
        for (let n = 1; n <= 60; n++)
        {
            expect(chapterAtY(levelY(n))).toBe(Math.floor((n - 1) / 5) + 1);
        }

        expect(chapterAtY(seamY(1) + 1)).toBe(1);
        expect(chapterAtY(seamY(1) - 1)).toBe(2);
        expect(worldOfChapter(1)).toBe('water');
        expect(worldOfChapter(2)).toBe('lava');
    });

    it('дорожка остаётся на карте', () =>
    {
        for (let u = -2; u < 300; u += 0.37)
        {
            expect(pathX(u)).toBeGreaterThan(80);
            expect(pathX(u)).toBeLessThan(MAP_WIDTH - 80);
        }
    });

    it('карта видна до главы текущего уровня + 2; куски глав стыкуются без щелей', () =>
    {
        const layout = new MapLayout(23);
        expect(layout.maxChapter).toBe(7);
        expect(layout.lastLevel).toBe(35);
        expect(layout.top).toBeLessThan(levelY(35));

        for (let c = 2; c <= layout.maxChapter; c++)
        {
            expect(layout.chapterBottom(c)).toBe(layout.chapterTop(c - 1));
        }

        const { min, max } = layout.scrollBounds(1558);
        expect(min).toBe(layout.top);
        expect(max).toBe(layout.bottom - 1558);
    });

    it('декор главы одинаков при каждом открытии и лежит по краям, не на дорожке', () =>
    {
        const layout = new MapLayout(40);

        for (let c = 1; c <= layout.maxChapter; c++)
        {
            const a = decorOf(layout, c);
            expect(decorOf(layout, c)).toEqual(a);
            expect(a.length).toBeGreaterThan(2);

            for (const d of a)
            {
                expect(d.y).toBeLessThanOrEqual(layout.chapterBottom(c));
                expect(d.y).toBeGreaterThanOrEqual(layout.chapterTop(c));
                expect(Math.abs(d.x - pathX(uOfY(d.y)))).toBeGreaterThan(100);
            }
        }
    });
});

describe('прокрутка карты', () =>
{
    it('инерция затухает и останавливается', () =>
    {
        const s = { pos: 0, vel: 2 };
        let frames = 0;

        while (stepScroll(s, 16.7, -100000, 100000) && frames < 1000)
        {
            frames++;
        }

        expect(frames).toBeLessThan(400);
        expect(s.vel).toBe(0);
        expect(s.pos).toBeGreaterThan(100);
    });

    it('за краем пружина возвращает в пределы', () =>
    {
        const s = { pos: -150, vel: -1 };
        let frames = 0;

        while (stepScroll(s, 16.7, 0, 1000) && frames < 1000)
        {
            frames++;
        }

        expect(frames).toBeLessThan(200);
        expect(s.pos).toBe(0);
    });

    it('перетягивание за край упругое и ограниченное', () =>
    {
        expect(rubberBand(0)).toBe(0);
        expect(Math.abs(rubberBand(50))).toBeLessThan(50);
        expect(rubberBand(-5000)).toBeLessThan(0);
        expect(Math.abs(rubberBand(100000))).toBeLessThan(220);
    });
});
