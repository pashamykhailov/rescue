import type { HeroLook, HeroOutfit } from '../../core/level';
import { HERO_ART } from '../../config/gameConfig';
import type { Ctx, HeroState, Outfit, P, PropKind, Rig } from './heroKit';
import { TAU, lerp, m, ellPts, sqHalf, capPts, rrPts, smooth, leafPts, heartPts, starPts, qPts, pathOf, paint, tube, flat, paw, sparkle, RIG, headPts, bodyPts, hatY, MT, PINK_IN, LEAF_STEM, LEAF_A, LEAF_B } from './heroKit';
import { WORLD_OUTFIT_ART } from './heroWorlds';

// Герой — мишка Лапкинс (Pawix), утверждённый вариант «Б2 · Милый мишка» из design-demos/bears-b2.html.
// Рисунок перенесён из макета почти без изменений; мордочка крупнее, чем в макете (в комнате ~190 px лоб пустовал).
// Рисуется кодом в Canvas 2D один раз на текстуру (образ × состояние). «Живые» движения (дыхание, моргание,
// подскоки, дрожь, пот) делает HeroView поверх готовых текстур.
// Координаты рисунка — «единицы мишки»: x = 0 — середина, y = 0 — ступни, вверх — отрицательные y.
// Образы — жанровые архетипы с нашими эмблемами (лапка, листик мяты), не копии чужих персонажей.

export type { HeroState } from './heroKit';
export { HERO_LINES, heartPts } from './heroKit';

export const OUTFITS: Readonly<Record<HeroOutfit, Outfit>> = {
    ...WORLD_OUTFIT_ART,
    // ---------- вода ----------
    diver: {
        body: MT.wet, legs: MT.wet, sleeve: MT.wet,
        back (c, R)
        {
            const B = R.body;
            [ -1, 1 ].forEach((s) => tube(c, [ [ s * B.rx * 0.45, B.y - B.ry * 0.7 ], [ s * B.rx * 0.45, B.y + B.ry * 0.2 ] ], 20, MT.coral));
        },
        deco (c, R)
        {
            const B = R.body;
            flat(c, rrPts(B.x - B.rx * 1.1, B.y - B.ry * 0.05, B.rx * 2.2, B.ry * 0.24, 4), '#0F4A50', 0.9);
            c.strokeStyle = 'rgba(11,46,51,.55)';
            c.lineWidth = 2.5;
            c.beginPath();
            c.moveTo(B.x, B.y - B.ry);
            c.lineTo(B.x, B.y - B.ry * 0.1);
            c.stroke();
        },
        feet (c, R)
        {
            const G = R.legs;
            [ -1, 1 ].forEach((s) => paint(c, smooth([ [ s * G.dx - 13, G.y - 3 ], [ s * G.dx + 13, G.y - 3 ], [ s * G.dx + s * 30, G.y + 12 ],
                [ s * G.dx - 16 + s * 6, G.y + 14 ] ], 6), MT.coral, { th: 3 }));
        },
        // Маска поднята на лоб — лицо читается.
        head (c, R, hy)
        {
            const E = R.eye;
            const H = R.head;
            const ey = R.maskY + (hy - H.y);
            const w = Math.max((E.dx + E.rx) * 2 + 18, 86);
            const h = 22;
            const hw = sqHalf(H.rx, H.e, (ey - hy) / H.ry) + 1;
            c.fillStyle = 'rgba(15,74,80,.9)';
            c.fillRect(-hw, ey - 4, hw * 2, 8);
            const frame = rrPts(-w / 2, ey - h / 2, w, h, 10);
            flat(c, frame, '#BDEFFF', 0.45);
            tube(c, frame, 7, MT.coral, true);
            c.strokeStyle = 'rgba(255,255,255,.85)';
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(-w / 2 + 10, ey - h / 2 + 7);
            c.lineTo(-w / 2 + 22, ey - h / 2 + 7);
            c.stroke();
            const sx = w / 2 + 4;
            tube(c, [ [ sx - 8, ey + 6 ], [ sx + 2, ey + 6 ], [ sx + 7, ey - 14 ], [ sx + 5, ey - 34 ] ], 7, MT.wet);
            c.fillStyle = '#FF4D5E';
            c.beginPath();
            c.arc(sx + 5, ey - 36, 4.5, 0, TAU);
            c.fill();
        }
    },
    pirate: {
        body: MT.white, legs: MT.tri, sleeve: MT.white, prop: 'spyglass',
        deco (c, R)
        {
            const B = R.body;
            c.fillStyle = '#E8384F';

            for (let k = -1; k < 1.1; k += 0.32)
            {
                c.fillRect(B.x - B.rx * 1.2, B.y + B.ry * k, B.rx * 2.4, 6);
            }

            flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 0.62, B.ry * 2, 6), '#3A2238');
            flat(c, rrPts(B.x + B.rx * 0.58, B.y - B.ry, B.rx * 0.62, B.ry * 2, 6), '#3A2238');
            flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.28, B.rx * 2.2, 11, 4), '#FFB13B');
        },
        head (c, R, hy)
        {
            const E = R.eye;
            const ey = E.y + (hy - R.head.y);
            const y0 = hatY(hy) + 4;
            const rx = R.head.rx;
            // Повязка на одном глазу (второй глаз открыт — эмоция читается) и ремешок.
            c.strokeStyle = '#1C0E1B';
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(-rx * 0.98, ey - 16);
            c.lineTo(rx * 0.9, y0 + 8);
            c.stroke();
            paint(c, ellPts(-E.dx, ey + 1, E.rx + 6, E.ry + 4), MT.tri, { th: 0, nogloss: true });
            // Треуголка с золотой каймой и нашей лапкой.
            const hat = smooth([ [ -rx * 1.12, y0 + 2 ], [ -rx * 0.5, y0 - 30 ], [ 0, y0 - 40 ], [ rx * 0.5, y0 - 30 ], [ rx * 1.12, y0 + 2 ],
                [ rx * 0.5, y0 - 4 ], [ 0, y0 + 6 ], [ -rx * 0.5, y0 - 4 ] ], 7);
            paint(c, hat, MT.tri);
            c.strokeStyle = '#FFC93A';
            c.lineWidth = 3;
            c.beginPath();
            qPts([ -rx * 1.05, y0 ], [ 0, y0 + 10 ], [ rx * 1.05, y0 ], 12).forEach(([ x, y ], i) => (i ? c.lineTo(x, y - 4) : c.moveTo(x, y - 4)));
            c.stroke();
            paw(c, 0, y0 - 16, 8, '#FFF3DA');
        },
        leaf (R, hy) { return [ R.head.rx * 0.62, hatY(hy) - 18, 0.6 ]; }
    },
    astronaut: {
        body: MT.white, legs: MT.white, sleeve: MT.white, glove: MT.grey,
        back (c, R)
        {
            const B = R.body;
            paint(c, rrPts(B.x - B.rx * 1.05, B.y - B.ry * 1.05, B.rx * 2.1, B.ry * 1.6, 14), MT.grey);
        },
        deco (c, R)
        {
            const B = R.body;
            flat(c, rrPts(B.x - B.rx * 0.4, B.y - B.ry * 0.5, B.rx * 0.8, B.ry * 0.55, 6), '#D4DDE6');
            ([ [ '#FF4D5E', -0.2 ], [ '#3BDDB0', 0 ], [ '#FFC93A', 0.2 ] ] as const).forEach(([ col, k ]) =>
            {
                c.fillStyle = col;
                c.beginPath();
                c.arc(B.x + B.rx * k * 1.4, B.y - B.ry * 0.22, 3.6, 0, TAU);
                c.fill();
            });
            flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.4, B.rx * 2.2, 7, 3), '#3BDDB0');
        },
        feet (c, R)
        {
            const G = R.legs;
            [ -1, 1 ].forEach((s) => paint(c, rrPts(s * G.dx - G.rx, G.y + G.ry * 0.2, G.rx * 2, 9, 4), MT.grey, { th: 2 }));
        },
        // Прозрачный шлем-пузырь поверх головы.
        over (c, R, hy)
        {
            const H = R.head;
            const r = Math.max(H.rx, H.ry) * 1.24;
            const cy = hy + 2;
            tube(c, ellPts(0, cy + r * 0.84, r * 0.5, 7, 0, 40), 7, MT.grey, true);
            c.save();
            c.globalAlpha = 0.16;
            c.fillStyle = '#BFF2FF';
            c.beginPath();
            c.arc(0, cy, r, 0, TAU);
            c.fill();
            c.restore();
            c.lineWidth = 3.5;
            c.strokeStyle = 'rgba(255,255,255,.9)';
            c.beginPath();
            c.arc(0, cy, r, 0, TAU);
            c.stroke();
            c.strokeStyle = 'rgba(255,255,255,.85)';
            c.lineWidth = 6;
            c.lineCap = 'round';
            c.beginPath();
            c.arc(0, cy, r - 9, Math.PI * 1.08, Math.PI * 1.38);
            c.stroke();
            c.lineWidth = 3.5;
            c.beginPath();
            c.arc(0, cy, r - 9, Math.PI * 1.46, Math.PI * 1.52);
            c.stroke();
            tube(c, [ [ r * 0.55, cy - r * 0.8 ], [ r * 0.7, cy - r * 1.06 ] ], 3, MT.grey);
            c.fillStyle = '#FF4D5E';
            c.beginPath();
            c.arc(r * 0.72, cy - r * 1.1, 5, 0, TAU);
            c.fill();
        }
    },
    agent: {
        body: MT.black, legs: MT.black, sleeve: MT.black, prop: 'walkie',
        deco (c, R)
        {
            const B = R.body;
            const top = B.y - B.ry;
            flat(c, [ [ B.x - B.rx * 0.42, top ], [ B.x + B.rx * 0.42, top ], [ B.x, top + B.ry * 1.05 ] ], '#FFFFFF');
            flat(c, [ [ B.x - 5, top + 4 ], [ B.x + 5, top + 4 ], [ B.x + 7, top + B.ry * 0.7 ], [ B.x, top + B.ry * 0.9 ], [ B.x - 7, top + B.ry * 0.7 ] ], '#11131B');
            c.strokeStyle = 'rgba(255,255,255,.22)';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(B.x - B.rx * 0.42, top + 2);
            c.lineTo(B.x - 4, top + B.ry * 1.08);
            c.moveTo(B.x + B.rx * 0.42, top + 2);
            c.lineTo(B.x + 4, top + B.ry * 1.08);
            c.stroke();
        },
        // Тёмные очки; в панике сползают — видны глаза-«блюдца».
        head (c, R, hy, state)
        {
            const E = R.eye;
            const slip = state === 'panic' ? 11 : 0;
            const ey = E.y + (hy - R.head.y) + slip;
            const lw = Math.max(E.rx * 2 + 16, 31);
            const lh = Math.max(E.ry * 1.7 + 8, 21);
            const half = sqHalf(R.head.rx, R.head.e, (ey - hy) / R.head.ry);
            c.strokeStyle = '#10121A';
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(-half, ey - 2);
            c.lineTo(half, ey - 2);
            c.stroke();
            [ -1, 1 ].forEach((s) =>
            {
                const lens = smooth([ [ s * (E.dx - lw / 2), ey - lh / 2 ], [ s * (E.dx + lw / 2), ey - lh / 2 ], [ s * (E.dx + lw / 2 - 2), ey + lh * 0.2 ],
                    [ s * E.dx, ey + lh / 2 ], [ s * (E.dx - lw / 2 + 3), ey + lh * 0.25 ] ], 6);
                flat(c, lens, '#0E1018');
                c.save();
                c.clip(pathOf(lens));
                c.strokeStyle = 'rgba(255,255,255,.35)';
                c.lineWidth = 5;
                c.beginPath();
                c.moveTo(s * E.dx - 10, ey + 8);
                c.lineTo(s * E.dx + 4, ey - 12);
                c.stroke();
                c.restore();
            });
            // Наушник со шнуром.
            const ex = -R.head.rx * 0.9;
            const ey2 = hy + 10;
            c.fillStyle = '#10121A';
            c.beginPath();
            c.arc(ex, ey2, 5, 0, TAU);
            c.fill();
            c.strokeStyle = '#DCE6EE';
            c.lineWidth = 2;
            c.beginPath();

            for (let i = 0; i <= 20; i++)
            {
                const k = i / 20;
                c.lineTo(ex + 3 + Math.sin(k * 18) * 3, ey2 + 4 + k * 26);
            }

            c.stroke();
        }
    },
    superhero: {
        body: MT.hero, legs: MT.hero, sleeve: MT.hero, glove: MT.cape,
        // Плащ развевается в сторону — читается в силуэте; высокий воротник торчит из-за головы
        // (в комнате туловище часто под водой — образ узнаётся по маске и воротнику).
        back (c, R)
        {
            const B = R.body;
            const w = 3;
            [ -1, 1 ].forEach((s) => paint(c, smooth([ [ s * 30, -56 ], [ s * 62, -64 ], [ s * 86, -104 ], [ s * 70, -98 ], [ s * 40, -84 ] ], 6), MT.cape, { th: 3 }));
            paint(c, smooth([ [ -B.rx * 0.7, B.y - B.ry * 0.98 ], [ B.rx * 0.7, B.y - B.ry * 0.98 ], [ B.rx * 1.55 + w, B.y + B.ry * 0.2 ],
                [ B.rx * 1.95 + w * 1.4, B.y + B.ry * 0.95 ], [ B.rx * 0.6, B.y + B.ry * 1.2 ], [ -B.rx * 0.9, B.y + B.ry * 1.15 ],
                [ -B.rx * 1.4 - w * 0.5, B.y + B.ry * 0.55 ] ], 8), MT.cape);
        },
        // Своя эмблема: мятный щит с лапкой.
        deco (c, R)
        {
            const B = R.body;
            const ey = B.y - B.ry * 0.35;
            paint(c, smooth([ [ 0, ey - 17 ], [ 17, ey - 10 ], [ 14, ey + 8 ], [ 0, ey + 18 ], [ -14, ey + 8 ], [ -17, ey - 10 ] ], 5), MT.mint, { th: 2 });
            paw(c, 0, ey, 8.5, '#0B2E33');
            flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.32, B.rx * 2.2, 9, 3), '#FFC93A');
        },
        // Маска-«очки» под глазами.
        faceUnder (c, R, hy)
        {
            const E = R.eye;
            const ey = E.y + (hy - R.head.y);
            const ox = E.dx + E.rx + 13;
            paint(c, smooth([ [ -ox, ey - 3 ], [ -E.dx, ey - E.ry - 9 ], [ 0, ey - 7 ], [ E.dx, ey - E.ry - 9 ], [ ox, ey - 3 ],
                [ E.dx + 4, ey + E.ry + 7 ], [ 0, ey + 4 ], [ -E.dx - 4, ey + E.ry + 7 ] ], 6), MT.coral, { th: 2 });
        }
    },

    // ---------- лава ----------
    firefighter: {
        body: MT.fire, legs: MT.boot, sleeve: MT.fire, glove: MT.glove, prop: 'hose',
        deco (c, R)
        {
            const B = R.body;
            [ 0, 0.45 ].forEach((k) => flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * k, B.rx * 2.2, 8, 2), '#FFE27A'));
            [ 0, 0.45 ].forEach((k) => flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * k + 3, B.rx * 2.2, 2, 1), '#FFFFFF', 0.7));
            c.fillStyle = '#2A2D3A';
            [ -0.6, -0.3 ].forEach((k) => c.fillRect(B.x - 4, B.y + B.ry * k, 8, 5));
        },
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 6;
            const rx = R.head.rx;
            paint(c, ellPts(0, y0 + 10, rx * 1.1, 12), MT.fire, { th: 3 });
            const dome: P[] = [];

            for (let i = 0; i <= 30; i++)
            {
                const a = Math.PI + i / 30 * Math.PI;
                dome.push([ Math.cos(a) * rx * 0.8, y0 + 8 + Math.sin(a) * R.head.ry * 0.72 ]);
            }

            paint(c, dome, MT.fire);
            paint(c, capPts(0, y0 - R.head.ry * 0.62, 0, y0 + 2, 5), MT.fire, { th: 0, nogloss: true });
            flat(c, rrPts(rx * 0.5, y0 + 1, 18, 9, 3), '#2A2D3A');
            paint(c, smooth([ [ 0, y0 - 22 ], [ 13, y0 - 16 ], [ 12, y0 + 2 ], [ 0, y0 + 9 ], [ -12, y0 + 2 ], [ -13, y0 - 16 ] ], 5), MT.gold, { th: 2 });
            paw(c, 0, y0 - 8, 8, '#8A1E1A');
        },
        leaf (R, hy) { return [ R.head.rx * 0.66, hatY(hy) + 8, 0.75 ]; }
    },
    wizard: {
        body: MT.robe, legs: MT.robe, sleeve: MT.robe, prop: 'wand',
        deco (c, R)
        {
            const B = R.body;
            [ [ -0.45, -0.4, 7 ], [ 0.4, -0.1, 6 ], [ -0.2, 0.35, 5 ], [ 0.5, 0.55, 6 ], [ 0.05, -0.75, 4 ] ].forEach(([ x, y, r ]) =>
                sparkle(c, B.x + B.rx * x, B.y + B.ry * y, r, '#FFE27A', 0.9));
            flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.78, B.rx * 2.2, 8, 3), '#FFC93A');
        },
        // Подол мантии до пят.
        feet (c, R)
        {
            const B = R.body;
            const G = R.legs;
            paint(c, smooth([ [ -B.rx * 0.85, B.y + B.ry * 0.3 ], [ B.rx * 0.85, B.y + B.ry * 0.3 ], [ B.rx * 1.08, G.y + G.ry * 0.55 ],
                [ 0, G.y + G.ry * 0.8 ], [ -B.rx * 1.08, G.y + G.ry * 0.55 ] ], 6), MT.robe, { th: 3 });
        },
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 4;
            const rx = R.head.rx;
            const w = 2;
            const cone = smooth([ [ -rx * 0.66, y0 ], [ -rx * 0.3, y0 - 46 ], [ 8 + w, y0 - 80 ], [ 32 + w, y0 - 84 ], [ 14 + w * 0.6, y0 - 70 ],
                [ rx * 0.28, y0 - 38 ], [ rx * 0.66, y0 ] ], 8);
            paint(c, cone, MT.robe);
            paint(c, ellPts(0, y0 + 2, rx * 1.12, 11), MT.robe, { th: 3 });
            flat(c, rrPts(-rx * 0.64, y0 - 13, rx * 1.28, 9, 3), '#FFC93A');
            sparkle(c, -10, y0 - 34, 8, '#FFE27A');
            sparkle(c, 12, y0 - 54, 5, '#FFE27A');
            sparkle(c, 32 + w, y0 - 84, 6, '#FFE27A');
        },
        leaf (R, hy) { return [ -R.head.rx * 0.78, hatY(hy) + 2, -0.7 ]; }
    },
    detective: {
        body: MT.trench, legs: MT.trench, sleeve: MT.trench, prop: 'magnifier',
        deco (c, R)
        {
            const B = R.body;
            const top = B.y - B.ry;
            flat(c, [ [ B.x - B.rx * 0.6, top + 2 ], [ B.x, top + B.ry * 0.7 ], [ B.x + B.rx * 0.6, top + 2 ] ], '#8A5F25', 0.55);
            flat(c, [ [ B.x - B.rx * 0.3, top + 2 ], [ B.x, top + B.ry * 0.5 ], [ B.x + B.rx * 0.3, top + 2 ] ], '#FFF3DA');
            flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.18, B.rx * 2.2, 10, 3), '#8A5F25');
            c.fillStyle = '#5A3518';
            [ [ -0.3, -0.2 ], [ 0.3, -0.2 ], [ -0.3, 0.5 ], [ 0.3, 0.5 ] ].forEach(([ x, y ]) =>
            {
                c.beginPath();
                c.arc(B.x + B.rx * x, B.y + B.ry * y, 3.4, 0, TAU);
                c.fill();
            });
        },
        head (c, R, hy)
        {
            const y0 = hatY(hy) + 6;
            const rx = R.head.rx;
            c.save();
            c.translate(0, y0);
            c.rotate(-0.07);
            paint(c, ellPts(0, 2, rx * 1.18, 11), MT.fedora, { th: 3 });
            paint(c, smooth([ [ -rx * 0.62, 2 ], [ -rx * 0.55, -26 ], [ -rx * 0.2, -36 ], [ 0, -30 ], [ rx * 0.2, -36 ], [ rx * 0.55, -26 ], [ rx * 0.62, 2 ] ], 6), MT.fedora);
            flat(c, rrPts(-rx * 0.62, -10, rx * 1.24, 9, 2), '#2A2130');
            c.restore();
        },
        // Листик заткнут за ленту шляпы.
        leaf (R, hy) { return [ R.head.rx * 0.5, hatY(hy) + 2, 0.45 ]; }
    },
    rockstar: {
        body: MT.tee, legs: MT.black, sleeve: MT.leather,
        hold (R) { return [ [ -R.sh.x * 0.35, R.body.y + R.body.ry * 0.2 ], [ 50, -71 ] ]; },
        deco (c, R)
        {
            const B = R.body;
            flat(c, [ [ B.x - 6, B.y - B.ry * 0.55 ], [ B.x + 8, B.y - B.ry * 0.55 ], [ B.x + 1, B.y - B.ry * 0.15 ], [ B.x + 10, B.y - B.ry * 0.15 ],
                [ B.x - 8, B.y + B.ry * 0.35 ], [ B.x - 2, B.y - B.ry * 0.02 ], [ B.x - 10, B.y - B.ry * 0.02 ] ], '#FF4D5E');
            flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 0.75, B.ry * 2, 6), '#2A2733');
            flat(c, rrPts(B.x + B.rx * 0.45, B.y - B.ry, B.rx * 0.75, B.ry * 2, 6), '#2A2733');
            c.fillStyle = '#DCE6EE';
            [ [ -0.75, -0.5 ], [ -0.6, -0.1 ], [ 0.75, -0.5 ], [ 0.6, -0.1 ] ].forEach(([ x, y ]) =>
            {
                c.beginPath();
                c.arc(B.x + B.rx * x, B.y + B.ry * y, 2.6, 0, TAU);
                c.fill();
            });
        },
        // Гитара с молнией; гриф поднят, чтобы торчать над водой рядом с головой.
        front (c, R)
        {
            const B = R.body;
            c.save();
            c.translate(B.x + 4, B.y + B.ry * 0.25);
            c.rotate(-0.7);
            paint(c, rrPts(4, -5, 84, 10, 3), MT.brown, { th: 2 });
            paint(c, rrPts(84, -8, 18, 16, 4), MT.black, { th: 2 });
            paint(c, smooth([ [ -30, -20 ], [ -6, -24 ], [ 6, -10 ], [ 8, 12 ], [ -6, 24 ], [ -32, 22 ], [ -40, 0 ] ], 6), MT.red);
            c.fillStyle = '#FFE27A';
            c.beginPath();
            c.moveTo(-26, -8);
            c.lineTo(-14, -8);
            c.lineTo(-20, 2);
            c.lineTo(-10, 2);
            c.lineTo(-28, 16);
            c.lineTo(-22, 5);
            c.lineTo(-30, 5);
            c.fill();
            c.strokeStyle = 'rgba(255,255,255,.75)';
            c.lineWidth = 1;

            for (let k = -3; k <= 3; k += 2)
            {
                c.beginPath();
                c.moveTo(-4, k);
                c.lineTo(96, k * 0.6);
                c.stroke();
            }

            c.restore();
        },
        // Очки-звёзды (полупрозрачные, глаза видны).
        head (c, R, hy)
        {
            const E = R.eye;
            const ey = E.y + (hy - R.head.y);
            [ -1, 1 ].forEach((s) =>
            {
                const star = starPts(s * E.dx, ey + 1, E.ry + 9, (E.ry + 9) * 0.55, s * 0.15);
                c.lineJoin = 'round';
                c.strokeStyle = '#FF5BA8';
                c.lineWidth = 4;
                c.stroke(pathOf(star));
            });
            c.strokeStyle = '#FF5BA8';
            c.lineWidth = 3.5;
            c.beginPath();
            c.moveTo(-E.dx + 12, ey - 3);
            c.quadraticCurveTo(0, ey - 8, E.dx - 12, ey - 3);
            c.stroke();
        }
    },
    ninja: {
        body: MT.ninja, legs: MT.ninja, sleeve: MT.ninja, prop: 'scroll',
        deco (c, R)
        {
            const B = R.body;
            const top = B.y - B.ry;
            c.strokeStyle = 'rgba(160,170,220,.5)';
            c.lineWidth = 5;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(B.x - B.rx * 0.5, top);
            c.lineTo(B.x + B.rx * 0.25, B.y + B.ry * 0.15);
            c.moveTo(B.x + B.rx * 0.5, top);
            c.lineTo(B.x - B.rx * 0.05, B.y - B.ry * 0.2);
            c.stroke();
            paint(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.14, B.rx * 2.2, Math.max(9, B.ry * 0.3), 3), MT.mint, { th: 0, nogloss: true });
        },
        front (c, R)
        {
            const B = R.body;
            const y = B.y + B.ry * 0.3;
            const x = B.x + B.rx * 0.45;
            paint(c, smooth([ [ x, y - 6 ], [ x + 6, y - 2 ], [ x + 3, y + 16 ], [ x - 3, y + 15 ], [ x - 4, y ] ], 5), MT.mint, { th: 1, nogloss: true });
            paint(c, ellPts(x, y, 6, 6), MT.mint, { th: 1 });
        },
        head (c, R, hy)
        {
            const H = R.head;
            const top = hy - H.ry;
            const E = R.eye;
            const eyT = E.y + (hy - H.y) - E.ry;
            const band = eyT - 9;
            const W = H.rx + 8;
            c.save();
            c.clip(pathOf(headPts(hy)));
            const arc = (dy: number): P[] => Array.from({ length: 13 }, (_, i) =>
            {
                const u = i / 12;

                return [ lerp(W, -W, u), dy + Math.sin(u * Math.PI) * 5 ] as P;
            });
            paint(c, ([ [ -W, top - 10 ], [ W, top - 10 ], [ W, band - 2 ] ] as P[]).concat(arc(band - 2)), MT.ninja, { th: 0 });
            paint(c, ([ [ -W, band - 13 ], [ W, band - 13 ], [ W, band ] ] as P[]).concat(arc(band)), MT.mint, { th: 0, nogloss: true });
            c.restore();
            // Узел и концы повязки сбоку.
            const kx = sqHalf(H.rx, H.e, (band - 7 - hy) / H.ry) - 2;
            const ky = band - 6;
            const f = 0.3;
            const g = 0.8;
            paint(c, smooth([ [ kx, ky - 4 ], [ kx + 22, ky - 12 + f * 3 ], [ kx + 40, ky - 10 + f * 6 ], [ kx + 34, ky - 3 + f * 5 ], [ kx + 18, ky - 2 + f * 2 ], [ kx, ky + 3 ] ], 5), MT.mint, { th: 2 });
            paint(c, smooth([ [ kx, ky ], [ kx + 20, ky + 6 + g * 2 ], [ kx + 34, ky + 16 + g * 5 ], [ kx + 26, ky + 19 + g * 4 ], [ kx + 14, ky + 11 + g * 2 ], [ kx - 1, ky + 5 ] ], 5), MT.mint, { th: 2 });
            paint(c, ellPts(kx, ky, 7, 6.5), MT.mint, { th: 2 });
        }
    }
};

/** Положение лап: [левая на экране, правая на экране]. */
function hands (R: Rig, state: HeroState, hy: number, O: Outfit): [ P, P ]
{
    const S = R.sh;
    const L = R.armLen;

    if (state === 'panic')
    {
        // Ладони прижаты к щекам.
        const y = R.cheek.y + (hy - R.head.y) + 4;

        return [ [ -(R.head.rx * 0.8), y ], [ R.head.rx * 0.8, y ] ];
    }

    if (state === 'saved')
    {
        const Ls = Math.max(L, 32);

        return [ [ -(S.x + 26), S.y - Ls * 0.95 ], [ S.x + 26, S.y - Ls * 0.95 ] ];
    }

    if (O.hold)
    {
        return O.hold(R);
    }

    const left: P = [ -(S.x + 9), S.y + L * 0.86 ];
    const right: P = O.prop || O.propDraw ? [ S.x + 16, S.y + L * 0.2 ] : [ S.x + 9, S.y + L * 0.86 ];

    return [ left, right ];
}

/** Листик мяты на макушке — наша примета, есть в каждом образе. */
export function drawLeaf (c: Ctx, x: number, y: number, s: number, rot = 0): void
{
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, s);
    tube(c, [ [ 0, 6 ], [ 1, -6 ] ], 3, LEAF_STEM);
    paint(c, leafPts(0, -5, 24, 9, -0.75), LEAF_A, { th: 2 });
    paint(c, leafPts(0, -5, 19, 7.5, 0.85), LEAF_B, { th: 2 });
    c.restore();
}

function drawProp (c: Ctx, kind: PropKind, x: number, y: number, state: HeroState): void
{
    switch (kind)
    {
        case 'walkie':
            paint(c, rrPts(x - 9, y - 26, 18, 30, 5), MT.black, { th: 2 });
            tube(c, [ [ x + 4, y - 26 ], [ x + 4, y - 42 ] ], 3, MT.black);
            flat(c, rrPts(x - 5.5, y - 21, 11, 8, 2), '#7CF0C4');
            c.fillStyle = '#FF4D5E';
            c.beginPath();
            c.arc(x - 3, y - 6, 2.4, 0, TAU);
            c.fill();
            break;

        case 'hose':
            tube(c, [ [ x - 2, y + 6 ], [ x - 8, y + 30 ], [ x - 28, y + 42 ], [ x - 58, y + 52 ] ], 8, m('#3A3F52', '#6B7290', '#1A1D28'));
            paint(c, smooth([ [ x - 6, y - 4 ], [ x + 6, y - 4 ], [ x + 9, y - 24 ], [ x + 4, y - 30 ], [ x - 4, y - 30 ], [ x - 9, y - 24 ] ], 4), MT.gold, { th: 2 });

            if (state === 'saved')
            {
                // Радостный фонтанчик из брандспойта.
                for (let i = 0; i < 6; i++)
                {
                    const k = i / 6;
                    c.fillStyle = `rgba(95,214,240,${1 - k * 0.7})`;
                    c.beginPath();
                    c.arc(x + k * 30 * Math.cos(-1.2 + i * 0.1), y - 30 - k * 40, 3.2 - k * 1.5, 0, TAU);
                    c.fill();
                }
            }

            break;

        case 'scroll':
            c.save();
            c.translate(x, y - 8);
            c.rotate(-0.35);
            paint(c, rrPts(-8, -20, 16, 34, 4), MT.paper, { th: 2 });
            paint(c, rrPts(-10, -24, 20, 7, 3), MT.brown, { th: 1, nogloss: true });
            paint(c, rrPts(-10, 11, 20, 7, 3), MT.brown, { th: 1, nogloss: true });
            flat(c, rrPts(-8, -6, 16, 5, 1), '#3BDDB0');
            c.restore();
            break;

        case 'spyglass':
            c.save();
            c.translate(x, y);
            c.rotate(-0.9);
            paint(c, rrPts(-6, -6, 34, 12, 4), MT.brown, { th: 2 });
            paint(c, rrPts(24, -8, 22, 16, 4), MT.gold, { th: 2 });
            paint(c, rrPts(-14, -5, 10, 10, 3), MT.gold, { th: 1 });
            c.restore();
            break;

        case 'wand':
            tube(c, [ [ x - 4, y + 10 ], [ x + 10, y - 34 ] ], 5, MT.brown);
            paint(c, starPts(x + 11, y - 42, 13, 6, 0.1), MT.gold, { th: 2 });
            sparkle(c, x + 26, y - 52, 4, '#FFF1B0');
            sparkle(c, x - 2, y - 58, 3, '#FFF1B0');
            break;

        case 'magnifier': {
            tube(c, [ [ x - 2, y + 10 ], [ x + 8, y - 16 ] ], 7, MT.brown);
            const cx = x + 16;
            const cy = y - 34;
            c.save();
            c.globalAlpha = 0.4;
            c.fillStyle = '#CFF6FF';
            c.beginPath();
            c.arc(cx, cy, 16, 0, TAU);
            c.fill();
            c.restore();
            tube(c, ellPts(cx, cy, 16, 16, 0, 40), 5, MT.gold, true);
            c.strokeStyle = 'rgba(255,255,255,.9)';
            c.lineWidth = 3;
            c.lineCap = 'round';
            c.beginPath();
            c.arc(cx, cy, 10, Math.PI * 1.1, Math.PI * 1.45);
            c.stroke();
            break;
        }
    }
}

// ---------- мордочка ----------

function drawFace (c: Ctx, R: Rig, state: HeroState, hy: number, eyesClosed: boolean): void
{
    const E = R.eye;
    const dyH = hy - R.head.y;
    const ey = E.y + dyH;
    const ink = '#0B2E33';

    // Румянец: мягкое тёпло-розовое пятно (плоский розовый на мяте серел).
    const ca = state === 'panic' ? Math.min(0.95, R.cheek.a + 0.15) : R.cheek.a;
    [ -1, 1 ].forEach((s) =>
    {
        c.save();
        c.translate(s * R.cheek.dx, R.cheek.y + dyH);
        c.scale(1, R.cheek.ry / R.cheek.rx);
        const bg = c.createRadialGradient(0, 0, 0, 0, 0, R.cheek.rx * 1.25);
        bg.addColorStop(0, `rgba(255,105,140,${ca})`);
        bg.addColorStop(0.55, `rgba(255,120,150,${ca * 0.7})`);
        bg.addColorStop(1, 'rgba(255,140,160,0)');
        c.fillStyle = bg;
        c.beginPath();
        c.arc(0, 0, R.cheek.rx * 1.25, 0, TAU);
        c.fill();
        c.restore();
    });

    // Глаза.
    c.lineCap = 'round';

    if (state === 'saved')
    {
        // Радость: глаза-дуги.
        c.strokeStyle = ink;
        c.lineWidth = 5;
        [ -1, 1 ].forEach((s) =>
        {
            c.beginPath();
            c.arc(s * E.dx, ey + E.ry * 0.5, E.rx * 1.25, Math.PI * 1.12, Math.PI * 1.88);
            c.stroke();
        });
    }
    else if (state === 'panic')
    {
        // Паника: большие белые «блюдца» с маленькими зрачками.
        [ -1, 1 ].forEach((s) =>
        {
            const r = E.ry * 1.4;
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.ellipse(s * E.dx, ey, r * 0.92, r, 0, 0, TAU);
            c.fill();
            c.strokeStyle = ink;
            c.lineWidth = 3;
            c.stroke();
            c.fillStyle = ink;
            c.beginPath();
            c.arc(s * E.dx + s * 0.6, ey + 1, r * 0.45, 0, TAU);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.arc(s * E.dx - r * 0.12, ey - r * 0.1, r * 0.13, 0, TAU);
            c.fill();
        });
    }
    else if (eyesClosed)
    {
        c.strokeStyle = ink;
        c.lineWidth = 3.6;
        [ -1, 1 ].forEach((s) =>
        {
            const x = s * E.dx;
            c.beginPath();
            c.moveTo(x - E.rx, ey + 1);
            c.quadraticCurveTo(x, ey + 5, x + E.rx, ey + 1);
            c.stroke();
        });
    }
    else
    {
        // Глаза-бусинки: тёмно-бирюзовые (не карие), мятный отблеск снизу — наша примета.
        [ -1, 1 ].forEach((s) =>
        {
            c.save();
            c.translate(s * E.dx, ey);
            const g = c.createRadialGradient(-E.rx * 0.3, -E.ry * 0.4, 1, 0, 0, E.ry * 1.1);
            g.addColorStop(0, '#2E5866');
            g.addColorStop(1, '#061519');
            c.fillStyle = g;
            c.beginPath();
            c.ellipse(0, 0, E.rx, E.ry, 0, 0, TAU);
            c.fill();
            c.fillStyle = 'rgba(80,235,190,.6)';
            c.beginPath();
            c.ellipse(0, E.ry * 0.58, E.rx * 0.6, E.ry * 0.24, 0, 0, TAU);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.arc(-E.rx * 0.3, -E.ry * 0.32, E.rx * 0.4, 0, TAU);
            c.fill();
            c.beginPath();
            c.arc(E.rx * 0.38, E.ry * 0.12, E.rx * 0.15, 0, TAU);
            c.fill();
            c.restore();
        });
    }

    // Брови — только в панике.
    if (state === 'panic')
    {
        const by = ey - E.ry * 1.4 - 7;
        c.strokeStyle = ink;
        c.lineWidth = 3.6;
        c.lineCap = 'round';
        [ -1, 1 ].forEach((s) =>
        {
            const x = s * E.dx;
            c.beginPath();
            c.moveTo(x - s * 9, by - 5);
            c.lineTo(x + s * 8, by + 2);
            c.stroke();
        });
    }

    // Нос — сливовое сердечко (никогда не круглая красная «кнопка»).
    const N = R.nose;
    const ny = N.y + dyH;
    const heart = pathOf(heartPts(0, ny, N.w, N.h));
    c.lineJoin = 'round';
    c.fillStyle = N.col;
    c.fill(heart);
    c.strokeStyle = N.col;
    c.lineWidth = 2.2;
    c.stroke(heart);
    c.fillStyle = 'rgba(255,255,255,.8)';
    c.beginPath();
    c.ellipse(-N.w * 0.2, ny - N.h * 0.18, N.w * 0.14, N.h * 0.11, -0.5, 0, TAU);
    c.fill();

    // Рот (крупнее, чем в макете: масштаб k вокруг верхней точки).
    const my = R.mouth.y + dyH;
    c.save();
    c.translate(0, my);
    c.scale(R.mouth.k, R.mouth.k);
    c.strokeStyle = ink;
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    if (state === 'panic')
    {
        const w = 7;
        const h = 8.5;
        c.fillStyle = '#3A1020';
        c.beginPath();
        c.ellipse(0, h * 0.5, w, h, 0, 0, TAU);
        c.fill();
        c.save();
        c.beginPath();
        c.ellipse(0, h * 0.5, w, h, 0, 0, TAU);
        c.clip();
        c.fillStyle = '#FF6F86';
        c.beginPath();
        c.ellipse(0, h * 1.4, w * 0.8, h * 0.55, 0, 0, TAU);
        c.fill();
        c.restore();
    }
    else if (state === 'saved')
    {
        const w = 10;
        const h = 9;
        c.fillStyle = '#3A1020';
        c.beginPath();
        c.moveTo(-w, -1);
        c.quadraticCurveTo(0, 3, w, -1);
        c.quadraticCurveTo(w * 0.8, h * 1.3, 0, h * 1.2);
        c.quadraticCurveTo(-w * 0.8, h * 1.3, -w, -1);
        c.fill();
        c.save();
        c.clip();
        c.fillStyle = '#FF6F86';
        c.beginPath();
        c.ellipse(0, h * 1.15, w * 0.6, h * 0.45, 0, 0, TAU);
        c.fill();
        c.restore();
    }
    else
    {
        // Маленькая улыбка, «подвешенная» к носу-сердечку.
        c.beginPath();
        c.moveTo(0, -5);
        c.lineTo(0, -1.5);
        c.stroke();
        c.beginPath();
        c.moveTo(-6.5, -2.5);
        c.quadraticCurveTo(0, 5, 6.5, -2.5);
        c.stroke();
    }

    c.restore();
}

// ---------- весь мишка ----------

export interface HeroDrawOptions
{
    /** Закрытые глаза (для кусочка-моргания). */
    readonly eyesClosed?: boolean;
}

/** Своя одежда игрока: какой наряд сейчас рисуется под видом 'custom' (id меняется вместе с нарядом). */
let custom: { readonly id: string; readonly outfit: Outfit } = { id: '', outfit: {} };

export function setCustomLook (id: string, outfit: Outfit): void
{
    custom = { id, outfit };
}

export function customLookId (): string
{
    return custom.id;
}

/** Рисует мишку в образе outfit (имя или готовый наряд) и состоянии state; начало координат — точка между ступнями. */
export function drawHeroFigure (c: Ctx, outfit: HeroLook | Outfit, state: HeroState, opts: HeroDrawOptions = {}): void
{
    const R = RIG;
    const O = typeof outfit !== 'string' ? outfit : outfit === 'custom' ? custom.outfit : OUTFITS[outfit];
    const hy = R.head.y;

    O.back?.(c, R);

    // Ножки.
    const G = R.legs;
    [ -1, 1 ].forEach((s) => paint(c, ellPts(s * G.dx, G.y, G.rx, G.ry), O.legs ?? R.fur));

    if (!O.legs)
    {
        [ -1, 1 ].forEach((s) => flat(c, ellPts(s * G.dx, G.y + G.ry * 0.3, G.rx * 0.55, G.ry * 0.4), R.furL.b, 0.95));
    }

    O.feet?.(c, R);

    // Туловище.
    const B = R.body;
    const bp = bodyPts();
    paint(c, bp, O.body ?? R.fur);

    if (!O.body)
    {
        paint(c, ellPts(0, B.y + B.ry * 0.2, B.rx * R.belly.rx, B.ry * R.belly.ry), R.furL, { th: 0 });
    }

    if (O.deco)
    {
        c.save();
        c.clip(pathOf(bp));
        O.deco(c, R);
        c.restore();
    }

    O.front?.(c, R);

    const HP = hands(R, state, hy, O);
    const armsAfterHead = state === 'panic' || state === 'saved';
    const drawArms = (): void =>
    {
        [ -1, 1 ].forEach((s, i) =>
        {
            const sx = s * R.sh.x;
            const sy = R.sh.y;
            const [ hx, hy2 ] = HP[i];
            paint(c, capPts(sx, sy, hx, hy2, R.armW / 2), O.sleeve ?? R.fur, { th: 2 });
            paint(c, ellPts(hx, hy2, R.handR, R.handR * 0.95), O.glove ?? R.fur, { th: 2 });

            if (!O.glove)
            {
                c.globalAlpha = 0.6;
                c.fillStyle = R.furL.l;
                c.beginPath();
                c.ellipse(hx, hy2 + 3, R.handR * 0.45, R.handR * 0.35, 0, 0, TAU);
                c.fill();
                c.globalAlpha = 1;
            }
        });
    };

    if (!armsAfterHead)
    {
        drawArms();
    }

    // Ушки (за головой).
    const E = R.ears;
    [ -1, 1 ].forEach((s) =>
    {
        const ex = s * E.dx;
        paint(c, ellPts(ex, E.y, E.rx, E.ry), R.fur, { th: 3 });
        paint(c, ellPts(ex + s * 1.5, E.y + 2, E.rx * E.inner, E.ry * E.inner), PINK_IN, { th: 0, nogloss: true });
    });

    // Голова и мятно-кремовая мордочка.
    paint(c, headPts(hy), R.fur, { th: 6 });
    paint(c, ellPts(0, R.muzzle.y, R.muzzle.rx, R.muzzle.ry), R.furL, { th: 1.5, nogloss: true });
    O.faceUnder?.(c, R, hy);
    drawFace(c, R, state, hy, opts.eyesClosed === true);
    O.head?.(c, R, hy, state);

    // Листик мяты (в шапочных образах — сбоку, за лентой или ремешком).
    if (O.leaf)
    {
        const [ lx, ly, rot ] = O.leaf(R, hy);
        drawLeaf(c, lx, ly, R.leaf.s * 0.9, rot ?? 0);
    }
    else
    {
        drawLeaf(c, R.leaf.x, R.leaf.y + 6, R.leaf.s);
    }

    O.over?.(c, R, hy);

    if (armsAfterHead)
    {
        drawArms();
    }

    if (O.prop && state !== 'panic')
    {
        const [ hx, hy2 ] = HP[1];
        drawProp(c, O.prop, hx, hy2 - 4, state);
    }
    else if (O.propDraw && state !== 'panic')
    {
        const [ hx, hy2 ] = HP[1];
        O.propDraw(c, hx, hy2 - 4, state);
    }

    if (state === 'panic')
    {
        // Чёрточки «ой-ой» над головой (капли пота летят отдельно, в HeroView).
        c.strokeStyle = '#0B2E33';
        c.lineWidth = 3.4;
        c.lineCap = 'round';
        [ -1, 1 ].forEach((s) =>
        {
            [ 0, 1 ].forEach((j) =>
            {
                const x = s * (R.head.rx + 14 + j * 8);
                const y = hy - R.head.ry - 2 + j * 11;
                c.beginPath();
                c.moveTo(x, y);
                c.lineTo(x + s * 8, y - 7);
                c.stroke();
            });
        });
    }

    if (state === 'saved')
    {
        // Звёздочки радости вокруг.
        ([ [ -92, -150, 8, '#FFE27A' ], [ 96, -170, 7, '#FFFFFF' ], [ -100, -78, 6, '#FFFFFF' ], [ 98, -92, 8, '#FFE27A' ] ] as const)
            .forEach(([ x, y, r, col ]) => sparkle(c, x, y, r, col, 0.95));
    }
}

/** Текстура мишки целиком: размер HERO_ART.width × HERO_ART.height, ступни в (footX, footY). */
export function drawHero (c: Ctx, outfit: HeroLook, state: HeroState): void
{
    c.save();
    c.translate(HERO_ART.footX, HERO_ART.footY);
    c.scale(HERO_ART.unit, HERO_ART.unit);
    drawHeroFigure(c, outfit, state);
    c.restore();
}

/**
 * Кусок текстуры с закрытыми глазами (моргание): та же картинка «покоя», только глаза закрыты.
 * Кладётся поверх спрайта с тем же положением и масштабом (HeroView), поэтому шапки и маски совпадают.
 */
export const HERO_BLINK = { x: -52, y: -134, width: 104, height: 34 } as const;

export function drawHeroBlink (c: Ctx, outfit: HeroLook): void
{
    c.save();
    c.scale(HERO_ART.unit, HERO_ART.unit);
    c.translate(-HERO_BLINK.x, -HERO_BLINK.y);
    drawHeroFigure(c, outfit, 'calm', { eyesClosed: true });
    c.restore();
}
