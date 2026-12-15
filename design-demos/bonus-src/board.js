/* Плитки-бонусы и плитки-шалости: три варианта вида на настоящих плитках игры. */
(function ()
{
    const { TAU, rr, lin, rad, hexA, star, sparkle } = S;
    const H = HELP;
    const { fillE, line, INK, RAIN } = H;
    const COL = [ [ '#FF4D6D', '#A81E3E' ], [ '#3B9BFF', '#1B5FB8' ], [ '#3BC46A', '#1E7A3E' ], [ '#FFC23A', '#B8741A' ], [ '#B36BFF', '#6A2EB8' ] ];
    const cache = {};

    function canvas (w, h)
    {
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;

        return cv;
    }

    const TILE = window.TILE = {
        bitmap (i)
        {
            if (!cache[i])
            {
                cache[i] = canvas(128, 128);
                GameTile(cache[i].getContext('2d'), i);
            }

            return cache[i];
        }
    };

    // ---------- рисунки-значки в круге радиуса 50 ----------
    const fit = (k, x, y, f) => (c, t) =>
    {
        c.save();
        c.translate(x, y);
        c.scale(k, k);
        f(c, t);
        c.restore();
    };
    const ICON = {
        sub: fit(0.42, 2, 34, (c, t) => H.sub(c, t)),
        igloo: fit(0.44, 0, 34, (c, t) => H.igloo(c, t)),
        heli: fit(0.42, 12, 20, (c, t) => H.heli(c, t)),
        vacuum: fit(0.47, 14, 34, (c, t) => H.vacuum(c, t, -72, 4, 0)),
        alien: fit(0.5, -2, 42, (c, t) => H.alien(c, t)),
        dog: fit(0.56, -6, 38, (c, t) => H.dog(c, t)),
        gem: (c, t) => { c.save(); c.translate(0, -5); H.gem(c, 40, t); c.restore(); },
        candy (c)
        {
            c.save();
            c.rotate(-0.35);
            [ -1, 1 ].forEach((s) =>
            {
                c.fillStyle = '#16977A';
                c.beginPath();
                c.moveTo(s * 22, 0);
                c.lineTo(s * 48, -20);
                c.quadraticCurveTo(s * 40, 0, s * 48, 20);
                c.fill();
            });
            fillE(c, 0, 4, 29, 28, '#16977A');
            fillE(c, 0, 0, 29, 28, '#3BDDB0');
            c.save();
            c.beginPath();
            c.arc(0, 0, 28, 0, TAU);
            c.clip();
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 8;
            for (let i = 0; i < 5; i++)
            {
                const a = i / 5 * TAU;
                c.beginPath();
                c.arc(Math.cos(a) * 18, Math.sin(a) * 18, 18, a + 2.6, a + 4.2);
                c.stroke();
            }
            c.restore();
            fillE(c, -10, -14, 8, 4, 'rgba(255,255,255,.8)', -0.5);
            c.restore();
        },
        charge (c)
        {
            fillE(c, 0, 14, 28, 23, '#6A2EB8');
            fillE(c, 0, 10, 28, 23, '#B36BFF');
            [ [ -31, -10 ], [ -12, -27 ], [ 12, -27 ], [ 31, -10 ] ].forEach(([ x, y ]) => { fillE(c, x, y + 4, 10, 13, '#6A2EB8'); fillE(c, x, y, 10, 13, '#B36BFF'); });
            c.fillStyle = '#FFE14A';
            c.strokeStyle = INK;
            c.lineWidth = 6;
            c.lineJoin = 'round';
            c.beginPath();
            [ [ 6, -14 ], [ -14, 14 ], [ -2, 14 ], [ -7, 36 ], [ 15, 5 ], [ 3, 5 ] ].forEach(([ x, y ]) => c.lineTo(x, y));
            c.closePath();
            c.stroke();
            c.fill();
        },
        // Протечка: злючая капля с фитилём-обратным отсчётом (кольцо рисует плитка).
        leak (c, t)
        {
            c.save();
            c.translate(0, 4);
            const drop = () => { c.beginPath(); c.moveTo(0, -44); c.bezierCurveTo(12, -22, 33, -8, 33, 12); c.arc(0, 12, 33, 0, Math.PI); c.bezierCurveTo(-33, -8, -12, -22, 0, -44); };
            c.save();
            c.translate(0, 4);
            drop();
            c.fillStyle = '#0D5E9E';
            c.fill();
            c.restore();
            drop();
            c.fillStyle = '#4FC3F7';
            c.fill();
            fillE(c, -16, 0, 5, 10, 'rgba(255,255,255,.7)', 0.4);
            H.eye(c, -10, 11, 6);
            H.eye(c, 12, 11, 6);
            line(c, INK, 4.5, [ [ -20, -1 ], [ -5, 4 ] ]);
            line(c, INK, 4.5, [ [ 22, -1 ], [ 7, 4 ] ]);
            c.strokeStyle = INK;
            c.lineWidth = 4;
            c.beginPath();
            c.arc(1, 33, 8, 1.2 * Math.PI, 1.8 * Math.PI);
            c.stroke();
            c.restore();
        },
        // Липучка: розовая жвачка с сонными глазами.
        sticky (c, t)
        {
            [ [ '#B82E78', 4 ], [ '#FF7AB8', 0 ] ].forEach(([ col, d ]) =>
            {
                c.fillStyle = col;
                c.beginPath();
                c.moveTo(-42, -16 + d);
                c.bezierCurveTo(-40, -44 + d, 40, -44 + d, 42, -14 + d);
                c.bezierCurveTo(44, 6 + d, 34, 6 + d, 34, 22 + d);
                c.bezierCurveTo(34, 34 + d, 20, 34 + d, 20, 20 + d);
                c.bezierCurveTo(20, 8 + d, 8, 10 + d, 8, 26 + d);
                c.bezierCurveTo(8, 46 + d, -10, 46 + d, -10, 28 + d);
                c.bezierCurveTo(-10, 12 + d, -20, 8 + d, -22, 18 + d);
                c.bezierCurveTo(-26, 32 + d, -38, 26 + d, -36, 12 + d);
                c.bezierCurveTo(-36, 2 + d, -44, 0 + d, -42, -16 + d);
                c.fill();
            });
            fillE(c, -20, -27, 12, 5, 'rgba(255,255,255,.7)', -0.3);
            [ -12, 14 ].forEach((x) => { H.eye(c, x, -10, 6.5); c.fillStyle = '#E0559A'; c.fillRect(x - 8, -19, 16, 8); });
            fillE(c, 1, 2, 5, 4, INK);
        },
        // Хулиган: рогатый фиолетовый вихрастик с ухмылкой, меняет соседей местами.
        bully (c, t)
        {
            [ -1, 1 ].forEach((s) => { c.fillStyle = '#FFD23A'; c.beginPath(); c.moveTo(s * 14, -26); c.quadraticCurveTo(s * 34, -30, s * 32, -48); c.quadraticCurveTo(s * 44, -24, s * 28, -14); c.fill(); });
            fillE(c, 0, 8, 35, 32, '#B8430E');
            fillE(c, 0, 3, 35, 32, '#FF8A3A');
            fillE(c, -15, -15, 9, 5, 'rgba(255,255,255,.6)', -0.5);
            H.eye(c, -12, 0, 7);
            H.eye(c, 13, 0, 7);
            line(c, INK, 5, [ [ -24, -13 ], [ -6, -6 ] ]);
            line(c, INK, 5, [ [ 25, -13 ], [ 7, -6 ] ]);
            c.fillStyle = INK;
            c.beginPath();
            c.arc(1, 10, 15, 0.05, Math.PI - 0.25);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.fillRect(-4, 11, 9, 7);
        }
    };
    const BAD = { leak: 1, sticky: 1, bully: 1 };
    const stickers = {};

    /** Наклейка: рисунок с толстым вырубным контуром (печётся один раз). */
    function sticker (kind, edge)
    {
        const key = kind + edge;

        if (!stickers[key])
        {
            const N = 320, k = N / 130;
            const art = canvas(N, N), sil = canvas(N, N), out = canvas(N, N);
            const a = art.getContext('2d');
            a.translate(N / 2, N / 2);
            a.scale(k, k);
            ICON[kind](a, 0.6);
            const s = sil.getContext('2d');
            s.drawImage(art, 0, 0);
            s.globalCompositeOperation = 'source-in';
            s.fillStyle = edge;
            s.fillRect(0, 0, N, N);
            const o = out.getContext('2d');

            for (let i = 0; i < 28; i++)
            {
                const an = i / 28 * TAU;
                o.drawImage(sil, Math.cos(an) * 6.5 * k, Math.sin(an) * 6.5 * k);
            }

            o.drawImage(art, 0, 0);
            stickers[key] = out;
        }

        return stickers[key];
    }

    /** Маленький символ цвета в углу — чтобы цвет читался и без цвета. */
    function corner (c, color, x, y, s)
    {
        c.drawImage(TILE.bitmap(color), x - s / 2, y - s / 2, s, s);
    }

    /** Основа плитки без символа: цветное желе. */
    function blank (c, color)
    {
        const [ f, d ] = COL[color];
        c.fillStyle = d;
        rr(c, -62, -46, 124, 108, 33);
        c.fill();
        c.fillStyle = f;
        rr(c, -62, -62, 124, 109, 33);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,.35)';
        c.lineWidth = 5;
        rr(c, -55, -56, 110, 97, 27);
        c.stroke();
    }

    function rainbowTile (c, t)
    {
        c.fillStyle = INK;
        rr(c, -62, -46, 124, 108, 33);
        c.fill();
        const g = c.createLinearGradient(-62, -62, 62, 47);
        RAIN.forEach((col, i) => g.addColorStop(i / 5, col));
        c.fillStyle = g;
        rr(c, -62, -62, 124, 109, 33);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,.7)';
        c.lineWidth = 5;
        rr(c, -55, -56, 110, 97, 27);
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,.4)';
        rr(c, -46, -51, 92, 26, 13);
        c.fill();
        c.save();
        c.translate(0, -2);
        H.gem(c, 37, t);
        c.restore();
    }

    /** Кольцо-фитиль у протечки: сколько осталось до «ой». */
    function fuse (c, u, x, y, r)
    {
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(255,255,255,.25)';
        c.lineWidth = 8;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.stroke();
        c.strokeStyle = u < 0.3 ? '#FF4D6D' : '#FFE14A';
        c.beginPath();
        c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * u);
        c.stroke();
    }

    /** Плитка с сюрпризом; размер 128, центр в (0, 0). */
    function surprise (c, variant, color, kind, t)
    {
        if (kind === 'gem')
        {
            rainbowTile(c, t);

            return;
        }

        const bad = BAD[kind];
        const left = 1 - ((t / 8) % 1);
        blank(c, color);

        if (variant === 'A')
        {
            // Капсула: стеклянный шарик из игрушечного автомата.
            const cy = -8;
            fillE(c, 0, cy + 5, 52, 52, hexA(COL[color][1], 0.9));
            c.fillStyle = bad ? rad(c, -10, cy - 14, 6, 56, [ [ 0, '#6A4A7A' ], [ 1, '#2A1738' ] ]) : rad(c, -10, cy - 14, 6, 56, [ [ 0, '#FFFFFF' ], [ 1, '#CFF3FF' ] ]);
            c.beginPath();
            c.arc(0, cy, 51, 0, TAU);
            c.fill();
            c.save();
            c.beginPath();
            c.arc(0, cy, 51, 0, TAU);
            c.clip();
            c.translate(0, cy + Math.sin(t * 2.4) * 2);
            c.scale(0.86, 0.86);
            ICON[kind](c, t);
            c.restore();
            c.strokeStyle = 'rgba(255,255,255,.9)';
            c.lineWidth = 6;
            c.lineCap = 'round';
            c.beginPath();
            c.arc(0, cy, 42, -2.75, -2.05);
            c.stroke();
            if (kind === 'leak') fuse(c, left, 0, cy, 51);
            corner(c, color, 43, 41, 42);
        }
        else if (variant === 'B')
        {
            // Наклейка: предмет с белым контуром вылезает за плитку.
            const bob = 1 + Math.sin(t * 2.6) * 0.025;
            c.save();
            c.translate(0, -9);
            c.rotate(bad ? 0.06 : -0.07);
            c.scale(bob * 1.14, bob * 1.14);
            c.globalAlpha = 0.28;
            c.drawImage(sticker(kind, '#0B2E33'), -65 + 2, -65 + 6, 130, 130);
            c.globalAlpha = 1;
            c.drawImage(sticker(kind, bad ? '#2A1738' : '#FFFFFF'), -65, -65, 130, 130);
            c.restore();
            if (kind === 'leak') fuse(c, left, 42, -42, 15);
            corner(c, color, -44, 42, 40);
        }
        else
        {
            // Коробочка: утопленное окошко, внутри — игрушка.
            c.fillStyle = COL[color][1];
            rr(c, -48, -50, 96, 88, 23);
            c.fill();
            c.fillStyle = bad ? '#3A2348' : lin(c, -46, 38, [ [ 0, '#FFE9BE' ], [ 1, '#FFF7E6' ] ]);
            rr(c, -48, -44, 96, 82, 21);
            c.fill();
            c.save();
            rr(c, -48, -44, 96, 82, 21);
            c.clip();
            c.translate(0, -2);
            c.scale(0.8, 0.8);
            ICON[kind](c, t);
            c.restore();
            if (kind === 'leak') fuse(c, left, 40, -42, 14);
        }
    }

    const GRID = [
        [ 0, 3, 1, 4, 2, 0 ],
        [ 1, 2, 0, 3, 1, 4 ],
        [ 4, 1, 3, 2, 0, 3 ],
        [ 2, 0, 4, 1, 3, 2 ]
    ];
    // Где лежат сюрпризы на образце (в игре — не больше одного бонуса и одной шалости сразу).
    const AT = { '0-1': 'sub', '1-3': 'dog', '2-1': 'alien', '1-5': 'heli', '3-4': 'leak', '3-2': 'gem', '2-4': 'sticky', '0-4': 'igloo' };

    window.drawBoard = function (c, variant, t)
    {
        const n = 6, m = 4, cell = 60;
        c.fillStyle = '#0B3F49';
        rr(c, 0, 4, n * cell + 20, m * cell + 20, 24);
        c.fill();
        c.fillStyle = '#176574';
        rr(c, 0, 0, n * cell + 20, m * cell + 18, 24);
        c.fill();

        for (let pass = 0; pass < 2; pass++)
        {
            for (let r = 0; r < m; r++)
            {
                for (let q = 0; q < n; q++)
                {
                    const x = 10 + q * cell + cell / 2, y = 9 + r * cell + cell / 2;
                    const kind = AT[`${r}-${q}`];

                    if (pass === 0)
                    {
                        c.fillStyle = 'rgba(255,255,255,.13)';
                        rr(c, x - 28, y - 28, 56, 56, 15);
                        c.fill();

                        if (!kind)
                        {
                            c.drawImage(TILE.bitmap(GRID[r][q]), x - 26, y - 26, 52, 52);
                        }
                    }
                    else if (kind)
                    {
                        c.save();
                        c.translate(x, y);
                        c.scale(52 / 128, 52 / 128);
                        surprise(c, variant, GRID[r][q], kind, t);
                        c.restore();
                    }
                }
            }
        }
    };
    window.drawBoard.W = 380;
    window.drawBoard.H = 264;
    window.drawSurprise = surprise;
})();
