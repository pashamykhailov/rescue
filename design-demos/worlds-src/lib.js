/* Общая рисовалка экранов уровня для макетов новых миров (Canvas 2D).
   Экран 360×640 логических px: HUD, комната с мишкой и угрозой, огромная цифра, колба, верх поля. */
(function ()
{
    const TAU = Math.PI * 2;
    const W = 360, H = 640;
    const FONT = '"Segoe UI Black","Arial Black","Inter Display",Inter,system-ui,sans-serif';
    const ROOM = { x0: 8, y0: 8, x1: 352, y1: 374, wall: { x0: 18, y0: 18, x1: 342, y1: 360 } };
    const BEAR = { x: 214, y: 352, s: 0.95 };
    const FLOOR = 352, CHEST = FLOOR - 46 * BEAR.s, CHIN = FLOOR - 67.5 * BEAR.s;
    const HEAD = { x: BEAR.x, y: FLOOR - 118 * BEAR.s };
    const TILES = [
        { base: '#ff5468', dark: '#c42446', light: '#ff9aa8' },
        { base: '#2f8cff', dark: '#1a55c4', light: '#8cc0ff' },
        { base: '#5bcf3a', dark: '#2c8f22', light: '#a8ee88' },
        { base: '#ffc93a', dark: '#d4860e', light: '#ffe7a0' },
        { base: '#a65cff', dark: '#6a2ed0', light: '#d4aaff' }
    ];
    const BOARD = [
        [ 3, 2, 3, 1, 3, 3, 1 ], [ 3, 1, 2, 3, 1, 1, 0 ], [ 2, 3, 0, 0, 2, 1, 1 ], [ 1, 4, 3, 0, 4, 3, 2 ],
        [ 0, 0, 3, 1, 3, 2, 0 ], [ 4, 1, 2, 0, 2, 4, 1 ]
    ];

    function rng (seed)
    {
        let s = seed >>> 0 || 1;

        return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    }

    function rr (c, x, y, w, h, r)
    {
        r = Math.max(0, Math.min(r, w / 2, h / 2));
        c.beginPath();
        c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r);
        c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r);
        c.arcTo(x, y, x + w, y, r);
        c.closePath();
    }

    function threatY (t)
    {
        return t <= 0.6 ? FLOOR - (FLOOR - CHEST) * (t / 0.6) : CHEST - (CHEST - CHIN) * ((t - 0.6) / 0.4);
    }

    function hexA (hex, a)
    {
        const n = parseInt(hex.slice(1), 16);

        return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    }

    // ---------- символы и фишки ----------
    function symbol (c, kind, u)
    {
        c.beginPath();

        switch (kind)
        {
            case 0:
                c.moveTo(0, u * 0.92);
                c.bezierCurveTo(-u * 1.3, u * 0.05, -u * 0.9, -u * 1.08, 0, -u * 0.42);
                c.bezierCurveTo(u * 0.9, -u * 1.08, u * 1.3, u * 0.05, 0, u * 0.92);
                break;
            case 1:
                c.moveTo(0, -u * 1.08);
                c.bezierCurveTo(u * 0.35, -u * 0.58, u * 0.8, -u * 0.12, u * 0.8, u * 0.3);
                c.arc(0, u * 0.3, u * 0.8, 0, Math.PI);
                c.bezierCurveTo(-u * 0.8, -u * 0.12, -u * 0.35, -u * 0.58, 0, -u * 1.08);
                break;
            case 2:
                c.moveTo(0, -u * 0.92);
                c.lineTo(u * 0.98, u * 0.74);
                c.lineTo(-u * 0.98, u * 0.74);
                break;
            case 3:
                for (let i = 0; i < 10; i++)
                {
                    const a = -Math.PI / 2 + (i * Math.PI) / 5;
                    const r = i % 2 ? u * 0.47 : u * 1.05;
                    c.lineTo(Math.cos(a) * r, Math.sin(a) * r + u * 0.06);
                }

                break;
            default:
                c.moveTo(0, -u * 1.02);
                c.lineTo(u * 0.8, 0);
                c.lineTo(0, u * 1.02);
                c.lineTo(-u * 0.8, 0);
        }

        c.closePath();
    }

    function tile (c, cx, bottom, S, color)
    {
        const p = TILES[color];
        const th = S * 0.12, faceH = S - th, L = cx - S / 2, fy = bottom - S, R = S * 0.27;
        c.fillStyle = p.dark;
        rr(c, L, fy + faceH * 0.4, S, S - faceH * 0.4, R);
        c.fill();
        const g = c.createLinearGradient(0, fy, 0, fy + faceH);
        g.addColorStop(0, p.light);
        g.addColorStop(0.32, p.base);
        g.addColorStop(1, p.base);
        c.fillStyle = g;
        rr(c, L, fy, S, faceH, R);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,.32)';
        c.lineWidth = S * 0.045;
        rr(c, L + S * 0.06, fy + S * 0.05, S * 0.88, faceH - S * 0.1, R * 0.8);
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,.45)';
        rr(c, L + S * 0.13, fy + S * 0.09, S * 0.74, faceH * 0.3, S * 0.14);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.95)';
        c.beginPath();
        c.arc(L + S * 0.2, fy + S * 0.19, S * 0.055, 0, TAU);
        c.fill();
        c.save();
        c.translate(cx, fy + faceH * 0.58);
        c.lineJoin = 'round';
        c.save();
        c.translate(0, S * 0.045);
        symbol(c, color, S * 0.24);
        c.fillStyle = p.dark;
        c.fill();
        c.restore();
        symbol(c, color, S * 0.24);
        c.fillStyle = '#fff';
        c.fill();
        c.strokeStyle = '#fff';
        c.lineWidth = S * 0.05;
        c.stroke();
        c.restore();
    }

    // ---------- желейные плашки ----------
    function pill (c, x, y, w, h, face, dark, r)
    {
        c.fillStyle = dark;
        rr(c, x, y + 5, w, h, r);
        c.fill();
        c.fillStyle = face;
        rr(c, x, y, w, h, r);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.22)';
        rr(c, x + 6, y + 4, w - 12, h * 0.32, r * 0.6);
        c.fill();
    }

    function text (c, s, x, y, size, col, align = 'center', weight = '900')
    {
        c.font = `${weight} ${size}px ${FONT}`;
        c.textAlign = align;
        c.textBaseline = 'middle';
        c.fillStyle = col;
        c.fillText(s, x, y);
    }

    function pawMark (c, x, y, s, col)
    {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y + s * 0.35, s * 0.62, s * 0.5, 0, 0, TAU);
        c.fill();
        [ [ -0.62, -0.3 ], [ -0.22, -0.68 ], [ 0.22, -0.68 ], [ 0.62, -0.3 ] ].forEach(([ dx, dy ]) =>
        {
            c.beginPath();
            c.ellipse(x + dx * s, y + dy * s, s * 0.22, s * 0.27, 0, 0, TAU);
            c.fill();
        });
    }

    function hud (c, T)
    {
        const h = T.hud;
        // Лапка-батарейка.
        pill(c, 14, 16, 140, 34, h.pill, h.pillDark, 17);
        c.fillStyle = '#3BDDB0';
        c.beginPath();
        c.arc(32, 33, 19, 0, TAU);
        c.fill();
        c.fillStyle = '#1BA584';
        c.beginPath();
        c.arc(32, 35, 15, 0, TAU);
        c.fill();
        pawMark(c, 32, 33, 11, '#FFF3DA');

        for (let i = 0; i < 5; i++)
        {
            c.fillStyle = i < 2 ? '#3BDDB0' : 'rgba(0,0,0,.28)';
            rr(c, 58 + i * 18, 25, 14, 17, 4);
            c.fill();
        }

        pill(c, 166, 16, 92, 34, '#FFF3DA', '#E2C79C', 14);
        c.strokeStyle = '#0B2E33';
        c.lineWidth = 2.6;
        c.beginPath();
        c.arc(184, 34, 8, 0, TAU);
        c.stroke();
        c.beginPath();
        c.moveTo(184, 34);
        c.lineTo(184, 29);
        c.moveTo(184, 34);
        c.lineTo(188, 36);
        c.stroke();
        text(c, '1:25', 221, 33, 21, '#0B2E33');
        pill(c, 306, 16, 40, 34, '#FFF3DA', '#E2C79C', 14);
        c.fillStyle = '#0B2E33';
        rr(c, 318, 25, 5, 16, 2);
        c.fill();
        rr(c, 328, 25, 5, 16, 2);
        c.fill();
    }

    function goalChip (c, T)
    {
        pill(c, 24, 66, 120, 30, '#FFF3DA', '#E2C79C', 12);
        text(c, 'Собирай:', 32, 81, 13, '#0B2E33', 'left', '800');
        tile(c, 124, 94, 24, T.target);
    }

    function flask (c, T, t)
    {
        const h = T.hud;
        const x = 318, top = 150, bot = 352, w = 22;
        const yAt = (v) => bot - (bot - top) * v;
        c.fillStyle = h.flaskDark;
        rr(c, x - w / 2 - 4, top - 4, w + 8, bot - top + 8, 15);
        c.fill();
        c.fillStyle = '#F3E7D0';
        rr(c, x - w / 2, top, w, bot - top, 11);
        c.fill();
        c.save();
        rr(c, x - w / 2, top, w, bot - top, 11);
        c.clip();
        const g = c.createLinearGradient(0, yAt(t), 0, bot);
        g.addColorStop(0, h.gaugeLight);
        g.addColorStop(1, h.gauge);
        c.fillStyle = g;
        c.fillRect(x - w / 2, yAt(t), w, bot);
        c.fillStyle = 'rgba(255,255,255,.35)';
        c.fillRect(x - w / 2 + 4, top + 6, 4, bot - top - 12);
        c.restore();
        const py = yAt(0.6);
        c.strokeStyle = h.alarm;
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(x - 30, py);
        c.lineTo(x + w / 2, py);
        c.stroke();
        pill(c, x - 58, py - 11, 38, 20, h.alarm, h.alarmDark, 8);
        text(c, '60%', x - 39, py - 1, 11, '#FFF3DA');
        pill(c, x - 22, top - 34, 44, 22, h.pill, h.pillDark, 9);
        text(c, `${Math.round(t * 100)}%`, x, top - 23, 12, '#FFF3DA');
    }

    // ---------- комната ----------
    function roomFrame (c, T)
    {
        const r = ROOM;
        c.fillStyle = T.frameDark;
        rr(c, r.x0, r.y0 + 6, r.x1 - r.x0, r.y1 - r.y0, 26);
        c.fill();
        c.fillStyle = T.frame;
        rr(c, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, 26);
        c.fill();
        c.strokeStyle = T.frameLight;
        c.lineWidth = 3;
        rr(c, r.x0 + 3, r.y0 + 3, r.x1 - r.x0 - 6, r.y1 - r.y0 - 6, 23);
        c.stroke();
    }

    function clipWall (c)
    {
        const w = ROOM.wall;
        rr(c, w.x0, w.y0, w.x1 - w.x0, w.y1 - w.y0, 16);
        c.clip();
    }

    function stripes (c, col, step, width)
    {
        const w = ROOM.wall;
        c.fillStyle = col;

        for (let x = w.x0; x < w.x1; x += step)
        {
            c.fillRect(x, w.y0, width, w.y1 - w.y0);
        }
    }

    function garland (c, G)
    {
        const w = ROOM.wall;
        const y0 = w.y0 + 46;
        const pts = [];

        for (let i = 0; i <= 40; i++)
        {
            const u = i / 40;
            pts.push([ w.x0 + 130 + (w.x1 - w.x0 - 130) * u, y0 + Math.sin(u * Math.PI * 2) * 6 + Math.sin(u * Math.PI) * 6 ]);
        }

        c.strokeStyle = G.wire;
        c.lineWidth = 1.6;
        c.beginPath();
        pts.forEach(([ x, y ], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();

        for (let i = 2; i < 40; i += 4)
        {
            const [ x, y ] = pts[i];
            const col = G.colors[(i / 4 | 0) % G.colors.length];

            if (G.type === 'flags')
            {
                c.fillStyle = col;
                c.beginPath();
                c.moveTo(x - 7, y);
                c.lineTo(x + 7, y);
                c.lineTo(x, y + 14);
                c.fill();
            }
            else if (G.type === 'lights')
            {
                const g = c.createRadialGradient(x, y + 7, 0, x, y + 7, 14);
                g.addColorStop(0, hexA(col, 0.55));
                g.addColorStop(1, hexA(col, 0));
                c.fillStyle = g;
                c.fillRect(x - 14, y - 7, 28, 28);
                c.fillStyle = col;
                c.beginPath();
                c.ellipse(x, y + 7, 3.6, 5, 0, 0, TAU);
                c.fill();
            }
            else if (G.type === 'lanterns')
            {
                const g = c.createRadialGradient(x, y + 10, 0, x, y + 10, 20);
                g.addColorStop(0, hexA(col, 0.5));
                g.addColorStop(1, hexA(col, 0));
                c.fillStyle = g;
                c.fillRect(x - 20, y - 10, 40, 40);
                c.fillStyle = col;
                rr(c, x - 5, y + 3, 10, 14, 4);
                c.fill();
                c.fillStyle = G.wire;
                c.fillRect(x - 3, y + 1, 6, 3);
            }
            else if (G.type === 'candy')
            {
                c.save();
                c.translate(x, y + 9);
                c.rotate(i * 0.3);
                c.fillStyle = col;
                c.beginPath();
                c.ellipse(0, 0, 7, 5, 0, 0, TAU);
                c.fill();
                c.beginPath();
                c.moveTo(-6, 0);
                c.lineTo(-12, -5);
                c.lineTo(-12, 5);
                c.moveTo(6, 0);
                c.lineTo(12, -5);
                c.lineTo(12, 5);
                c.fill();
                c.fillStyle = 'rgba(255,255,255,.6)';
                c.fillRect(-2, -4, 2, 8);
                c.restore();
            }
            else if (G.type === 'leaves')
            {
                c.save();
                c.translate(x, y);
                c.rotate(0.3 * Math.sin(i));
                c.fillStyle = col;
                c.beginPath();
                c.ellipse(0, 12, 6, 12, 0, 0, TAU);
                c.fill();
                c.strokeStyle = 'rgba(0,0,0,.2)';
                c.beginPath();
                c.moveTo(0, 2);
                c.lineTo(0, 22);
                c.stroke();
                c.restore();
            }
            else if (G.type === 'stars')
            {
                c.save();
                c.translate(x, y + 9);
                const g = c.createRadialGradient(0, 0, 0, 0, 0, 14);
                g.addColorStop(0, hexA(col, 0.6));
                g.addColorStop(1, hexA(col, 0));
                c.fillStyle = g;
                c.fillRect(-14, -14, 28, 28);
                c.fillStyle = col;
                star(c, 0, 0, 6, 2.6);
                c.restore();
            }
        }
    }

    function star (c, x, y, r, ri, k = 5)
    {
        c.beginPath();

        for (let i = 0; i < k * 2; i++)
        {
            const a = -Math.PI / 2 + (i * Math.PI) / k;
            const rad = i % 2 ? ri : r;
            c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
        }

        c.closePath();
        c.fill();
    }

    function sparkle (c, x, y, r, col)
    {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x, y - r);
        c.quadraticCurveTo(x, y, x + r, y);
        c.quadraticCurveTo(x, y, x, y + r);
        c.quadraticCurveTo(x, y, x - r, y);
        c.quadraticCurveTo(x, y, x, y - r);
        c.fill();
    }

    // ---------- огромная цифра ----------
    function numeral (c, T, t)
    {
        const N = T.numeral;
        const s = `${Math.round(t * 100)}`;
        c.save();
        c.font = `900 84px ${FONT}`;
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        const x = 26, y = 314;
        const w = c.measureText(s).width;

        if (N.glow)
        {
            c.shadowColor = N.glow;
            c.shadowBlur = 22;
        }

        c.fillStyle = N.shade;
        c.fillText(s, x + 3, y + 4);
        c.shadowBlur = 0;
        c.fillStyle = N.fill;
        c.fillText(s, x, y);
        c.lineWidth = 3;
        c.strokeStyle = N.stroke;
        c.strokeText(s, x, y);
        c.font = `900 30px ${FONT}`;
        c.fillStyle = N.fill;
        c.fillText('%', x + w + 4, y - 50);
        c.restore();

        if (N.cap)
        {
            N.cap(c, x, y - 70, w);
        }

        return { x, y, w };
    }

    // ---------- поле ----------
    function board (c, T)
    {
        const B = T.board;
        const x0 = 10, y0 = 392, S = 46, gap = 2, cols = 7;
        const w = cols * (S + gap) + 10;
        c.fillStyle = B.trayDark;
        rr(c, x0 - 2, y0 + 6, w + 4, 300, 22);
        c.fill();
        c.fillStyle = B.tray;
        rr(c, x0 - 2, y0, w + 4, 300, 22);
        c.fill();
        c.strokeStyle = B.trayLight;
        c.lineWidth = 3;
        rr(c, x0 + 1, y0 + 3, w - 2, 294, 20);
        c.stroke();

        for (let r = 0; r < BOARD.length; r++)
        {
            for (let q = 0; q < cols; q++)
            {
                const cx = x0 + 7 + q * (S + gap) + S / 2;
                const bottom = y0 + 8 + (r + 1) * (S + gap);
                c.fillStyle = (r + q) % 2 ? B.cellA : B.cellB;
                rr(c, cx - S / 2, bottom - S, S, S, 9);
                c.fill();
                tile(c, cx, bottom - 1, S - 3, BOARD[r][q] % T.colors);
            }
        }
    }

    function background (c, T)
    {
        const B = T.board;
        c.fillStyle = B.bg;
        c.fillRect(0, 0, W, H);
        c.save();
        c.strokeStyle = B.bgStripe;
        c.lineWidth = 18;

        for (let i = -H; i < W + H; i += 44)
        {
            c.beginPath();
            c.moveTo(i, 0);
            c.lineTo(i + H, H);
            c.stroke();
        }

        c.restore();
    }

    /**
     * Рисует экран. T — тема мира в направлении, t — угроза 0..1, state — состояние мишки.
     * threat(c, layer, ctx): layer = 'back' | 'front' | 'over'.
     */
    function drawScreen (c, T, t, state)
    {
        const st = state || (t > 0.6 ? 'panic' : 'calm');
        const tY = threatY(t);
        const ctx = { t, tY, W, H, FLOOR, CHEST, CHIN, HEAD, BEAR, wall: ROOM.wall, rng, rr, hexA, sparkle, star, TAU };
        background(c, T);
        roomFrame(c, T);
        c.save();
        clipWall(c);
        T.wall(c, ctx);

        if (T.garland)
        {
            garland(c, T.garland);
        }

        if (T.threat.wall)
        {
            T.threat.wall(c, ctx);
        }

        const onTop = T.threat.numeralOnTop;

        if (!onTop)
        {
            ctx.num = numeral(c, T, t);
        }

        // Пунктир порога паники.
        c.setLineDash([ 8, 7 ]);
        c.strokeStyle = hexA(T.hud.alarm, 0.7);
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(ROOM.wall.x0 + 6, CHEST);
        c.lineTo(ROOM.wall.x1 - 40, CHEST);
        c.stroke();
        c.setLineDash([]);
        T.threat.draw(c, 'back', ctx);
        Bear.draw(c, T.outfit, st, BEAR.x, BEAR.y, BEAR.s);
        T.threat.draw(c, 'front', ctx);

        if (onTop)
        {
            ctx.num = numeral(c, T, t);
        }

        c.restore();
        T.threat.draw(c, 'over', ctx);
        goalChip(c, T);
        flask(c, T, t);
        hud(c, T);
        board(c, T);
    }

    function makeCanvas (w, h, dpr)
    {
        const cv = document.createElement('canvas');
        cv.width = w * dpr;
        cv.height = h * dpr;
        cv.style.width = `${w}px`;
        cv.style.height = `${h}px`;

        return cv;
    }

    /** Карточка мира: большой экран + три состояния угрозы. */
    function worldCard (T)
    {
        const dpr = 2;
        const card = document.createElement('figure');
        card.className = 'world';
        const big = makeCanvas(W, H, dpr);
        const bc = big.getContext('2d');
        bc.scale(dpr, dpr);
        drawScreen(bc, T, T.demoT ?? 0.52);
        const phone = document.createElement('div');
        phone.className = 'phone';
        phone.appendChild(big);
        card.appendChild(phone);
        const strip = document.createElement('div');
        strip.className = 'states';
        [ [ 0.12, 'начало' ], [ 0.6, '60% — паника' ], [ 0.95, 'на волоске' ] ].forEach(([ v, label ]) =>
        {
            const tmp = makeCanvas(W, H, dpr);
            const tc = tmp.getContext('2d');
            tc.scale(dpr, dpr);
            drawScreen(tc, T, v, v >= 0.6 ? 'panic' : 'calm');
            const crop = makeCanvas(W, 380, dpr);
            crop.style.width = '112px';
            crop.style.height = '118px';
            crop.getContext('2d').drawImage(tmp, 0, 0, W * dpr, 380 * dpr, 0, 0, W * dpr, 380 * dpr);
            const f = document.createElement('div');
            f.className = 'state';
            f.appendChild(crop);
            const l = document.createElement('span');
            l.textContent = label;
            f.appendChild(l);
            strip.appendChild(f);
        });
        card.appendChild(strip);
        const cap = document.createElement('figcaption');
        cap.innerHTML = `<b>${T.name}</b><span class="hero">Лапкинс: ${T.heroName}</span><p>${T.note}</p>`;
        card.appendChild(cap);

        return card;
    }

    window.Mock = { drawScreen, worldCard, threatY, tile, rr, hexA, rng, sparkle, star, TAU, W, H, FLOOR, CHEST, CHIN, HEAD, BEAR, ROOM, stripes, FONT };
})();
