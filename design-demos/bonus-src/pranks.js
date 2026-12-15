/* Шалости на поле: короткие живые показы «что делает» и «как справиться». Поле 5×3, плитки настоящие. */
(function ()
{
    const { TAU, rr, hexA, clamp, sparkle } = S;
    const { fillE, INK } = HELP;
    const CELL = 64, PAD = 12, W = CELL * 5 + PAD * 2, H = CELL * 3 + PAD * 2 + 4;
    const K = 56 / 128;
    const ease = (u) => { const v = clamp(u); return v * v * (3 - 2 * v); };
    /** Доля отрезка a..b, 0..1. */
    const seg = (t, a, b) => clamp((t - a) / (b - a));
    const at = (q, r) => [ PAD + q * CELL + CELL / 2, PAD + r * CELL + CELL / 2 ];

    function tray (c)
    {
        c.fillStyle = '#0B3F49';
        rr(c, 0, 5, W, H - 5, 26);
        c.fill();
        c.fillStyle = '#176574';
        rr(c, 0, 0, W, H - 5, 26);
        c.fill();

        for (let r = 0; r < 3; r++)
        {
            for (let q = 0; q < 5; q++)
            {
                const [ x, y ] = at(q, r);
                c.fillStyle = 'rgba(255,255,255,.12)';
                rr(c, x - 30, y - 30, 60, 60, 17);
                c.fill();
            }
        }
    }

    function tile (c, x, y, color, o = {})
    {
        const s = o.s ?? 1;

        if (s <= 0.01)
        {
            return;
        }

        c.save();
        c.translate(x, y);
        c.rotate(o.rot || 0);
        c.scale(K * s * (o.sx || 1), K * s * (o.sy || 1));

        if (o.kind)
        {
            drawSurprise(c, 'A', color, o.kind, o.t || 0);
        }
        else
        {
            c.drawImage(TILE.bitmap(color), -64, -64, 128, 128);
        }

        c.restore();
    }

    function tag (c, text, x, y, a, bg = '#FFFFFF', col = INK)
    {
        if (a <= 0)
        {
            return;
        }

        c.save();
        c.globalAlpha = clamp(a);
        c.font = '900 17px "Segoe UI Black","Arial Black",system-ui,sans-serif';
        const w = c.measureText(text).width + 24;
        const cx = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
        c.fillStyle = 'rgba(11,46,51,.35)';
        rr(c, cx - w / 2, y - 12, w, 30, 15);
        c.fill();
        c.fillStyle = bg;
        rr(c, cx - w / 2, y - 15, w, 30, 15);
        c.fill();
        c.fillStyle = col;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, cx, y + 1);
        c.restore();
    }

    /** Подушечка пальца игрока. */
    function finger (c, x, y, a)
    {
        if (a > 0)
        {
            fillE(c, x, y, 19, 19, `rgba(255,255,255,${0.35 * a})`);
            c.strokeStyle = `rgba(255,255,255,${0.95 * a})`;
            c.lineWidth = 4;
            c.beginPath();
            c.arc(x, y, 19, 0, TAU);
            c.stroke();
        }
    }

    function burst (c, x, y, u, cols, n = 9, far = 48)
    {
        if (u <= 0 || u >= 1)
        {
            return;
        }

        for (let i = 0; i < n; i++)
        {
            const a = i / n * TAU + 0.4;
            const d = (1 - Math.pow(1 - u, 2)) * far;
            fillE(c, x + Math.cos(a) * d, y + Math.sin(a) * d + u * u * 18, 6 * (1 - u) + 1, 6 * (1 - u) + 1, cols[i % cols.length]);
        }
    }

    const pop = (u) => (u <= 0 ? 1 : u < 0.3 ? 1 + u * 0.5 : Math.max(0, 1.15 * (1 - (u - 0.3) / 0.7)));
    /** Плитки появляются заново в начале цикла. */
    const intro = (t) => ease(seg(t, 0, 0.35));

    const leak = {
        len: 10.4, at: 'протечка',
        draw (c, t0)
        {
            const second = t0 > 5.2;
            const t = second ? t0 - 5.2 : t0;
            const G = [ [ 0, 2, 4, 1, 3 ], [ 3, 1, 1, 4, 2 ], [ 2, 4, 0, 3, 0 ] ];
            const left = 1 - seg(t, 0.4, second ? 5.6 : 3.4);
            const sw = second ? ease(seg(t, 2.3, 2.6)) : 0;
            const gone = second ? seg(t, 2.65, 3.05) : 0;
            const spill = second ? 0 : seg(t, 3.4, 4.3);

            for (let r = 0; r < 3; r++)
            {
                for (let q = 0; q < 5; q++)
                {
                    let [ x, y ] = at(q, r);
                    const o = { s: intro(t) };

                    if (q === 3 && r < 2)
                    {
                        y += (r === 0 ? 1 : -1) * CELL * sw;
                    }

                    const inRow = (r === 1 && (q === 1 || q === 2)) || (r === 0 && q === 3);

                    if (inRow)
                    {
                        o.s *= pop(gone);
                    }

                    if (r === 1 && q === 2 && spill <= 0)
                    {
                        o.kind = 'leak';
                        o.t = (1 - Math.max(0.001, left)) * 8;

                        if (left < 0.35 && !gone)
                        {
                            x += Math.sin(t * 46) * 2.6;
                            o.s *= 1 + Math.sin(t * 20) * 0.04;
                        }
                    }

                    tile(c, x, y, G[r][q], o);
                }
            }

            const [ lx, ly ] = at(2, 1);

            if (spill > 0)
            {
                // Лужица летит вверх, в сцену.
                burst(c, lx, ly, seg(t, 3.4, 3.95), [ '#4FC3F7', '#BFF3FF', '#2F8FD8' ], 12, 60);

                for (let i = 0; i < 6; i++)
                {
                    const u = seg(t, 3.45 + i * 0.07, 4.05 + i * 0.07);

                    if (u > 0 && u < 1)
                    {
                        fillE(c, lx + Math.sin(i * 2.1) * 34 * Math.sin(u * Math.PI), ly - u * 120, 9 - u * 3, 12 - u * 3, '#4FC3F7');
                    }
                }

                tag(c, 'угроза +5%', lx, 24 + 10 * (1 - ease(spill * 2)), Math.min(spill * 4, seg(5.15 - t, 0, 0.3)), '#C42446', '#FFFFFF');
            }

            if (second)
            {
                const [ fx, fy ] = at(3, 0);
                finger(c, fx, fy + CELL * sw, seg(t, 1.9, 2.1) * (1 - seg(t, 2.6, 2.8)));
                [ 1, 2, 3 ].forEach((q) => { const [ x, y ] = at(q, 1); burst(c, x, y, seg(t, 2.8, 3.4), [ '#3B9BFF', '#BFF3FF', '#FFE14A' ]); });
                tag(c, 'успел!', lx, ly, seg(t, 2.95, 3.1) * (1 - seg(t, 4.5, 4.8)), '#3BDDB0');
            }
        }
    };

    const sticky = {
        len: 7.4,
        draw (c, t)
        {
            const G = [ [ 4, 0, 2, 3, 1 ], [ 2, 3, 0, 1, 4 ], [ 0, 4, 4, 2, 3 ] ];
            // Попытка сдвинуть: тянется и отпружинивает.
            const pull = ease(seg(t, 0.9, 1.5)) * (1 - seg(t, 1.5, 1.6));
            const wob = t > 1.55 && t < 2.5 ? Math.sin((t - 1.55) * 26) * Math.exp(-(t - 1.55) * 4) : 0;
            const dx = pull * 24 + wob * 9;
            const sw = ease(seg(t, 3.7, 4));
            const gone = seg(t, 4.05, 4.45);
            const free = seg(t, 4.3, 5);
            const [ sx, sy ] = at(2, 1);

            for (let r = 0; r < 3; r++)
            {
                for (let q = 0; q < 5; q++)
                {
                    if (r === 1 && q === 2)
                    {
                        continue;
                    }

                    let [ x, y ] = at(q, r);
                    const o = { s: intro(t) };
                    let color = G[r][q];

                    // Низ: 4 4 _ ← фиолетовая приходит справа.
                    if (r === 2 && q === 3)
                    {
                        color = 4;
                        x += 0;
                        y += -CELL * (1 - sw);
                    }
                    else if (r === 1 && q === 3)
                    {
                        color = 2;
                        y += CELL * (1 - sw);
                    }

                    if (r === 2 && q >= 1 && q <= 3)
                    {
                        o.s *= pop(gone);
                    }

                    tile(c, x, y, color, o);
                }
            }

            if (free < 1)
            {
                // Розовые нитки держат плитку за клетку.
                if (Math.abs(dx) > 1)
                {
                    c.strokeStyle = '#FF7AB8';
                    c.lineCap = 'round';

                    [ -17, 0, 17 ].forEach((d, i) =>
                    {
                        c.lineWidth = 9 - Math.abs(dx) * 0.16;
                        c.beginPath();
                        c.moveTo(sx - 27, sy + d);
                        c.quadraticCurveTo(sx - 14 + dx * 0.4, sy + d + (i - 1) * -5, sx - 14 + dx, sy + d);
                        c.stroke();
                    });
                }

                tile(c, sx + dx, sy, G[1][2], { s: intro(t) * (1 - free * 0.0), kind: free > 0 ? null : 'sticky', t, sx: 1 + pull * 0.12, sy: 1 - pull * 0.08 });
            }
            else
            {
                tile(c, sx, sy, G[1][2], { s: 1 + Math.sin(seg(t, 5, 5.4) * Math.PI) * 0.1 });
            }

            finger(c, sx + dx * 1.5, sy + 6, seg(t, 0.6, 0.85) * (1 - seg(t, 1.5, 1.6)));
            tag(c, 'прилипла!', sx, sy - 48, seg(t, 1.6, 1.75) * (1 - seg(t, 2.8, 3)));
            finger(c, at(3, 1)[0], at(3, 1)[1] + CELL * sw, seg(t, 3.3, 3.5) * (1 - seg(t, 4, 4.15)));
            [ 1, 2, 3 ].forEach((q) => { const [ x, y ] = at(q, 2); burst(c, x, y, seg(t, 4.2, 4.8), [ '#B36BFF', '#E6D0FF', '#FFE14A' ]); });
            burst(c, sx, sy, seg(t, 4.3, 5.1), [ '#FF7AB8', '#FFB8DA', '#E0559A' ], 12, 56);
            tag(c, 'отлипла!', sx, sy - 48, seg(t, 4.6, 4.8) * (1 - seg(t, 6.3, 6.6)), '#3BDDB0');
        }
    };

    const bully = {
        len: 8.6,
        draw (c, t)
        {
            // Позиции: хулиган меняется сначала с правым соседом, потом с нижним.
            const a = ease(seg(t, 1.2, 1.75)), b = ease(seg(t, 3, 3.55));
            const sw = ease(seg(t, 5.2, 5.5)), gone = seg(t, 5.55, 5.95);
            const G = [ [ 1, 3, 2, 4, 0 ], [ 4, 0, 3, 2, 1 ], [ 2, 0, 0, 1, 4 ] ];
            const arc = (u) => Math.sin(u * Math.PI) * 22;
            const list = [];

            for (let r = 0; r < 3; r++)
            {
                for (let q = 0; q < 5; q++)
                {
                    let [ x, y ] = at(q, r);
                    const o = { s: intro(t) };

                    if (r === 0 && q === 2)
                    {
                        // Красный хулиган: (2,0) → (3,0) → (3,1) → ряд внизу (3,2).
                        x += CELL * a;
                        y += -arc(a) + CELL * b + CELL * sw;
                        o.kind = 'bully';
                        o.t = t;
                        o.rot = a * TAU + b * TAU + (a === 0 || (a === 1 && b === 0) || (b === 1 && !sw) ? Math.sin(t * 9) * 0.07 : 0);
                        o.s *= pop(gone);
                        o.top = true;
                        list.push([ x, y, 0, o ]);
                        continue;
                    }

                    if (r === 0 && q === 3)
                    {
                        x -= CELL * a;
                        y += arc(a);
                        o.rot = -a * 0.5 * Math.sin(a * Math.PI);
                    }
                    else if (r === 1 && q === 3)
                    {
                        y -= CELL * b;
                    }
                    else if (r === 2 && q === 3)
                    {
                        y -= CELL * sw;
                    }
                    else if (r === 2 && (q === 1 || q === 2))
                    {
                        o.s *= pop(gone);
                    }

                    list.push([ x, y, G[r][q], o ]);
                }
            }

            list.sort((m, n) => (m[3].top ? 1 : 0) - (n[3].top ? 1 : 0)).forEach(([ x, y, col, o ]) => tile(c, x, y, col, o));
            const p1 = at(3, 0), p2 = at(3, 1), p3 = at(3, 2);
            tag(c, 'хи-хи!', p1[0], p1[1] + 44, seg(t, 1.7, 1.85) * (1 - seg(t, 2.6, 2.8)));
            tag(c, 'хи-хи!', p2[0], p2[1] - 46, seg(t, 3.5, 3.65) * (1 - seg(t, 4.4, 4.6)));
            finger(c, p2[0], p2[1] + CELL * sw, seg(t, 4.8, 5) * (1 - seg(t, 5.5, 5.65)));
            [ 1, 2, 3 ].forEach((q) => { const [ x, y ] = at(q, 2); burst(c, x, y, seg(t, 5.7, 6.3), [ '#FF4D6D', '#FFB8C4', '#FFE14A' ]); });
            tag(c, 'попался!', p3[0] - CELL, p3[1], seg(t, 5.9, 6.05) * (1 - seg(t, 7.6, 7.9)), '#3BDDB0');
            sparkle(c, p3[0], p3[1], 10 * Math.sin(seg(t, 5.8, 6.6) * Math.PI), '#FFFFFF');
        }
    };

    window.PRANKS = { W, H, tray, list: { leak, sticky, bully } };
})();
