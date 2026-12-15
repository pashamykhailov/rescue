/* Рисовалки угроз для макетов: песок, снег/лавина, лианы, космическая пустота и пузырь воздуха.
   Каждая — фабрика с настройками цвета; draw(c, layer, k): layer 'back' (за мишкой), 'front' (перед ним), 'over' (поверх рамки). */
(function ()
{
    const { TAU } = Mock;

    function surfacePath (c, f, k, bottomPad = 30)
    {
        const w = k.wall;
        c.beginPath();
        c.moveTo(w.x0 - 4, f(w.x0 - 4));

        for (let x = w.x0 - 4; x <= w.x1 + 4; x += 4)
        {
            c.lineTo(x, f(x));
        }

        c.lineTo(w.x1 + 4, w.y1 + bottomPad);
        c.lineTo(w.x0 - 4, w.y1 + bottomPad);
        c.closePath();
    }

    function strokeSurface (c, f, k, col, width, dy = 0)
    {
        const w = k.wall;
        c.strokeStyle = col;
        c.lineWidth = width;
        c.lineCap = 'round';
        c.beginPath();

        for (let x = w.x0; x <= w.x1; x += 4)
        {
            x === w.x0 ? c.moveTo(x, f(x) + dy) : c.lineTo(x, f(x) + dy);
        }

        c.stroke();
    }

    // ---------------- песок ----------------
    function sand (o)
    {
        const streams = o.streams ?? [ 262, 76 ];

        const surf = (k, lift = 0) => (x) =>
        {
            let y = k.tY - lift + Math.sin(x * 0.045 + 1.3) * 3.5 + Math.sin(x * 0.11) * 1.5;
            streams.forEach((sx, i) => (y -= (i === 0 ? 16 : 10) * Math.exp(-(((x - sx) / (i === 0 ? 46 : 34)) ** 2))));

            return y;
        };

        return {
            wall (c, k)
            {
                // Дыры в потолке, откуда сыплется.
                streams.forEach((sx) =>
                {
                    c.fillStyle = o.hole;
                    c.beginPath();
                    c.ellipse(sx, k.wall.y0 + 2, 15, 7, 0, 0, TAU);
                    c.fill();
                });
            },
            draw (c, layer, k)
            {
                if (layer === 'back')
                {
                    const f = surf(k, 9);
                    surfacePath(c, f, k);
                    c.fillStyle = o.deep;
                    c.fill();

                    return;
                }

                if (layer !== 'front')
                {
                    return;
                }

                const f = surf(k);

                // Струйки песка из потолка.
                streams.forEach((sx, i) =>
                {
                    const y0 = k.wall.y0;
                    const y1 = f(sx);
                    const r = k.rng(31 + i);
                    const g = c.createLinearGradient(0, y0, 0, y1);
                    g.addColorStop(0, Mock.hexA(o.top, 0.25));
                    g.addColorStop(1, Mock.hexA(o.top, 0.9));
                    c.fillStyle = g;
                    c.beginPath();
                    c.moveTo(sx - 3, y0);
                    c.lineTo(sx + 3, y0);
                    c.lineTo(sx + 6, y1);
                    c.lineTo(sx - 6, y1);
                    c.fill();

                    for (let j = 0; j < 26; j++)
                    {
                        const yy = y0 + r() * (y1 - y0);
                        c.fillStyle = r() < 0.5 ? o.grain : o.top;
                        c.beginPath();
                        c.arc(sx + (r() - 0.5) * (6 + (yy - y0) * 0.04), yy, 1.2 + r() * 1.3, 0, TAU);
                        c.fill();
                    }

                    // Брызги у кучки.
                    for (let j = 0; j < 7; j++)
                    {
                        c.fillStyle = o.top;
                        c.beginPath();
                        c.arc(sx + (r() - 0.5) * 34, y1 - 3 - r() * 10, 1.5 + r() * 1.5, 0, TAU);
                        c.fill();
                    }
                });

                c.save();

                if (o.glow)
                {
                    c.shadowColor = o.glow;
                    c.shadowBlur = 24;
                }

                surfacePath(c, f, k);
                const g = c.createLinearGradient(0, k.tY - 18, 0, k.FLOOR + 8);
                g.addColorStop(0, o.top);
                g.addColorStop(0.35, o.body);
                g.addColorStop(1, o.deep);
                c.fillStyle = g;
                c.fill();
                c.restore();
                c.save();
                surfacePath(c, f, k);
                c.clip();
                // Барханная рябь.
                [ 9, 18, 28 ].forEach((d, i) => strokeSurface(c, (x) => f(x) + d + Math.sin(x * 0.08 + i) * 2, k, Mock.hexA(o.ripple, 0.55 - i * 0.12), 2.2));
                const r = k.rng(7);

                for (let j = 0; j < 90; j++)
                {
                    const x = k.wall.x0 + r() * (k.wall.x1 - k.wall.x0);
                    const y = f(x) + 3 + r() * 40;

                    if (o.crumbs && r() < 0.35)
                    {
                        // Сладкая версия: шоколадные капли и посыпка.
                        if (r() < 0.5)
                        {
                            c.fillStyle = o.crumbs[0];
                            c.beginPath();
                            c.moveTo(x, y - 4);
                            c.quadraticCurveTo(x + 4, y + 2, x, y + 3);
                            c.quadraticCurveTo(x - 4, y + 2, x, y - 4);
                            c.fill();
                        }
                        else
                        {
                            c.save();
                            c.translate(x, y);
                            c.rotate(r() * 3);
                            c.fillStyle = o.crumbs[1 + (j % (o.crumbs.length - 1))];
                            Mock.rr(c, -4, -1.3, 8, 2.6, 1.3);
                            c.fill();
                            c.restore();
                        }
                    }
                    else
                    {
                        c.fillStyle = Mock.hexA(o.grain, 0.7);
                        c.beginPath();
                        c.arc(x, y, 0.9 + r() * 1.1, 0, TAU);
                        c.fill();
                    }
                }

                c.restore();
                strokeSurface(c, f, k, o.rim, 3, 1);

                for (let j = 0; j < 5; j++)
                {
                    const x = 40 + j * 64;
                    Mock.sparkle(c, x, f(x) + 2, 3.5, o.sparkle || '#FFFFFF');
                }
            }
        };
    }

    // ---------------- снег / лавина ----------------
    function snow (o)
    {
        const bumps = (k, lift, seed) =>
        {
            const r = k.rng(seed);
            const list = [];

            for (let x = k.wall.x0 - 10; x < k.wall.x1 + 20; x += 22 + r() * 10)
            {
                list.push([ x, k.tY - lift + 6 + r() * 5, 15 + r() * 9, list.length ]);
            }

            return list;
        };

        const blob = (c, list, k) =>
        {
            c.beginPath();
            list.forEach(([ x, y, rad ]) =>
            {
                c.moveTo(x + rad, y);
                c.arc(x, y, rad, 0, TAU);
            });
            c.rect(k.wall.x0 - 10, k.tY + 6 + 4, k.wall.x1 - k.wall.x0 + 30, k.wall.y1);
        };

        return {
            wall (c, k)
            {
                // Падающие снежинки (или посыпка).
                const r = k.rng(99);

                for (let j = 0; j < 34; j++)
                {
                    const x = k.wall.x0 + r() * (k.wall.x1 - k.wall.x0);
                    const y = k.wall.y0 + 40 + r() * (k.tY - k.wall.y0 - 50);

                    if (o.sprinkles)
                    {
                        c.save();
                        c.translate(x, y);
                        c.rotate(r() * 3);
                        c.fillStyle = o.sprinkles[j % o.sprinkles.length];
                        Mock.rr(c, -3.5, -1.2, 7, 2.4, 1.2);
                        c.fill();
                        c.restore();
                    }
                    else
                    {
                        c.fillStyle = Mock.hexA(o.flake, 0.55 + r() * 0.4);
                        c.beginPath();
                        c.arc(x, y, 1.2 + r() * 2, 0, TAU);
                        c.fill();
                    }
                }
            },
            draw (c, layer, k)
            {
                if (layer === 'back')
                {
                    blob(c, bumps(k, 10, 5), k);
                    c.fillStyle = o.back;
                    c.fill();

                    return;
                }

                if (layer !== 'front')
                {
                    return;
                }

                // Лавина: снежные комья катятся сверху-справа по диагонали.
                const r = k.rng(12);
                const ax = 292, ay = 70;

                for (let j = 0; j < 7; j++)
                {
                    const u = j / 6;
                    const x = ax - u * 46 + (r() - 0.5) * 16;
                    const y = ay + u * (k.tY - ay - 20);
                    const rad = 6 + u * 8 + r() * 4;
                    c.strokeStyle = Mock.hexA(o.shade, 0.5);
                    c.lineWidth = 2;
                    c.beginPath();
                    c.moveTo(x + rad * 0.8, y - rad - 4);
                    c.lineTo(x + rad * 1.6, y - rad - 14);
                    c.stroke();
                    c.fillStyle = o.scoops ? o.scoops[j % o.scoops.length] : o.body;
                    c.beginPath();
                    c.arc(x, y, rad, 0, TAU);
                    c.fill();
                    c.fillStyle = 'rgba(255,255,255,.7)';
                    c.beginPath();
                    c.arc(x - rad * 0.35, y - rad * 0.35, rad * 0.3, 0, TAU);
                    c.fill();
                }

                const list = bumps(k, 0, 3);
                c.save();

                if (o.glow)
                {
                    c.shadowColor = o.glow;
                    c.shadowBlur = 22;
                }

                if (o.scoops)
                {
                    // Шарики мороженого разных вкусов, с подтёками.
                    list.forEach(([ x, y, rad, i ]) =>
                    {
                        c.fillStyle = o.scoops[i % o.scoops.length];
                        c.beginPath();
                        c.arc(x, y, rad, 0, TAU);
                        c.fill();
                        c.fillRect(x - rad, y, rad * 2, k.wall.y1);
                        c.beginPath();
                        c.ellipse(x + rad * 0.4, y + rad * 0.9, 4, 8, 0, 0, TAU);
                        c.fill();
                    });
                }
                else
                {
                    blob(c, list, k);
                    const g = c.createLinearGradient(0, k.tY - 20, 0, k.FLOOR + 8);
                    g.addColorStop(0, o.body);
                    g.addColorStop(1, o.deep);
                    c.fillStyle = g;
                    c.fill();
                }

                c.restore();
                // Голубые тени под буграми и блики сверху.
                list.forEach(([ x, y, rad, i ]) =>
                {
                    c.strokeStyle = Mock.hexA(o.shade, 0.45);
                    c.lineWidth = 3;
                    c.beginPath();
                    c.arc(x, y + 2, rad - 3, Math.PI * 0.15, Math.PI * 0.85);
                    c.stroke();
                    c.fillStyle = 'rgba(255,255,255,.85)';
                    c.beginPath();
                    c.ellipse(x - rad * 0.3, y - rad * 0.55, rad * 0.35, rad * 0.16, -0.3, 0, TAU);
                    c.fill();

                    if (o.sprinkles && i % 2 === 0)
                    {
                        for (let j = 0; j < 4; j++)
                        {
                            c.save();
                            c.translate(x - rad * 0.5 + j * rad * 0.35, y - rad * 0.4 + (j % 2) * 6);
                            c.rotate(j * 1.1);
                            c.fillStyle = o.sprinkles[(i + j) % o.sprinkles.length];
                            Mock.rr(c, -3, -1.1, 6, 2.2, 1.1);
                            c.fill();
                            c.restore();
                        }
                    }
                });

                if (o.cherry)
                {
                    const [ x, y, rad ] = list[Math.floor(list.length * 0.72)];
                    c.strokeStyle = '#3F7A2A';
                    c.lineWidth = 2;
                    c.beginPath();
                    c.moveTo(x, y - rad - 4);
                    c.quadraticCurveTo(x + 4, y - rad - 16, x + 10, y - rad - 18);
                    c.stroke();
                    c.fillStyle = '#E8384F';
                    c.beginPath();
                    c.arc(x, y - rad - 2, 6, 0, TAU);
                    c.fill();
                    c.fillStyle = 'rgba(255,255,255,.8)';
                    c.beginPath();
                    c.arc(x - 2, y - rad - 4, 1.8, 0, TAU);
                    c.fill();
                }

                for (let j = 0; j < 6; j++)
                {
                    Mock.sparkle(c, 34 + j * 56, k.tY + 2 + (j % 2) * 6, 3.5, o.sparkle || '#FFFFFF');
                }
            }
        };
    }

    // ---------------- лианы ----------------
    function vineTube (c, pts, w, o)
    {
        const path = () =>
        {
            c.beginPath();
            pts.forEach(([ x, y ], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        };

        c.lineCap = 'round';
        c.lineJoin = 'round';

        if (o.gummy)
        {
            c.save();
            c.globalAlpha = 0.92;
        }

        path();
        c.strokeStyle = o.stemDark;
        c.lineWidth = w + 4;
        c.stroke();
        path();
        c.strokeStyle = o.stem;
        c.lineWidth = w;
        c.stroke();
        if (o.stripe)
        {
            // Мармеладный жгут: косые полоски второго цвета.
            path();
            c.setLineDash([ w * 0.55, w * 0.75 ]);
            c.strokeStyle = o.stripe;
            c.lineWidth = w * 0.8;
            c.lineCap = 'butt';
            c.stroke();
            c.setLineDash([]);
            c.lineCap = 'round';
        }

        c.save();
        c.translate(-w * 0.18, -w * 0.22);
        path();
        c.strokeStyle = o.stemLight;
        c.lineWidth = Math.max(1.5, w * 0.28);
        c.stroke();
        c.restore();

        if (o.gummy)
        {
            c.restore();
            // Сахарная обсыпка.
            const r = Mock.rng(pts.length * 13);

            pts.forEach(([ x, y ], i) =>
            {
                if (i % 2 === 0)
                {
                    c.fillStyle = 'rgba(255,255,255,.75)';
                    c.fillRect(x + (r() - 0.5) * w * 0.8, y + (r() - 0.5) * w * 0.8, 1.6, 1.6);
                }
            });
        }

        if (o.glowTip)
        {
            pts.forEach(([ x, y ], i) =>
            {
                if (i % 5 === 2)
                {
                    const g = c.createRadialGradient(x, y, 0, x, y, 9);
                    g.addColorStop(0, Mock.hexA(o.glowTip, 0.95));
                    g.addColorStop(1, Mock.hexA(o.glowTip, 0));
                    c.fillStyle = g;
                    c.fillRect(x - 9, y - 9, 18, 18);
                }
            });
        }
    }

    function leaf (c, x, y, len, rot, o, colA)
    {
        c.save();
        c.translate(x, y);
        c.rotate(rot);

        if (o.gummy)
        {
            c.globalAlpha = 0.9;
        }

        c.fillStyle = o.leafDark;
        c.beginPath();
        c.moveTo(0, 1.5);
        c.quadraticCurveTo(len * 0.5, -len * 0.42 + 1.5, len, 1.5);
        c.quadraticCurveTo(len * 0.5, len * 0.42 + 1.5, 0, 1.5);
        c.fill();
        c.fillStyle = colA || o.leaf;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0);
        c.quadraticCurveTo(len * 0.5, len * 0.36, 0, 0);
        c.fill();
        c.strokeStyle = o.vein || 'rgba(255,255,255,.35)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(2, 0);
        c.lineTo(len - 3, 0);
        c.stroke();
        c.restore();

        if (o.glowTip)
        {
            const g = c.createRadialGradient(x + Math.cos(rot) * len, y + Math.sin(rot) * len, 0, x + Math.cos(rot) * len, y + Math.sin(rot) * len, 7);
            g.addColorStop(0, Mock.hexA(o.glowTip, 0.9));
            g.addColorStop(1, Mock.hexA(o.glowTip, 0));
            c.fillStyle = g;
            c.fillRect(x + Math.cos(rot) * len - 7, y + Math.sin(rot) * len - 7, 14, 14);
        }
    }

    function flower (c, x, y, r, col, center)
    {
        c.fillStyle = col;

        for (let i = 0; i < 5; i++)
        {
            const a = i / 5 * TAU;
            c.beginPath();
            c.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, 0, TAU);
            c.fill();
        }

        c.fillStyle = center;
        c.beginPath();
        c.arc(x, y, r * 0.38, 0, TAU);
        c.fill();
    }

    function vines (o)
    {
        return {
            wall (c, k)
            {
                // Лианы, свисающие с потолка, — намёк, откуда растёт угроза.
                const r = k.rng(4);
                [ 46, 118, 300 ].forEach((x0, i) =>
                {
                    const len = 50 + r() * 60;
                    const pts = [];

                    for (let j = 0; j <= 14; j++)
                    {
                        const u = j / 14;
                        pts.push([ x0 + Math.sin(u * 5 + i) * 6, k.wall.y0 + u * len ]);
                    }

                    vineTube(c, pts, 4, o);

                    for (let j = 3; j < 14; j += 3)
                    {
                        leaf(c, pts[j][0], pts[j][1], 13, j % 2 ? 0.6 : 2.5, o);
                    }
                });
            },
            draw (c, layer, k)
            {
                const top = k.tY;
                const r = k.rng(layer === 'back' ? 21 : 22);

                if (layer === 'back')
                {
                    // Густая чаща за мишкой.
                    c.fillStyle = o.mass;
                    c.beginPath();
                    c.moveTo(k.wall.x0 - 4, k.wall.y1 + 20);

                    for (let x = k.wall.x0 - 4; x <= k.wall.x1 + 4; x += 12)
                    {
                        c.lineTo(x, top - 8 + Math.sin(x * 0.2) * 5);
                    }

                    c.lineTo(k.wall.x1 + 4, k.wall.y1 + 20);
                    c.fill();

                    for (let x = k.wall.x0; x < k.wall.x1; x += 16)
                    {
                        leaf(c, x, top - 4 + r() * 8, 15 + r() * 6, -Math.PI / 2 + (r() - 0.5) * 1.6, o, o.leafBack);
                    }

                    return;
                }

                if (layer !== 'front')
                {
                    return;
                }

                // Переплетение лиан у пола: несколько стеблей волнами.
                for (let v = 0; v < 4; v++)
                {
                    const pts = [];
                    const y0 = top + 6 + v * ((k.FLOOR - top + 10) / 4);

                    for (let x = k.wall.x0 - 6; x <= k.wall.x1 + 6; x += 8)
                    {
                        pts.push([ x, y0 + Math.sin(x * 0.06 + v * 1.7) * 7 ]);
                    }

                    vineTube(c, pts, 7 - v * 0.6, o);
                }

                // Лиана обвивает мишку: петля по животику.
                const bx = k.BEAR.x;
                const loop = [];

                for (let j = 0; j <= 30; j++)
                {
                    const u = j / 30;
                    const x = bx - 60 + u * 120;
                    const y = top - 2 + Math.sin(u * Math.PI) * -12 + (u - 0.5) * 10;
                    loop.push([ x, y ]);
                }

                vineTube(c, loop, 7, o);
                leaf(c, bx - 30, top - 10, 16, -2.2, o);
                leaf(c, bx + 34, top - 12, 16, -0.9, o);

                // Усики-спирали тянутся вверх.
                [ [ 40, 30 ], [ 150, 22 ], [ 280, 34 ], [ 248, 18 ] ].forEach(([ x0, h ], i) =>
                {
                    const pts = [];

                    for (let j = 0; j <= 20; j++)
                    {
                        const u = j / 20;
                        pts.push([ x0 + Math.sin(u * 4 + i) * 5, top + 6 - u * h ]);
                    }

                    const [ ex, ey ] = pts[pts.length - 1];

                    for (let j = 1; j <= 14; j++)
                    {
                        const a = j / 14 * TAU * 1.2;
                        const rad = 7 * (1 - j / 18);
                        pts.push([ ex + Math.sin(a) * rad * (i % 2 ? 1 : -1), ey - 4 + (1 - Math.cos(a)) * -rad * 0.6 ]);
                    }

                    vineTube(c, pts, 3, o);
                });

                // Листья и цветы по кромке.
                for (let x = k.wall.x0 + 4; x < k.wall.x1; x += 19)
                {
                    leaf(c, x, top + 4 + r() * 8, 14 + r() * 7, -Math.PI / 2 + (r() - 0.5) * 2, o);
                }

                [ [ 70, 4, 7 ], [ 170, 12, 6 ], [ 262, 2, 8 ], [ 316, 14, 6 ], [ 120, 26, 5 ] ].forEach(([ x, dy, rad ], i) =>
                    flower(c, x, top + dy, rad, o.flowers[i % o.flowers.length], o.flowerCenter));

                if (o.fireflies)
                {
                    const rr2 = k.rng(77);

                    for (let j = 0; j < 12; j++)
                    {
                        const x = k.wall.x0 + rr2() * (k.wall.x1 - k.wall.x0);
                        const y = k.wall.y0 + 70 + rr2() * (top - k.wall.y0 - 70);
                        const g = c.createRadialGradient(x, y, 0, x, y, 8);
                        g.addColorStop(0, Mock.hexA(o.fireflies, 1));
                        g.addColorStop(1, Mock.hexA(o.fireflies, 0));
                        c.fillStyle = g;
                        c.fillRect(x - 8, y - 8, 16, 16);
                    }
                }
            }
        };
    }

    // ---------------- космос: пустота поднимается ----------------
    function cosmicVoid (o)
    {
        const surf = (k, lift = 0) => (x) => k.tY - lift + Math.sin(x * 0.035 + 0.6) * 4 + Math.sin(x * 0.09 + 2) * 2;

        return {
            wall (c, k)
            {
                // Струйки воздуха утекают в щель вентиляции.
                c.strokeStyle = Mock.hexA(o.air, 0.6);
                c.lineWidth = 2.2;
                c.lineCap = 'round';
                [ 0, 1, 2 ].forEach((i) =>
                {
                    c.beginPath();
                    c.moveTo(292 - i * 4, 112 + i * 9);
                    c.bezierCurveTo(270, 104 + i * 9, 262, 126 + i * 9, 236 - i * 6, 116 + i * 10);
                    c.stroke();
                });
            },
            draw (c, layer, k)
            {
                if (layer === 'back')
                {
                    surfacePath(c, surf(k, 8), k);
                    c.fillStyle = Mock.hexA(o.body, 0.85);
                    c.fill();

                    return;
                }

                if (layer !== 'front')
                {
                    return;
                }

                const f = surf(k);
                c.save();
                surfacePath(c, f, k);
                const g = c.createLinearGradient(0, k.tY, 0, k.FLOOR + 6);
                g.addColorStop(0, o.top);
                g.addColorStop(0.4, o.body);
                g.addColorStop(1, o.deep);
                c.fillStyle = g;
                c.fill();
                c.clip();
                const r = k.rng(5);

                for (let j = 0; j < 60; j++)
                {
                    const x = k.wall.x0 + r() * (k.wall.x1 - k.wall.x0);
                    const y = f(x) + 4 + r() * 50;
                    c.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.6})`;
                    c.beginPath();
                    c.arc(x, y, 0.6 + r() * 1.3, 0, TAU);
                    c.fill();
                }

                // Маленькая галактика-завиток.
                c.strokeStyle = Mock.hexA(o.rim, 0.35);
                c.lineWidth = 2;
                c.beginPath();

                for (let a = 0; a < TAU * 1.6; a += 0.2)
                {
                    c.lineTo(96 + Math.cos(a) * a * 2.2, k.tY + 22 + Math.sin(a) * a * 1);
                }

                c.stroke();
                c.restore();
                c.save();
                c.shadowColor = o.rim;
                c.shadowBlur = 18;
                strokeSurface(c, f, k, o.rim, 3.5);
                c.restore();
                // Иней-кристаллики по кромке.
                c.strokeStyle = Mock.hexA(o.rim, 0.9);
                c.lineWidth = 1.6;

                for (let x = k.wall.x0 + 8; x < k.wall.x1; x += 22)
                {
                    const y = f(x);
                    c.beginPath();
                    c.moveTo(x, y);
                    c.lineTo(x - 3, y - 7);
                    c.moveTo(x, y);
                    c.lineTo(x + 4, y - 9);
                    c.stroke();
                }
            }
        };
    }

    // ---------------- космос: пузырь воздуха сжимается ----------------
    function airBubble (o)
    {
        const radius = (k) => 238 - 156 * k.t;

        return {
            numeralOnTop: true,
            draw (c, layer, k)
            {
                if (layer !== 'front')
                {
                    return;
                }

                const R = radius(k);
                const cx = k.HEAD.x, cy = k.HEAD.y + 8;
                const w = k.wall;
                c.save();
                c.beginPath();
                c.rect(w.x0 - 2, w.y0 - 2, w.x1 - w.x0 + 4, w.y1 - w.y0 + 4);
                c.arc(cx, cy, R, 0, TAU, true);
                c.clip('evenodd');
                const g = c.createRadialGradient(cx, cy, R, cx, cy, R + 260);
                g.addColorStop(0, o.out0);
                g.addColorStop(1, o.out1);
                c.fillStyle = g;
                c.fillRect(w.x0 - 2, w.y0 - 2, w.x1 - w.x0 + 4, w.y1 - w.y0 + 4);

                if (o.nebula)
                {
                    o.nebula.forEach(([ x, y, rad, col ]) =>
                    {
                        const n = c.createRadialGradient(x, y, 0, x, y, rad);
                        n.addColorStop(0, Mock.hexA(col, 0.55));
                        n.addColorStop(1, Mock.hexA(col, 0));
                        c.fillStyle = n;
                        c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
                    });
                }

                const r = k.rng(8);

                for (let j = 0; j < 80; j++)
                {
                    const x = w.x0 + r() * (w.x1 - w.x0);
                    const y = w.y0 + r() * (w.y1 - w.y0);
                    const s = r();

                    if (s > 0.92)
                    {
                        c.fillStyle = o.starCol || '#FFFFFF';
                        Mock.star(c, x, y, 4.5, 1.8);
                    }
                    else
                    {
                        c.fillStyle = `rgba(255,255,255,${0.4 + s * 0.6})`;
                        c.beginPath();
                        c.arc(x, y, 0.7 + s * 1.2, 0, TAU);
                        c.fill();
                    }
                }

                // Плавающая в пустоте мелочь: болтик и печенька/планетка.
                if (o.floaters)
                {
                    o.floaters(c, k, R);
                }

                c.restore();
                // Сам пузырь: тонировка, ободок, блики.
                c.save();
                c.beginPath();
                c.arc(cx, cy, R, 0, TAU);
                c.fillStyle = Mock.hexA(o.tint, 0.1);
                c.fill();
                c.shadowColor = o.rimGlow || o.rim;
                c.shadowBlur = 16;
                c.strokeStyle = o.rim;
                c.lineWidth = 4;
                c.stroke();
                c.restore();
                c.strokeStyle = 'rgba(255,255,255,.85)';
                c.lineCap = 'round';
                c.lineWidth = 6;
                c.beginPath();
                c.arc(cx, cy, R - 10, Math.PI * 1.08, Math.PI * 1.36);
                c.stroke();
                c.lineWidth = 4;
                c.beginPath();
                c.arc(cx, cy, R - 10, Math.PI * 1.43, Math.PI * 1.5);
                c.stroke();
                c.fillStyle = 'rgba(255,255,255,.55)';
                c.beginPath();
                c.arc(cx + R * 0.62, cy + R * 0.55, 4, 0, TAU);
                c.fill();
            }
        };
    }

    window.Threats = { sand, snow, vines, cosmicVoid, airBubble, leaf, flower, vineTube };
})();
