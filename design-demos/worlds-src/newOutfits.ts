/* Новые образы Лапкинса для макетов миров (пустыня, мороз, джунгли, космос).
   Пишутся в том же стиле, что heroArt.ts, чтобы после выбора перенести их в игру почти как есть. */
type P = [ number, number ];

export function NEW_OUTFITS (MT: any, H: any): Record<string, any>
{
    const { m, paint, flat, tube, smooth, rrPts, ellPts, capPts, starPts, sparkle, paw, pathOf, headPts, hatY, sqHalf, TAU } = H;
    const khaki = m('#E2B86C', '#F7DDA2', '#A87C34');
    const sand = m('#C99A55', '#E8C385', '#8E6428');
    const cream = m('#FFF1D2', '#FFFFFF', '#D8BC8A');
    const red = m('#F0444E', '#FF8C92', '#AA1F33');
    const blue = m('#2F7BE8', '#86B6FF', '#1A4FA8');
    const ice = m('#DDF2FF', '#FFFFFF', '#93BCD8');
    const olive = m('#6F9A3A', '#A9CF6E', '#456522');
    const olive2 = m('#8DAE4C', '#C2DE85', '#5A7A26');
    const lilac = m('#9C7BFF', '#CDBBFF', '#5E43C2');
    const suit = m('#F4F1FF', '#FFFFFF', '#B3AACF');

    return {
        // ---------- пустыня: исследователь ----------
        explorer: {
            body: khaki, legs: sand, sleeve: khaki, prop: 'scroll',
            deco (c: any, R: any)
            {
                const B = R.body;
                // Шейный платок треугольником и карманы жилета.
                flat(c, [ [ B.x - B.rx * 0.55, B.y - B.ry ], [ B.x + B.rx * 0.55, B.y - B.ry ], [ B.x, B.y - B.ry * 0.1 ] ], '#F0444E');
                flat(c, [ [ B.x - B.rx * 0.2, B.y - B.ry ], [ B.x + B.rx * 0.2, B.y - B.ry ], [ B.x, B.y - B.ry * 0.55 ] ], '#FF8C92', 0.7);
                [ -1, 1 ].forEach((s) =>
                {
                    flat(c, rrPts(B.x + s * B.rx * 0.55 - 9, B.y + B.ry * 0.05, 18, 15, 3), '#A87C34', 0.55);
                    flat(c, rrPts(B.x + s * B.rx * 0.55 - 9, B.y + B.ry * 0.05, 18, 5, 2), '#A87C34', 0.9);
                });
                flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.62, B.rx * 2.2, 8, 3), '#7A5320');
            },
            // Пробковый шлем: широкие поля, купол, лента с лапкой.
            head (c: any, R: any, hy: number)
            {
                const y0 = hatY(hy) + 8;
                const rx = R.head.rx;
                paint(c, ellPts(0, y0 + 6, rx * 1.22, 13), cream, { th: 3 });
                const dome: P[] = [];

                for (let i = 0; i <= 30; i++)
                {
                    const a = Math.PI + i / 30 * Math.PI;
                    dome.push([ Math.cos(a) * rx * 0.8, y0 + 4 + Math.sin(a) * R.head.ry * 0.8 ]);
                }

                paint(c, dome, cream);
                flat(c, rrPts(-rx * 0.8, y0 - 8, rx * 1.6, 10, 3), '#8E6428');
                paint(c, ellPts(0, y0 - R.head.ry * 0.78, 6, 4), cream, { th: 1 });
                paw(c, -rx * 0.4, y0 - 3, 5.5, '#FFF1D2');
            },
            leaf (R: any, hy: number) { return [ R.head.rx * 0.62, hatY(hy) - 2, 0.55 ]; }
        },

        // ---------- мороз: лыжник ----------
        skier: {
            body: red, legs: blue, sleeve: red, glove: blue,
            deco (c: any, R: any)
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
            front (c: any, R: any)
            {
                const B = R.body;
                const y = B.y - B.ry + 4;
                const scarf = m('#3BDDB0', '#A8F3DC', '#1BA584');
                paint(c, rrPts(-B.rx * 0.95, y - 8, B.rx * 1.9, 16, 8), scarf, { th: 2 });
                paint(c, smooth([ [ B.rx * 0.2, y + 2 ], [ B.rx * 0.55, y + 4 ], [ B.rx * 0.62, y + 34 ], [ B.rx * 0.28, y + 36 ] ], 4), scarf, { th: 2 });
                c.fillStyle = '#FFFFFF';
                [ -0.6, -0.1, 0.4 ].forEach((k) => c.fillRect(B.rx * k, y - 7, 7, 14));
                c.fillRect(B.rx * 0.3, y + 18, B.rx * 0.3, 5);
            },
            // Вязаная шапка с помпоном и очками на лбу.
            head (c: any, R: any, hy: number)
            {
                const Hd = R.head;
                const top = hy - Hd.ry;
                const cuff = hatY(hy) + 16;
                c.save();
                c.clip(pathOf(headPts(hy)));
                paint(c, [ [ -Hd.rx - 6, top - 12 ], [ Hd.rx + 6, top - 12 ], [ Hd.rx + 6, cuff ], [ -Hd.rx - 6, cuff ] ], blue, { th: 0 });
                c.strokeStyle = 'rgba(15,45,110,.35)';
                c.lineWidth = 3;

                for (let x = -Hd.rx; x <= Hd.rx; x += 11)
                {
                    c.beginPath();
                    c.moveTo(x, top - 10);
                    c.lineTo(x, cuff - 14);
                    c.stroke();
                }

                paint(c, [ [ -Hd.rx - 6, cuff - 14 ], [ Hd.rx + 6, cuff - 14 ], [ Hd.rx + 6, cuff + 2 ], [ -Hd.rx - 6, cuff + 2 ] ], ice, { th: 0, nogloss: true });
                c.restore();
                // Очки поверх отворота.
                const gy = cuff - 6;
                flat(c, rrPts(-Hd.rx * 0.98, gy - 3, Hd.rx * 1.96, 6, 3), '#22304A');
                [ -1, 1 ].forEach((s) =>
                {
                    paint(c, rrPts(s * 24 - 19, gy - 12, 38, 22, 10), m('#FFB13B', '#FFE29A', '#C46A12'), { th: 2 });
                    c.strokeStyle = 'rgba(255,255,255,.85)';
                    c.lineWidth = 3;
                    c.beginPath();
                    c.moveTo(s * 24 - 10, gy - 6);
                    c.lineTo(s * 24 - 2, gy - 6);
                    c.stroke();
                });
                paint(c, ellPts(0, top - 14, 15, 14), ice, { th: 2 });
            },
            leaf (R: any, hy: number) { return [ -R.head.rx * 0.72, hatY(hy) - 4, -0.7 ]; }
        },

        // ---------- джунгли: рейнджер ----------
        ranger: {
            body: olive2, legs: khaki, sleeve: olive2,
            deco (c: any, R: any)
            {
                const B = R.body;
                // Жилет с карманами, ремень бинокля.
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
            front (c: any, R: any)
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
            head (c: any, R: any, hy: number)
            {
                const y0 = hatY(hy) + 8;
                const rx = R.head.rx;
                // Поле: правая сторона загнута вверх.
                paint(c, smooth([ [ -rx * 1.24, y0 + 8 ], [ -rx * 0.6, y0 + 14 ], [ rx * 0.6, y0 + 12 ], [ rx * 1.06, y0 + 2 ], [ rx * 1.12, y0 - 26 ],
                    [ rx * 0.86, y0 - 12 ], [ 0, y0 - 2 ], [ -rx * 1.0, y0 - 2 ] ], 7), olive, { th: 3 });
                paint(c, smooth([ [ -rx * 0.7, y0 + 2 ], [ -rx * 0.62, y0 - 30 ], [ 0, y0 - 40 ], [ rx * 0.62, y0 - 30 ], [ rx * 0.7, y0 + 2 ] ], 7), olive);
                flat(c, rrPts(-rx * 0.7, y0 - 10, rx * 1.4, 9, 2), '#E2B86C');
                paw(c, rx * 0.92, y0 - 14, 5, '#FFF1D2');
            },
            leaf (R: any, hy: number) { return [ -R.head.rx * 0.45, hatY(hy) - 2, -0.5 ]; }
        },

        // ---------- космос: звёздный кадет ----------
        cadet: {
            body: suit, legs: suit, sleeve: suit, glove: lilac,
            back (c: any, R: any)
            {
                const B = R.body;
                // Маленький баллон с воздухом за спиной.
                [ -1, 1 ].forEach((s) => paint(c, rrPts(s * B.rx * 0.78 - 9, B.y - B.ry * 1.45, 18, B.ry * 0.9, 8), m('#5ED6FF', '#B9EEFF', '#1E8FC0')));
            },
            deco (c: any, R: any)
            {
                const B = R.body;
                flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 2.4, B.ry * 0.5, 4), '#9C7BFF');
                paint(c, starPts(B.x, B.y - B.ry * 0.05, 13, 6, 0), MT.gold, { th: 2 });
                paw(c, B.x, B.y - B.ry * 0.02, 5, '#5E43C2');
                flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.55, B.rx * 2.2, 8, 3), '#5E43C2');
            },
            feet (c: any, R: any)
            {
                const G = R.legs;
                [ -1, 1 ].forEach((s) => paint(c, rrPts(s * G.dx - G.rx, G.y + G.ry * 0.1, G.rx * 2, 10, 4), lilac, { th: 2 }));
            },
            // Ободок-гарнитура с антенной-звёздочкой и поднятый на лоб козырёк-визор.
            head (c: any, R: any, hy: number)
            {
                const Hd = R.head;
                const vy = hy - Hd.ry * 0.5;
                const half = sqHalf(Hd.rx, Hd.e, (vy - hy) / Hd.ry) + 2;
                c.save();
                c.globalAlpha = 0.75;
                paint(c, rrPts(-half, vy - 11, half * 2, 20, 9), m('#7FE9FF', '#E2FBFF', '#2BAFD6'), { th: 2 });
                c.restore();
                c.strokeStyle = 'rgba(255,255,255,.9)';
                c.lineWidth = 3;
                c.beginPath();
                c.moveTo(-half + 12, vy - 5);
                c.lineTo(-half + 30, vy - 5);
                c.stroke();
                // Наушник и микрофон.
                const ex = Hd.rx * 0.96;
                const ey = hy + 6;
                paint(c, ellPts(ex, ey, 10, 13), lilac, { th: 2 });
                tube(c, [ [ ex - 2, ey + 10 ], [ ex - 14, ey + 26 ], [ ex - 34, ey + 30 ] ], 3.5, MT.grey);
                paint(c, ellPts(ex - 36, ey + 30, 5, 4), MT.black, { th: 1 });
                // Антенна.
                tube(c, [ [ ex - 2, ey - 12 ], [ ex + 6, hy - Hd.ry - 14 ] ], 3, MT.grey);
                paint(c, starPts(ex + 7, hy - Hd.ry - 20, 10, 4.5, 0.2), MT.gold, { th: 1 });
                sparkle(c, ex + 22, hy - Hd.ry - 30, 4, '#FFFFFF');
            }
        }
    };
}

export const NEW_PROPS = {};
