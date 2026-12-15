import type { Ctx, HeroState, Mat, Outfit, P, Rig } from './heroKit';
import { capPts, ellPts, flat, hatY, headPts, m, MT, pathOf, paint, paw, rrPts, smooth, sparkle, sqHalf, starPts, TAU, tube } from './heroKit';

// Образы Лапкинса для новых миров (макет design-demos/worlds-a.html, «Яркий день»):
// пустыня, мороз, джунгли, космос — по 5 на мир. Жанровые архетипы с нашими приметами (лапка, листик мяты),
// без копий известных персонажей. Рисуются тем же набором, что образы воды и лавы (heroKit.ts).

type WorldOutfitId =
    | 'explorer' | 'cowboy' | 'racer' | 'sandboarder' | 'tourist'
    | 'skier' | 'polar' | 'hockey' | 'snowman' | 'fisher'
    | 'ranger' | 'botanist' | 'pilot' | 'scout' | 'bugcatcher'
    | 'cadet' | 'alien' | 'robot' | 'captain' | 'mechanic';

const C = {
    khaki: m('#E2B86C', '#F7DDA2', '#A87C34'),
    sand: m('#C99A55', '#E8C385', '#8E6428'),
    cream: m('#FFF1D2', '#FFFFFF', '#D8BC8A'),
    straw: m('#F2CF7A', '#FFF0B8', '#B88A2E'),
    leather: m('#9A5A2E', '#C98A56', '#5E3414'),
    denim: m('#4A7BC8', '#8CB4F0', '#2A4E8E'),
    red: m('#F0444E', '#FF8C92', '#AA1F33'),
    orange: m('#FF8A2E', '#FFC07A', '#C2560E'),
    blue: m('#2F7BE8', '#86B6FF', '#1A4FA8'),
    navy: m('#2A3A7A', '#5468B8', '#141E48'),
    ice: m('#DDF2FF', '#FFFFFF', '#93BCD8'),
    snow: m('#F6FBFF', '#FFFFFF', '#B8CDE0'),
    olive: m('#6F9A3A', '#A9CF6E', '#456522'),
    olive2: m('#8DAE4C', '#C2DE85', '#5A7A26'),
    green: m('#3FAF5A', '#8EE29E', '#22743A'),
    teal: m('#1FB6B0', '#7FE6E0', '#0E7A76'),
    yellow: m('#FFD23A', '#FFF0A0', '#C9961E'),
    lilac: m('#9C7BFF', '#CDBBFF', '#5E43C2'),
    suit: m('#F4F1FF', '#FFFFFF', '#B3AACF'),
    lime: m('#A8E03A', '#DAFF8A', '#6A9A1A'),
    silver: m('#C3CCD8', '#EEF3F8', '#7E8A9C'),
    gold: m('#FFC93A', '#FFF1B0', '#B97E0C'),
    pink: m('#FF7FB0', '#FFC2D8', '#C2407A'),
    brownFur: m('#8A5A34', '#B98656', '#5A3518'),
    tank: m('#5ED6FF', '#B9EEFF', '#1E8FC0'),
    visor: m('#7FE9FF', '#E2FBFF', '#2BAFD6'),
    goggle: m('#FFB13B', '#FFE29A', '#C46A12'),
    wood: m('#B07A44', '#D8A66E', '#704418')
} as const;

// ---------- общие детали ----------

/** Купол шапки над головой: полуэллипс от y0 вверх. */
function dome (c: Ctx, y0: number, rx: number, ry: number, M: Mat, th = 4): void
{
    const pts: P[] = [];

    for (let i = 0; i <= 30; i++)
    {
        const a = Math.PI + (i / 30) * Math.PI;
        pts.push([ Math.cos(a) * rx, y0 + Math.sin(a) * ry ]);
    }

    paint(c, pts, M, { th });
}

/** Шапка, натянутая на голову (обрезана по контуру головы) до линии cuffY; полоса отворота — по желанию. */
function cap (c: Ctx, R: Rig, hy: number, cuffY: number, M: Mat, cuff?: Mat): void
{
    const Hd = R.head;
    const top = hy - Hd.ry;
    c.save();
    c.clip(pathOf(headPts(hy)));
    paint(c, [ [ -Hd.rx - 6, top - 12 ], [ Hd.rx + 6, top - 12 ], [ Hd.rx + 6, cuffY ], [ -Hd.rx - 6, cuffY ] ], M, { th: 0 });

    if (cuff)
    {
        paint(c, [ [ -Hd.rx - 6, cuffY - 14 ], [ Hd.rx + 6, cuffY - 14 ], [ Hd.rx + 6, cuffY + 2 ], [ -Hd.rx - 6, cuffY + 2 ] ], cuff, { th: 0, nogloss: true });
    }

    c.restore();
}

/** Очки-«гогглы» на ремешке поперёк головы на высоте gy. */
function goggles (c: Ctx, R: Rig, hy: number, gy: number, lens: Mat, strap = '#22304A'): void
{
    const Hd = R.head;
    const half = sqHalf(Hd.rx, Hd.e, (gy - hy) / Hd.ry) + 1;
    flat(c, rrPts(-half, gy - 3, half * 2, 6, 3), strap);
    [ -1, 1 ].forEach((s) =>
    {
        paint(c, rrPts(s * 24 - 19, gy - 12, 38, 22, 10), lens, { th: 2 });
        c.strokeStyle = 'rgba(255,255,255,.85)';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(s * 24 - 10, gy - 6);
        c.lineTo(s * 24 - 2, gy - 6);
        c.stroke();
    });
}

/** Платок-треугольник на шее (поверх туловища). */
function neckerchief (c: Ctx, R: Rig, col: string, dots?: string): void
{
    const B = R.body;
    const y = B.y - B.ry;
    paint(c, [ [ -B.rx * 0.7, y - 2 ], [ B.rx * 0.7, y - 2 ], [ 0, y + B.ry * 0.95 ] ], m(col, '#FFFFFF', '#00000055'), { th: 2, nogloss: true });

    if (dots)
    {
        c.fillStyle = dots;
        [ [ -0.3, 0.15 ], [ 0.3, 0.15 ], [ 0, 0.45 ], [ -0.12, 0.2 ], [ 0.12, 0.62 ] ].forEach(([ x, k ]) =>
        {
            c.beginPath();
            c.arc(B.rx * x, y + B.ry * k, 2.2, 0, TAU);
            c.fill();
        });
    }
}

/** Пояс поперёк туловища. */
function belt (c: Ctx, R: Rig, k: number, col: string, h = 8): void
{
    const B = R.body;
    flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * k, B.rx * 2.4, h, 3), col);
}

/** Ботинки поверх ножек. */
function boots (c: Ctx, R: Rig, M: Mat): void
{
    const G = R.legs;
    [ -1, 1 ].forEach((s) => paint(c, rrPts(s * G.dx - G.rx, G.y + G.ry * 0.1, G.rx * 2, 10, 4), M, { th: 2 }));
}

function star (c: Ctx, x: number, y: number, r: number, M: Mat): void
{
    paint(c, starPts(x, y, r, r * 0.45, 0), M, { th: 1.5 });
}

// ---------- образы ----------

export const WORLD_OUTFIT_ART: Readonly<Record<WorldOutfitId, Outfit>> = {
    // ================= пустыня =================
    explorer: {
        body: C.khaki, legs: C.sand, sleeve: C.khaki, prop: 'scroll',
        deco (c, R)
        {
            const B = R.body;
            // Шейный платок и карманы жилета.
            flat(c, [ [ B.x - B.rx * 0.55, B.y - B.ry ], [ B.x + B.rx * 0.55, B.y - B.ry ], [ B.x, B.y - B.ry * 0.1 ] ], '#F0444E');
            flat(c, [ [ B.x - B.rx * 0.2, B.y - B.ry ], [ B.x + B.rx * 0.2, B.y - B.ry ], [ B.x, B.y - B.ry * 0.55 ] ], '#FF8C92', 0.7);
            [ -1, 1 ].forEach((s) =>
            {
                flat(c, rrPts(B.x + s * B.rx * 0.55 - 9, B.y + B.ry * 0.05, 18, 15, 3), '#A87C34', 0.55);
                flat(c, rrPts(B.x + s * B.rx * 0.55 - 9, B.y + B.ry * 0.05, 18, 5, 2), '#A87C34', 0.9);
            });
            belt(c, R, 0.62, '#7A5320');
        },
        // Пробковый шлем: широкие поля, купол, лента с лапкой.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 8;
            const rx = R.head.rx;
            paint(c, ellPts(0, y0 + 6, rx * 1.22, 13), C.cream, { th: 3 });
            dome(c, y0 + 4, rx * 0.8, R.head.ry * 0.8, C.cream);
            flat(c, rrPts(-rx * 0.8, y0 - 8, rx * 1.6, 10, 3), '#8E6428');
            paint(c, ellPts(0, y0 - R.head.ry * 0.78, 6, 4), C.cream, { th: 1 });
            paw(c, -rx * 0.4, y0 - 3, 5.5, '#FFF1D2');
        },
        leaf (R, hy) { return [ R.head.rx * 0.62, hatY(hy) - 2, 0.55 ]; }
    },
    cowboy: {
        body: C.red, legs: C.denim, sleeve: C.red,
        deco (c, R)
        {
            const B = R.body;
            // Клетка рубашки, кожаный жилет, звезда.
            c.strokeStyle = 'rgba(120,10,30,.35)';
            c.lineWidth = 3;

            for (let k = -1; k <= 1; k += 0.4)
            {
                c.beginPath();
                c.moveTo(B.x + B.rx * k, B.y - B.ry);
                c.lineTo(B.x + B.rx * k, B.y + B.ry);
                c.moveTo(B.x - B.rx * 1.2, B.y + B.ry * k);
                c.lineTo(B.x + B.rx * 1.2, B.y + B.ry * k);
                c.stroke();
            }

            flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 0.78, B.ry * 2, 6), '#9A5A2E');
            flat(c, rrPts(B.x + B.rx * 0.42, B.y - B.ry, B.rx * 0.78, B.ry * 2, 6), '#9A5A2E');
            star(c, B.x - B.rx * 0.62, B.y - B.ry * 0.25, 8, C.gold);
            belt(c, R, 0.6, '#5E3414');
            flat(c, rrPts(B.x - 7, B.y + B.ry * 0.58, 14, 11, 3), '#FFC93A');
        },
        front (c, R) { neckerchief(c, R, '#2F7BE8', '#FFFFFF'); },
        // Шляпа: поля загнуты вверх по краям, тулья с вмятиной.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 6;
            const rx = R.head.rx;
            paint(c, smooth([ [ -rx * 1.35, y0 - 14 ], [ -rx * 0.9, y0 + 4 ], [ 0, y0 + 10 ], [ rx * 0.9, y0 + 4 ], [ rx * 1.35, y0 - 14 ],
                [ rx * 1.05, y0 - 2 ], [ 0, y0 - 2 ], [ -rx * 1.05, y0 - 2 ] ], 7), C.leather, { th: 3 });
            paint(c, smooth([ [ -rx * 0.62, y0 ], [ -rx * 0.6, y0 - 30 ], [ -rx * 0.3, y0 - 38 ], [ 0, y0 - 30 ], [ rx * 0.3, y0 - 38 ], [ rx * 0.6, y0 - 30 ], [ rx * 0.62, y0 ] ], 7), C.leather);
            flat(c, rrPts(-rx * 0.62, y0 - 10, rx * 1.24, 8, 2), '#5E3414');
            paw(c, 0, y0 - 20, 6, '#FFE0B8');
        },
        leaf (R, hy) { return [ R.head.rx * 0.5, hatY(hy) - 4, 0.5 ]; },
        // Лассо: петля верёвки.
        propDraw (c, x, y)
        {
            const rope = m('#E2B86C', '#FFF0C0', '#9A7230');
            tube(c, ellPts(x + 6, y - 26, 16, 12, -0.3, 40), 4, rope, true);
            tube(c, [ [ x, y + 4 ], [ x - 4, y + 22 ], [ x - 18, y + 34 ] ], 4, rope);
        }
    },
    racer: {
        body: C.suit, legs: C.suit, sleeve: C.red, glove: m('#2A2D3A', '#565B70', '#111219'),
        deco (c, R)
        {
            const B = R.body;
            // Гоночный комбинезон: красная полоса, номер-кружок, клетчатый пояс.
            flat(c, rrPts(B.x - 9, B.y - B.ry, 18, B.ry * 2, 3), '#F0444E');
            paint(c, ellPts(B.x + B.rx * 0.55, B.y - B.ry * 0.25, 11, 11), C.cream, { th: 1, nogloss: true });
            c.fillStyle = '#0B2E33';
            c.font = 'bold 14px sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText('7', B.x + B.rx * 0.55, B.y - B.ry * 0.23);

            for (let i = 0; i < 12; i++)
            {
                c.fillStyle = i % 2 ? '#0B2E33' : '#FFFFFF';
                c.fillRect(B.x - B.rx * 1.2 + i * 9, B.y + B.ry * 0.5, 9, 5);
                c.fillStyle = i % 2 ? '#FFFFFF' : '#0B2E33';
                c.fillRect(B.x - B.rx * 1.2 + i * 9, B.y + B.ry * 0.5 + 5, 9, 5);
            }
        },
        feet (c, R) { boots(c, R, MT.boot); },
        // Открытый шлем с белой полосой и очки на лбу.
        head (c, R, hy)
        {
            cap(c, R, hy, hy - R.head.ry * 0.38, C.red);
            c.save();
            c.clip(pathOf(headPts(hy)));
            flat(c, rrPts(-8, hy - R.head.ry - 10, 16, R.head.ry * 0.7, 4), '#FFFFFF', 0.9);
            c.restore();
            goggles(c, R, hy, hy - R.head.ry * 0.45, m('#7FE9FF', '#E2FBFF', '#2BAFD6'));
        },
        leaf (R, hy) { return [ R.head.rx * 0.7, hatY(hy) - 2, 0.7 ]; },
        // Клетчатый флажок.
        propDraw (c, x, y)
        {
            tube(c, [ [ x, y + 8 ], [ x + 4, y - 52 ] ], 4, MT.grey);

            for (let r = 0; r < 3; r++)
            {
                for (let q = 0; q < 4; q++)
                {
                    c.fillStyle = (r + q) % 2 ? '#0B2E33' : '#FFFFFF';
                    c.fillRect(x + 6 + q * 8, y - 52 + r * 8 + Math.sin(q) * 2, 8, 8);
                }
            }
        }
    },
    sandboarder: {
        body: C.yellow, legs: C.teal, sleeve: C.yellow,
        // Доска для песка за спиной.
        back (c)
        {
            c.save();
            c.translate(-60, -66);
            c.rotate(-0.3);
            paint(c, rrPts(-15, -58, 30, 116, 15), C.orange, { th: 3 });
            flat(c, rrPts(-4, -50, 8, 100, 4), '#FFFFFF', 0.7);
            c.restore();
        },
        deco (c, R)
        {
            const B = R.body;
            // Футболка с солнышком.
            paint(c, ellPts(B.x, B.y - B.ry * 0.15, 10, 10), C.orange, { th: 1, nogloss: true });

            for (let i = 0; i < 8; i++)
            {
                const a = (i / 8) * TAU;
                flat(c, capPts(B.x + Math.cos(a) * 13, B.y - B.ry * 0.15 + Math.sin(a) * 13, B.x + Math.cos(a) * 18, B.y - B.ry * 0.15 + Math.sin(a) * 18, 2), '#FF8A2E');
            }
        },
        // Кепка козырьком назад и солнечные очки на ней.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 12;
            cap(c, R, hy, y0, C.green);
            paint(c, smooth([ [ R.head.rx * 0.3, y0 - 6 ], [ R.head.rx * 1.25, y0 - 2 ], [ R.head.rx * 1.2, y0 + 7 ], [ R.head.rx * 0.3, y0 + 4 ] ], 5), C.green, { th: 2 });
            goggles(c, R, hy, y0 - 14, m('#2A2D3A', '#565B70', '#111219'), '#1E6B30');
        },
        leaf (R, hy) { return [ -R.head.rx * 0.6, hatY(hy) - 2, -0.6 ]; }
    },
    tourist: {
        body: C.teal, legs: C.khaki, sleeve: C.teal,
        deco (c, R)
        {
            const B = R.body;
            // Гавайская рубашка: цветы.
            [ [ -0.6, -0.4 ], [ 0.5, -0.6 ], [ -0.2, 0.3 ], [ 0.6, 0.4 ], [ 0.1, -0.2 ] ].forEach(([ x, y ], i) =>
            {
                const cx = B.x + B.rx * x;
                const cy = B.y + B.ry * y;
                c.fillStyle = i % 2 ? '#FFC93A' : '#FF7FB0';

                for (let k = 0; k < 5; k++)
                {
                    const a = (k / 5) * TAU;
                    c.beginPath();
                    c.arc(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 3.4, 0, TAU);
                    c.fill();
                }

                c.fillStyle = '#FFFFFF';
                c.beginPath();
                c.arc(cx, cy, 2.2, 0, TAU);
                c.fill();
            });
        },
        // Фотоаппарат на ремешке.
        front (c, R)
        {
            const B = R.body;
            c.strokeStyle = '#2A2D3A';
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(-B.rx * 0.5, B.y - B.ry);
            c.lineTo(-8, B.y - 4);
            c.moveTo(B.rx * 0.5, B.y - B.ry);
            c.lineTo(8, B.y - 4);
            c.stroke();
            paint(c, rrPts(-16, B.y - 10, 32, 22, 5), MT.black, { th: 2 });
            paint(c, ellPts(0, B.y + 1, 7, 7), MT.grey, { th: 1 });
            flat(c, ellPts(0, B.y + 1, 4, 4), '#7FE9FF');
        },
        // Соломенная панама с лентой.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 8;
            const rx = R.head.rx;
            paint(c, ellPts(0, y0 + 6, rx * 1.28, 14), C.straw, { th: 3 });
            dome(c, y0 + 4, rx * 0.74, R.head.ry * 0.66, C.straw);
            flat(c, rrPts(-rx * 0.74, y0 - 8, rx * 1.48, 9, 3), '#FF7FB0');
        },
        leaf (R, hy) { return [ R.head.rx * 0.55, hatY(hy) - 4, 0.5 ]; },
        // Стакан лимонада с трубочкой.
        propDraw (c, x, y)
        {
            paint(c, [ [ x - 9, y - 30 ], [ x + 9, y - 30 ], [ x + 7, y ], [ x - 7, y ] ], m('#FFE27A', '#FFF6C8', '#C9961E'), { th: 2 });
            flat(c, rrPts(x - 9, y - 32, 18, 5, 2), '#FFFFFF', 0.8);
            tube(c, [ [ x + 2, y - 30 ], [ x + 6, y - 46 ], [ x + 14, y - 50 ] ], 3, C.pink);
        }
    },

    // ================= мороз =================
    skier: {
        body: C.red, legs: C.blue, sleeve: C.red, glove: C.blue,
        deco (c, R)
        {
            const B = R.body;
            // Дутая куртка: строчка, молния.
            c.strokeStyle = 'rgba(120,10,30,.35)';
            c.lineWidth = 2.5;
            [ -0.35, 0.15, 0.62 ].forEach((k) =>
            {
                c.beginPath();
                c.moveTo(B.x - B.rx * 1.2, B.y + B.ry * k);
                c.quadraticCurveTo(B.x, B.y + B.ry * k + 5, B.x + B.rx * 1.2, B.y + B.ry * k);
                c.stroke();
            });
            flat(c, rrPts(B.x - 2.5, B.y - B.ry, 5, B.ry * 2, 2), '#FFFFFF', 0.8);
        },
        // Шарф в мятную полоску со свисающим концом.
        front (c, R)
        {
            const B = R.body;
            const y = B.y - B.ry + 4;
            paint(c, rrPts(-B.rx * 0.95, y - 8, B.rx * 1.9, 16, 8), MT.mint, { th: 2 });
            paint(c, smooth([ [ B.rx * 0.2, y + 2 ], [ B.rx * 0.55, y + 4 ], [ B.rx * 0.62, y + 34 ], [ B.rx * 0.28, y + 36 ] ], 4), MT.mint, { th: 2 });
            c.fillStyle = '#FFFFFF';
            [ -0.6, -0.1, 0.4 ].forEach((k) => c.fillRect(B.rx * k, y - 7, 7, 14));
            c.fillRect(B.rx * 0.3, y + 18, B.rx * 0.3, 5);
        },
        // Вязаная шапка с помпоном и очками на отвороте.
        head (c, R, hy)
        {
            const Hd = R.head;
            const top = hy - Hd.ry;
            const cuff = hatY(hy) + 16;
            cap(c, R, hy, cuff, C.blue, C.ice);
            c.save();
            c.clip(pathOf(headPts(hy)));
            c.strokeStyle = 'rgba(15,45,110,.35)';
            c.lineWidth = 3;

            for (let x = -Hd.rx; x <= Hd.rx; x += 11)
            {
                c.beginPath();
                c.moveTo(x, top - 10);
                c.lineTo(x, cuff - 14);
                c.stroke();
            }

            c.restore();
            goggles(c, R, hy, cuff - 6, C.goggle);
            paint(c, ellPts(0, top - 14, 15, 14), C.ice, { th: 2 });
        },
        leaf (R, hy) { return [ -R.head.rx * 0.72, hatY(hy) - 4, -0.7 ]; }
    },
    polar: {
        body: C.orange, legs: C.navy, sleeve: C.orange, glove: C.navy,
        deco (c, R)
        {
            const B = R.body;
            // Парка: светоотражающая полоса, карманы.
            flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * 0.05, B.rx * 2.4, 7, 2), '#E6F0F8', 0.9);
            [ -1, 1 ].forEach((s) => flat(c, rrPts(B.x + s * B.rx * 0.5 - 9, B.y + B.ry * 0.35, 18, 13, 3), '#C2560E', 0.6));
            flat(c, rrPts(B.x - 2, B.y - B.ry, 4, B.ry * 2, 2), '#C2560E', 0.8);
        },
        feet (c, R) { boots(c, R, C.brownFur); },
        // Капюшон с меховой опушкой вокруг лица (уши спрятаны).
        head (c, R, hy)
        {
            const Hd = R.head;
            dome(c, hy - Hd.ry * 0.15, Hd.rx * 1.08, Hd.ry * 1.12, C.orange, 3);
            // Опушка: пушистые кружки по дуге над лбом и по щекам.
            const fur = m('#FFF6E8', '#FFFFFF', '#D8C4A8');

            for (let i = 0; i <= 16; i++)
            {
                const a = Math.PI * (1.02 + (i / 16) * 0.96);
                const x = Math.cos(a) * Hd.rx * 0.98;
                const y = hy - 4 + Math.sin(a) * Hd.ry * 0.86;
                paint(c, ellPts(x, y, 9, 8), fur, { th: 1, nogloss: true });
            }
        },
        leaf (R, hy) { return [ R.head.rx * 0.2, hy - R.head.ry * 1.18, 0.3 ]; }
    },
    hockey: {
        body: C.blue, legs: C.navy, sleeve: C.blue, glove: m('#2A2D3A', '#565B70', '#111219'),
        deco (c, R)
        {
            const B = R.body;
            // Майка: белые полосы и номер.
            [ -0.65, 0.35 ].forEach((k) => flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * k, B.rx * 2.4, 7, 2), '#FFFFFF', 0.9));
            c.fillStyle = '#FFFFFF';
            c.font = 'bold 20px sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText('9', B.x, B.y - B.ry * 0.1);
        },
        feet (c, R)
        {
            const G = R.legs;
            // Коньки с лезвиями.
            [ -1, 1 ].forEach((s) =>
            {
                paint(c, rrPts(s * G.dx - G.rx, G.y + G.ry * 0.05, G.rx * 2, 10, 4), MT.black, { th: 2 });
                flat(c, rrPts(s * G.dx - G.rx + 2, G.y + G.ry * 0.05 + 12, G.rx * 2 - 4, 3, 1.5), '#C9D3DE');
            });
        },
        // Шлем-купол с полосой.
        head (c, R, hy)
        {
            cap(c, R, hy, hy - R.head.ry * 0.42, C.blue);
            c.save();
            c.clip(pathOf(headPts(hy)));
            flat(c, rrPts(-R.head.rx - 4, hy - R.head.ry * 0.52, R.head.rx * 2 + 8, 7, 2), '#FFFFFF', 0.9);
            c.restore();
        },
        leaf (R, hy) { return [ R.head.rx * 0.62, hatY(hy) - 4, 0.6 ]; },
        // Клюшка и шайба.
        propDraw (c, x, y)
        {
            tube(c, [ [ x - 2, y - 40 ], [ x + 6, y + 30 ] ], 5, C.wood);
            tube(c, [ [ x + 6, y + 30 ], [ x + 26, y + 34 ] ], 7, MT.black);
            paint(c, ellPts(x + 38, y + 36, 8, 4), MT.black, { th: 2 });
        }
    },
    snowman: {
        body: C.snow, legs: C.snow, sleeve: C.snow, glove: C.leather,
        deco (c, R)
        {
            const B = R.body;
            // Угольки-пуговицы.
            [ -0.5, 0, 0.5 ].forEach((k) =>
            {
                c.fillStyle = '#2A2D3A';
                c.beginPath();
                c.arc(B.x, B.y + B.ry * k, 4.5, 0, TAU);
                c.fill();
            });
        },
        front (c, R)
        {
            const B = R.body;
            const y = B.y - B.ry + 4;
            paint(c, rrPts(-B.rx * 0.95, y - 8, B.rx * 1.9, 15, 7), C.red, { th: 2 });
            paint(c, smooth([ [ -B.rx * 0.55, y + 2 ], [ -B.rx * 0.25, y + 4 ], [ -B.rx * 0.3, y + 32 ], [ -B.rx * 0.62, y + 30 ] ], 4), C.red, { th: 2 });
        },
        // Ведёрко вместо шляпы.
        head (c, _R, hy)
        {
            const y0 = hatY(hy) + 6;
            c.save();
            c.translate(0, y0);
            c.rotate(-0.12);
            paint(c, [ [ -34, 4 ], [ 34, 4 ], [ 26, -40 ], [ -26, -40 ] ], m('#2F8CFF', '#8CC0FF', '#1A55C4'), { th: 3 });
            flat(c, rrPts(-36, -2, 72, 8, 3), '#1A55C4');
            c.strokeStyle = '#9AA8B8';
            c.lineWidth = 3;
            c.beginPath();
            c.arc(0, -10, 34, Math.PI * 1.1, Math.PI * 1.9);
            c.stroke();
            c.restore();
        },
        leaf (R, hy) { return [ R.head.rx * 0.62, hatY(hy) - 2, 0.6 ]; }
    },
    fisher: {
        body: C.green, legs: C.navy, sleeve: C.green, glove: C.red,
        deco (c, R)
        {
            const B = R.body;
            // Вязаный свитер: «ёлочки» на кокетке.
            flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 2.4, B.ry * 0.55, 4), '#FFF3DA', 0.95);
            c.strokeStyle = '#E8384F';
            c.lineWidth = 2.5;

            for (let x = -B.rx; x <= B.rx; x += 12)
            {
                c.beginPath();
                c.moveTo(B.x + x - 4, B.y - B.ry + 12);
                c.lineTo(B.x + x, B.y - B.ry + 6);
                c.lineTo(B.x + x + 4, B.y - B.ry + 12);
                c.stroke();
            }
        },
        feet (c, R) { boots(c, R, MT.boot); },
        // Шапка-ушанка: мех по краю и опущенные «уши».
        head (c, R, hy)
        {
            const Hd = R.head;
            const cuff = hatY(hy) + 18;
            cap(c, R, hy, cuff, C.leather, C.brownFur);
            [ -1, 1 ].forEach((s) => paint(c, rrPts(s * (Hd.rx * 0.86) - 12, cuff - 8, 24, 40, 10), C.brownFur, { th: 2 }));
            paint(c, ellPts(0, hy - Hd.ry - 4, 11, 7), C.brownFur, { th: 1 });
        },
        leaf (R, hy) { return [ R.head.rx * 0.55, hatY(hy) - 4, 0.5 ]; },
        // Удочка с рыбкой.
        propDraw (c, x, y, state)
        {
            tube(c, [ [ x - 2, y + 10 ], [ x + 30, y - 62 ] ], 4, C.wood);
            c.strokeStyle = 'rgba(40,40,60,.6)';
            c.lineWidth = 1.4;
            c.beginPath();
            c.moveTo(x + 30, y - 62);
            c.lineTo(x + 40, y - 20);
            c.stroke();
            const fy = state === 'saved' ? y - 30 : y - 16;
            paint(c, ellPts(x + 40, fy, 9, 5), m('#FF8A3D', '#FFC08A', '#C2560E'), { th: 1 });
            flat(c, [ [ x + 48, fy ], [ x + 55, fy - 5 ], [ x + 55, fy + 5 ] ], '#FF8A3D');
        }
    },

    // ================= джунгли =================
    ranger: {
        body: C.olive2, legs: C.khaki, sleeve: C.olive2,
        deco (c, R)
        {
            const B = R.body;
            // Жилет и ремешок бинокля.
            flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 0.75, B.ry * 2, 6), '#456522');
            flat(c, rrPts(B.x + B.rx * 0.45, B.y - B.ry, B.rx * 0.75, B.ry * 2, 6), '#456522');
            c.strokeStyle = '#5A3518';
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(B.x - B.rx * 0.5, B.y - B.ry);
            c.lineTo(B.x + 2, B.y - B.ry * 0.05);
            c.lineTo(B.x + B.rx * 0.5, B.y - B.ry);
            c.stroke();
        },
        // Бинокль на груди.
        front (c, R)
        {
            const B = R.body;
            const y = B.y - B.ry * 0.05;
            [ -1, 1 ].forEach((s) =>
            {
                paint(c, rrPts(s * 8 - 7, y - 8, 14, 20, 5), MT.black, { th: 2 });
                flat(c, ellPts(s * 8, y + 10, 5.5, 3), '#7CF0C4', 0.9);
            });
            paint(c, rrPts(-4, y - 4, 8, 8, 2), MT.grey, { th: 1, nogloss: true });
        },
        // Панама с загнутым полем и лентой.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 8;
            const rx = R.head.rx;
            paint(c, smooth([ [ -rx * 1.24, y0 + 8 ], [ -rx * 0.6, y0 + 14 ], [ rx * 0.6, y0 + 12 ], [ rx * 1.06, y0 + 2 ], [ rx * 1.12, y0 - 26 ],
                [ rx * 0.86, y0 - 12 ], [ 0, y0 - 2 ], [ -rx * 1.0, y0 - 2 ] ], 7), C.olive, { th: 3 });
            paint(c, smooth([ [ -rx * 0.7, y0 + 2 ], [ -rx * 0.62, y0 - 30 ], [ 0, y0 - 40 ], [ rx * 0.62, y0 - 30 ], [ rx * 0.7, y0 + 2 ] ], 7), C.olive);
            flat(c, rrPts(-rx * 0.7, y0 - 10, rx * 1.4, 9, 2), '#E2B86C');
            paw(c, rx * 0.92, y0 - 14, 5, '#FFF1D2');
        },
        leaf (R, hy) { return [ -R.head.rx * 0.45, hatY(hy) - 2, -0.5 ]; }
    },
    botanist: {
        body: C.cream, legs: C.khaki, sleeve: C.cream,
        deco (c, R)
        {
            const B = R.body;
            // Зелёный фартук с карманом и росток в кармане.
            flat(c, rrPts(B.x - B.rx * 0.72, B.y - B.ry * 0.7, B.rx * 1.44, B.ry * 1.8, 8), '#3FAF5A');
            flat(c, rrPts(B.x - B.rx * 0.4, B.y + B.ry * 0.15, B.rx * 0.8, B.ry * 0.5, 4), '#22743A', 0.7);
            c.strokeStyle = '#22743A';
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(B.x - B.rx * 0.72, B.y - B.ry * 0.6);
            c.lineTo(B.x - B.rx * 0.3, B.y - B.ry);
            c.moveTo(B.x + B.rx * 0.72, B.y - B.ry * 0.6);
            c.lineTo(B.x + B.rx * 0.3, B.y - B.ry);
            c.stroke();
        },
        // Соломенная шляпа с цветком.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 8;
            const rx = R.head.rx;
            paint(c, ellPts(0, y0 + 6, rx * 1.3, 14), C.straw, { th: 3 });
            dome(c, y0 + 4, rx * 0.72, R.head.ry * 0.62, C.straw);
            flat(c, rrPts(-rx * 0.72, y0 - 8, rx * 1.44, 8, 3), '#3FAF5A');
            const fx = -rx * 0.5;
            const fy = y0 - 10;
            c.fillStyle = '#FF7FB0';

            for (let k = 0; k < 5; k++)
            {
                const a = (k / 5) * TAU;
                c.beginPath();
                c.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 5, 0, TAU);
                c.fill();
            }

            c.fillStyle = '#FFE27A';
            c.beginPath();
            c.arc(fx, fy, 3.6, 0, TAU);
            c.fill();
        },
        leaf (R, hy) { return [ R.head.rx * 0.5, hatY(hy) - 4, 0.5 ]; },
        // Лейка.
        propDraw (c, x, y, state)
        {
            const can = m('#2F8CFF', '#8CC0FF', '#1A55C4');
            paint(c, rrPts(x - 12, y - 28, 24, 26, 6), can, { th: 2 });
            tube(c, [ [ x + 10, y - 16 ], [ x + 26, y - 32 ] ], 5, can);
            tube(c, ellPts(x, y - 32, 9, 7, 0, 30), 3, can, true);

            if (state === 'saved')
            {
                c.fillStyle = 'rgba(95,214,240,.9)';
                [ 0, 1, 2 ].forEach((i) =>
                {
                    c.beginPath();
                    c.arc(x + 30 + i * 4, y - 30 + i * 8, 2.4, 0, TAU);
                    c.fill();
                });
            }
        }
    },
    pilot: {
        body: C.leather, legs: C.khaki, sleeve: C.leather,
        deco (c, R)
        {
            const B = R.body;
            // Куртка с меховым воротником и молнией.
            flat(c, rrPts(B.x - 2, B.y - B.ry, 4, B.ry * 2, 2), '#5E3414');
            [ -1, 1 ].forEach((s) => flat(c, rrPts(B.x + s * B.rx * 0.5 - 9, B.y + B.ry * 0.2, 18, 12, 3), '#5E3414', 0.5));
        },
        front (c, R)
        {
            const B = R.body;
            const y = B.y - B.ry;
            const fur = m('#FFF3DA', '#FFFFFF', '#D8BC8A');
            paint(c, rrPts(-B.rx * 0.9, y - 6, B.rx * 1.8, 14, 7), fur, { th: 1, nogloss: true });
            // Белый шарф развевается.
            paint(c, smooth([ [ B.rx * 0.4, y + 2 ], [ B.rx * 1.2, y - 6 ], [ B.rx * 1.9, y + 2 ], [ B.rx * 1.5, y + 10 ], [ B.rx * 0.6, y + 10 ] ], 5), C.cream, { th: 2 });
        },
        // Лётный шлем с очками на лбу и ремешками.
        head (c, R, hy)
        {
            const Hd = R.head;
            cap(c, R, hy, hatY(hy) + 22, C.leather);
            [ -1, 1 ].forEach((s) => paint(c, rrPts(s * (Hd.rx * 0.84) - 11, hatY(hy) + 8, 22, 34, 9), C.leather, { th: 2 }));
            goggles(c, R, hy, hatY(hy) + 14, C.goggle, '#5E3414');
        },
        leaf (R, hy) { return [ R.head.rx * 0.4, hy - R.head.ry * 1.1, 0.4 ]; }
    },
    scout: {
        body: C.khaki, legs: C.olive, sleeve: C.khaki,
        deco (c, R)
        {
            const B = R.body;
            // Значки-нашивки.
            [ [ -0.55, -0.2, '#FF7FB0' ], [ -0.55, 0.3, '#2F8CFF' ], [ 0.55, -0.2, '#FFC93A' ], [ 0.55, 0.3, '#3BDDB0' ] ].forEach(([ x, y, col ]) =>
            {
                c.fillStyle = '#A87C34';
                c.beginPath();
                c.arc(B.x + B.rx * (x as number), B.y + B.ry * (y as number), 7, 0, TAU);
                c.fill();
                c.fillStyle = col as string;
                c.beginPath();
                c.arc(B.x + B.rx * (x as number), B.y + B.ry * (y as number), 5, 0, TAU);
                c.fill();
            });
            belt(c, R, 0.62, '#456522');
        },
        front (c, R) { neckerchief(c, R, '#FFC93A'); },
        // Кепка с козырьком вперёд и лапкой.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 14;
            cap(c, R, hy, y0, C.olive);
            paint(c, smooth([ [ -R.head.rx * 0.7, y0 - 3 ], [ R.head.rx * 0.7, y0 - 3 ], [ R.head.rx * 0.8, y0 + 8 ], [ 0, y0 + 13 ], [ -R.head.rx * 0.8, y0 + 8 ] ], 5), C.olive, { th: 2 });
            paw(c, 0, y0 - 18, 7, '#FFE27A');
        },
        leaf (R, hy) { return [ R.head.rx * 0.7, hatY(hy) - 2, 0.7 ]; },
        // Компас.
        propDraw (c, x, y)
        {
            paint(c, ellPts(x + 4, y - 16, 14, 14), C.gold, { th: 2 });
            flat(c, ellPts(x + 4, y - 16, 10, 10), '#FFF3DA');
            flat(c, [ [ x + 4, y - 25 ], [ x + 7, y - 16 ], [ x + 4, y - 7 ], [ x + 1, y - 16 ] ], '#E8384F');
        }
    },
    bugcatcher: {
        body: C.yellow, legs: C.green, sleeve: C.yellow,
        deco (c, R)
        {
            const B = R.body;
            // Полоски футболки.
            [ -0.55, -0.05, 0.45 ].forEach((k) => flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * k, B.rx * 2.4, 8, 2), '#3FAF5A', 0.85));
        },
        // Баночка со светлячком на поясе.
        front (c, R)
        {
            const B = R.body;
            const x = -B.rx * 0.7;
            const y = B.y + B.ry * 0.35;
            c.save();
            c.globalAlpha = 0.55;
            paint(c, rrPts(x - 9, y - 10, 18, 20, 5), m('#CFF6FF', '#FFFFFF', '#7AB6CC'), { th: 1 });
            c.restore();
            flat(c, rrPts(x - 10, y - 13, 20, 5, 2), '#B97E0C');
            sparkle(c, x, y, 5, '#FFF07A');
        },
        // Панамка с антеннками-пружинками.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 10;
            const rx = R.head.rx;
            paint(c, ellPts(0, y0 + 6, rx * 1.15, 11), C.green, { th: 3 });
            dome(c, y0 + 4, rx * 0.76, R.head.ry * 0.66, C.green);
            [ -1, 1 ].forEach((s) =>
            {
                tube(c, [ [ s * 16, y0 - 28 ], [ s * 24, y0 - 46 ], [ s * 30, y0 - 54 ] ], 3, MT.black);
                paint(c, ellPts(s * 31, y0 - 57, 6, 6), C.red, { th: 1 });
            });
        },
        leaf (R, hy) { return [ R.head.rx * 0.62, hatY(hy), 0.6 ]; },
        // Сачок.
        propDraw (c, x, y)
        {
            tube(c, [ [ x - 4, y + 16 ], [ x + 14, y - 46 ] ], 4, C.wood);
            tube(c, ellPts(x + 18, y - 62, 15, 11, 0.3, 40), 3, MT.grey, true);
            c.save();
            c.globalAlpha = 0.5;
            flat(c, smooth([ [ x + 4, y - 64 ], [ x + 32, y - 58 ], [ x + 26, y - 34 ], [ x + 16, y - 30 ] ], 5), '#FFFFFF');
            c.restore();
        }
    },

    // ================= космос =================
    cadet: {
        body: C.suit, legs: C.suit, sleeve: C.suit, glove: C.lilac,
        // Маленькие баллоны с воздухом за плечами.
        back (c, R)
        {
            const B = R.body;
            [ -1, 1 ].forEach((s) => paint(c, rrPts(s * B.rx * 0.78 - 9, B.y - B.ry * 1.45, 18, B.ry * 0.9, 8), C.tank));
        },
        deco (c, R)
        {
            const B = R.body;
            flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 2.4, B.ry * 0.5, 4), '#9C7BFF');
            star(c, B.x, B.y - B.ry * 0.05, 13, C.gold);
            paw(c, B.x, B.y - B.ry * 0.02, 5, '#5E43C2');
            belt(c, R, 0.55, '#5E43C2');
        },
        feet (c, R) { boots(c, R, C.lilac); },
        // Ободок-гарнитура с антенной-звёздочкой и поднятый на лоб визор.
        head (c, R, hy)
        {
            const Hd = R.head;
            const vy = hy - Hd.ry * 0.5;
            const half = sqHalf(Hd.rx, Hd.e, (vy - hy) / Hd.ry) + 2;
            c.save();
            c.globalAlpha = 0.75;
            paint(c, rrPts(-half, vy - 11, half * 2, 20, 9), C.visor, { th: 2 });
            c.restore();
            c.strokeStyle = 'rgba(255,255,255,.9)';
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(-half + 12, vy - 5);
            c.lineTo(-half + 30, vy - 5);
            c.stroke();
            const ex = Hd.rx * 0.96;
            const ey = hy + 6;
            paint(c, ellPts(ex, ey, 10, 13), C.lilac, { th: 2 });
            tube(c, [ [ ex - 2, ey + 10 ], [ ex - 14, ey + 26 ], [ ex - 34, ey + 30 ] ], 3.5, MT.grey);
            paint(c, ellPts(ex - 36, ey + 30, 5, 4), MT.black, { th: 1 });
            tube(c, [ [ ex - 2, ey - 12 ], [ ex + 6, hy - Hd.ry - 14 ] ], 3, MT.grey);
            star(c, ex + 7, hy - Hd.ry - 20, 10, C.gold);
            sparkle(c, ex + 22, hy - Hd.ry - 30, 4, '#FFFFFF');
        }
    },
    alien: {
        body: C.lime, legs: C.lime, sleeve: C.lime, glove: C.silver,
        deco (c, R)
        {
            const B = R.body;
            // Костюм пришельца: серебряный пояс, спирали.
            belt(c, R, 0.45, '#C3CCD8', 10);
            c.strokeStyle = 'rgba(70,110,20,.55)';
            c.lineWidth = 2.5;
            [ -0.5, 0.5 ].forEach((k) =>
            {
                c.beginPath();

                for (let a = 0; a < TAU * 1.5; a += 0.3)
                {
                    c.lineTo(B.x + B.rx * k + Math.cos(a) * a * 1.4, B.y - B.ry * 0.3 + Math.sin(a) * a * 1.4);
                }

                c.stroke();
            });
        },
        feet (c, R) { boots(c, R, C.silver); },
        // Ободок с антеннами-шариками (светятся).
        head (c, R, hy)
        {
            const Hd = R.head;
            const by = hy - Hd.ry * 0.78;
            const half = sqHalf(Hd.rx, Hd.e, (by - hy) / Hd.ry) + 2;
            paint(c, rrPts(-half, by - 5, half * 2, 10, 5), C.silver, { th: 2 });
            [ -1, 1 ].forEach((s) =>
            {
                tube(c, [ [ s * 26, by - 2 ], [ s * 34, by - 30 ], [ s * 44, by - 46 ] ], 3.5, C.silver);
                c.save();
                c.globalAlpha = 0.35;
                flat(c, ellPts(s * 45, by - 50, 14, 14), '#FF7FD0');
                c.restore();
                paint(c, ellPts(s * 45, by - 50, 8, 8), C.pink, { th: 1 });
            });
        },
        leaf (R, hy) { return [ 0, hy - R.head.ry * 1.06, 0 ]; }
    },
    robot: {
        body: C.silver, legs: C.silver, sleeve: C.silver, glove: m('#9AA8B8', '#C9D3DE', '#66768A'),
        deco (c, R)
        {
            const B = R.body;
            // Панель с лампочками и шкалой.
            paint(c, rrPts(B.x - B.rx * 0.6, B.y - B.ry * 0.7, B.rx * 1.2, B.ry * 1.1, 6), m('#2A3A5A', '#4A5A80', '#141E30'), { th: 1, nogloss: true });
            [ [ -0.35, '#FF4D5E' ], [ 0, '#FFC93A' ], [ 0.35, '#3BDDB0' ] ].forEach(([ k, col ]) =>
            {
                c.fillStyle = col as string;
                c.beginPath();
                c.arc(B.x + B.rx * (k as number), B.y - B.ry * 0.4, 4.2, 0, TAU);
                c.fill();
            });
            flat(c, rrPts(B.x - B.rx * 0.45, B.y - B.ry * 0.05, B.rx * 0.9, 6, 3), '#7FE9FF');
            c.fillStyle = '#7E8A9C';
            [ [ -1, -1 ], [ 1, -1 ], [ -1, 1 ], [ 1, 1 ] ].forEach(([ sx, sy ]) =>
            {
                c.beginPath();
                c.arc(B.x + sx * B.rx * 0.85, B.y + sy * B.ry * 0.6, 3, 0, TAU);
                c.fill();
            });
        },
        feet (c, R) { boots(c, R, m('#7E8A9C', '#C3CCD8', '#4A5466')); },
        // «Болты» на висках и антенна с лампочкой.
        head (c, R, hy)
        {
            const Hd = R.head;
            [ -1, 1 ].forEach((s) =>
            {
                paint(c, rrPts(s * (Hd.rx + 4) - 9, hy - 14, 18, 26, 6), C.silver, { th: 2 });
                flat(c, ellPts(s * (Hd.rx + 4), hy - 1, 4, 4), '#7E8A9C');
            });
            tube(c, [ [ 26, hy - Hd.ry + 4 ], [ 30, hy - Hd.ry - 26 ] ], 3.5, C.silver);
            c.save();
            c.globalAlpha = 0.35;
            flat(c, ellPts(31, hy - Hd.ry - 31, 12, 12), '#FF4D5E');
            c.restore();
            paint(c, ellPts(31, hy - Hd.ry - 31, 7, 7), C.red, { th: 1 });
        }
    },
    captain: {
        body: C.navy, legs: C.navy, sleeve: C.navy, glove: m('#F2F6FA', '#FFFFFF', '#A9B8C8'),
        deco (c, R)
        {
            const B = R.body;
            // Китель: золотые пуговицы, эполеты, звезда.
            [ -1, 1 ].forEach((s) =>
            {
                [ -0.5, 0, 0.5 ].forEach((k) =>
                {
                    c.fillStyle = '#FFC93A';
                    c.beginPath();
                    c.arc(B.x + s * 10, B.y + B.ry * k, 3.2, 0, TAU);
                    c.fill();
                });
            });
            star(c, B.x + B.rx * 0.6, B.y - B.ry * 0.45, 8, C.gold);
            flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * 0.75, B.rx * 2.4, 6, 2), '#FFC93A');
        },
        back (c, R)
        {
            const S = R.sh;
            [ -1, 1 ].forEach((s) => paint(c, rrPts(s * S.x - 14, S.y - 9, 28, 10, 4), C.gold, { th: 2 }));
        },
        feet (c, R) { boots(c, R, MT.boot); },
        // Фуражка с золотой лентой и звездой.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 10;
            const rx = R.head.rx;
            paint(c, smooth([ [ -rx * 0.68, y0 + 2 ], [ -rx * 0.95, y0 - 22 ], [ 0, y0 - 34 ], [ rx * 0.95, y0 - 22 ], [ rx * 0.68, y0 + 2 ] ], 7), C.navy, { th: 3 });
            flat(c, rrPts(-rx * 0.68, y0 - 8, rx * 1.36, 9, 3), '#FFC93A');
            paint(c, smooth([ [ -rx * 0.6, y0 ], [ rx * 0.6, y0 ], [ rx * 0.7, y0 + 9 ], [ 0, y0 + 14 ], [ -rx * 0.7, y0 + 9 ] ], 5), MT.black, { th: 2 });
            star(c, 0, y0 - 20, 9, C.gold);
        },
        leaf (R, hy) { return [ R.head.rx * 0.72, hatY(hy) - 2, 0.7 ]; }
    },
    mechanic: {
        body: C.orange, legs: C.orange, sleeve: C.orange, glove: MT.grey,
        deco (c, R)
        {
            const B = R.body;
            // Комбинезон: лямки, карман с ключом, пятнышко масла.
            [ -1, 1 ].forEach((s) => flat(c, rrPts(B.x + s * B.rx * 0.45 - 5, B.y - B.ry, 10, B.ry * 0.8, 3), '#C2560E'));
            flat(c, rrPts(B.x - B.rx * 0.45, B.y - B.ry * 0.2, B.rx * 0.9, B.ry * 0.6, 4), '#C2560E', 0.7);
            flat(c, ellPts(B.x + B.rx * 0.55, B.y + B.ry * 0.5, 6, 4), '#2A2D3A', 0.6);
            paw(c, B.x, B.y + B.ry * 0.08, 6, '#FFF3DA');
        },
        feet (c, R) { boots(c, R, MT.boot); },
        // Бандана и очки-гогглы.
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 18;
            cap(c, R, hy, y0, m('#2F7BE8', '#86B6FF', '#1A4FA8'));
            c.save();
            c.clip(pathOf(headPts(hy)));
            c.fillStyle = 'rgba(255,255,255,.8)';

            for (let x = -R.head.rx; x < R.head.rx; x += 16)
            {
                c.beginPath();
                c.arc(x, y0 - 18, 2.2, 0, TAU);
                c.fill();
            }

            c.restore();
            const kx = -R.head.rx * 0.95;
            paint(c, smooth([ [ kx, y0 - 8 ], [ kx - 22, y0 - 2 ], [ kx - 18, y0 + 10 ], [ kx + 2, y0 + 2 ] ], 5), m('#2F7BE8', '#86B6FF', '#1A4FA8'), { th: 2 });
            goggles(c, R, hy, y0 - 2, C.goggle);
        },
        leaf (R, hy) { return [ R.head.rx * 0.45, hy - R.head.ry * 1.06, 0.4 ]; },
        // Гаечный ключ.
        propDraw (c, x, y, state: HeroState)
        {
            c.save();
            c.translate(x + 4, y - 10);
            c.rotate(state === 'saved' ? -0.2 : -0.6);
            paint(c, rrPts(-4, -6, 8, 36, 3), MT.grey, { th: 2 });
            paint(c, smooth([ [ -11, -6 ], [ -11, -22 ], [ -4, -26 ], [ -4, -16 ], [ 4, -16 ], [ 4, -26 ], [ 11, -22 ], [ 11, -6 ] ], 3), MT.grey, { th: 2 });
            c.restore();
        }
    }
};
