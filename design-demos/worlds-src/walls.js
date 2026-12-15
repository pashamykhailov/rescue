/* Стены комнат и виды в окнах для макетов новых миров. */
(function ()
{
    const { TAU, rr, hexA } = Mock;

    function base (c, k, col, stripe, step = 26, width = 13)
    {
        const w = k.wall;
        c.fillStyle = col;
        c.fillRect(w.x0, w.y0, w.x1 - w.x0, w.y1 - w.y0);

        if (stripe)
        {
            c.fillStyle = stripe;

            for (let x = w.x0; x < w.x1; x += step)
            {
                c.fillRect(x, w.y0, width, w.y1 - w.y0);
            }
        }
    }

    function topShade (c, k, col, a, h)
    {
        const w = k.wall;
        const g = c.createLinearGradient(0, w.y0, 0, w.y0 + h);
        g.addColorStop(0, hexA(col, a));
        g.addColorStop(1, hexA(col, 0));
        c.fillStyle = g;
        c.fillRect(w.x0, w.y0, w.x1 - w.x0, h);
    }

    /** Арочное окно: рама, вид (scene), перекладина, подоконник. */
    function archWindow (c, x, y, w, h, frame, frameDark, scene)
    {
        const path = () =>
        {
            c.beginPath();
            c.moveTo(x, y + h);
            c.lineTo(x, y + w / 2);
            c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
            c.lineTo(x + w, y + h);
            c.closePath();
        };

        c.save();
        path();
        c.clip();
        scene(c, x, y, w, h);
        c.restore();
        path();
        c.strokeStyle = frameDark;
        c.lineWidth = 9;
        c.stroke();
        path();
        c.strokeStyle = frame;
        c.lineWidth = 6;
        c.stroke();
        c.strokeStyle = frame;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(x + w / 2, y + 2);
        c.lineTo(x + w / 2, y + h);
        c.moveTo(x, y + h * 0.58);
        c.lineTo(x + w, y + h * 0.58);
        c.stroke();
        c.fillStyle = frameDark;
        rr(c, x - 8, y + h - 1, w + 16, 10, 4);
        c.fill();
        c.fillStyle = frame;
        rr(c, x - 8, y + h - 3, w + 16, 8, 4);
        c.fill();
    }

    function porthole (c, x, y, r, frame, frameDark, scene)
    {
        c.save();
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.clip();
        scene(c, x - r, y - r, r * 2, r * 2);
        c.restore();
        c.strokeStyle = frameDark;
        c.lineWidth = 12;
        c.beginPath();
        c.arc(x, y, r + 1, 0, TAU);
        c.stroke();
        c.strokeStyle = frame;
        c.lineWidth = 8;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.stroke();

        for (let i = 0; i < 8; i++)
        {
            const a = i / 8 * TAU;
            c.fillStyle = frameDark;
            c.beginPath();
            c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 2.2, 0, TAU);
            c.fill();
        }

        c.strokeStyle = 'rgba(255,255,255,.5)';
        c.lineWidth = 3;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(x, y, r - 8, Math.PI * 1.1, Math.PI * 1.4);
        c.stroke();
    }

    function sky (c, x, y, w, h, top, bot)
    {
        const g = c.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, top);
        g.addColorStop(1, bot);
        c.fillStyle = g;
        c.fillRect(x, y, w, h);
    }

    function dune (c, x, y, w, h, yy, amp, col, phase)
    {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x, y + h);

        for (let i = 0; i <= 20; i++)
        {
            const u = i / 20;
            c.lineTo(x + u * w, yy + Math.sin(u * 5 + phase) * amp);
        }

        c.lineTo(x + w, y + h);
        c.fill();
    }

    function cactus (c, x, y, s, col, dark)
    {
        c.lineCap = 'round';
        [ [ dark, 8 * s + 3 ], [ col, 8 * s ] ].forEach(([ cc, lw ]) =>
        {
            c.strokeStyle = cc;
            c.lineWidth = lw;
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x, y - 34 * s);
            c.moveTo(x, y - 14 * s);
            c.lineTo(x - 9 * s, y - 14 * s);
            c.lineTo(x - 9 * s, y - 24 * s);
            c.moveTo(x, y - 20 * s);
            c.lineTo(x + 9 * s, y - 20 * s);
            c.lineTo(x + 9 * s, y - 30 * s);
            c.stroke();
        });
    }

    function peaks (c, x, y, w, h, base, cols, capCol)
    {
        cols.forEach((col, li) =>
        {
            const yy = base + li * 14;
            c.fillStyle = col;
            c.beginPath();
            c.moveTo(x, y + h);

            for (let i = 0; i <= 4; i++)
            {
                const px = x + (i / 4) * w + (li ? 12 : 0);
                c.lineTo(px - w / 8, yy + 26);
                c.lineTo(px, yy - 8 + (i % 2) * 14 - li * 2);
            }

            c.lineTo(x + w, y + h);
            c.fill();
        });

        if (capCol)
        {
            c.fillStyle = capCol;

            for (let i = 0; i <= 4; i++)
            {
                const px = x + (i / 4) * w;
                const py = base - 8 + (i % 2) * 14;
                c.beginPath();
                c.moveTo(px, py);
                c.lineTo(px - 9, py + 11);
                c.lineTo(px - 3, py + 8);
                c.lineTo(px + 2, py + 12);
                c.lineTo(px + 9, py + 10);
                c.closePath();
                c.fill();
            }
        }
    }

    function pine (c, x, y, s, col)
    {
        c.fillStyle = col;
        [ 0, 1, 2 ].forEach((i) =>
        {
            c.beginPath();
            c.moveTo(x, y - (30 - i * 8) * s);
            c.lineTo(x + (8 + i * 3) * s, y - (14 - i * 7) * s);
            c.lineTo(x - (8 + i * 3) * s, y - (14 - i * 7) * s);
            c.fill();
        });
    }

    function planet (c, x, y, r, col, dark, ring)
    {
        const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
        g.addColorStop(0, col);
        g.addColorStop(1, dark);
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();

        if (ring)
        {
            c.strokeStyle = ring;
            c.lineWidth = 3;
            c.beginPath();
            c.ellipse(x, y, r * 1.7, r * 0.45, -0.3, 0, TAU);
            c.stroke();
        }
    }

    function starsIn (c, x, y, w, h, n, seed, col = '#FFFFFF')
    {
        const r = Mock.rng(seed);

        for (let i = 0; i < n; i++)
        {
            c.fillStyle = hexA(col, 0.5 + r() * 0.5);
            c.beginPath();
            c.arc(x + r() * w, y + r() * h, 0.6 + r() * 1.2, 0, TAU);
            c.fill();
        }
    }

    function monstera (c, x, y, s, rot, col)
    {
        // Резной лист: веер лопастей от средней жилки (без вырезания — стена под листом не страдает).
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        c.scale(s, s);
        c.fillStyle = col;

        for (let i = -4; i <= 4; i++)
        {
            const a = i * 0.32;
            c.save();
            c.translate(0, 4);
            c.rotate(a);
            c.beginPath();
            c.ellipse(0, -18, 6.5, 19 - Math.abs(i) * 1.2, 0, 0, TAU);
            c.fill();
            c.restore();
        }

        c.beginPath();
        c.ellipse(0, 2, 11, 9, 0, 0, TAU);
        c.fill();
        c.fillRect(-1.5, 4, 3, 26);
        c.restore();
    }

    function snowflake (c, x, y, r, col)
    {
        c.strokeStyle = col;
        c.lineWidth = 2;
        c.lineCap = 'round';

        for (let i = 0; i < 6; i++)
        {
            const a = i / 6 * TAU;
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
            c.moveTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55);
            c.lineTo(x + Math.cos(a + 0.5) * r * 0.8, y + Math.sin(a + 0.5) * r * 0.8);
            c.stroke();
        }
    }

    function panelLines (c, k, col)
    {
        const w = k.wall;
        c.strokeStyle = col;
        c.lineWidth = 2;

        for (let y = w.y0 + 70; y < w.y1; y += 64)
        {
            c.beginPath();
            c.moveTo(w.x0, y);
            c.lineTo(w.x1, y);
            c.stroke();
        }

        for (let x = w.x0 + 80; x < w.x1; x += 110)
        {
            c.beginPath();
            c.moveTo(x, w.y0);
            c.lineTo(x, w.y1);
            c.stroke();
        }

        c.fillStyle = col;

        for (let y = w.y0 + 70; y < w.y1; y += 64)
        {
            for (let x = w.x0 + 12; x < w.x1; x += 34)
            {
                c.beginPath();
                c.arc(x, y + 6, 1.6, 0, TAU);
                c.fill();
            }
        }
    }

    window.Walls = { base, topShade, archWindow, porthole, sky, dune, cactus, peaks, pine, planet, starsIn, monstera, snowflake, panelLines };
})();
