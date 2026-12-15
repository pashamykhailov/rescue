/* Космос: корабль. Пробоина в иллюминаторе · затягивает в дыру · холод из пробоины. */
(function ()
{
    const { W, H, F, TAU, lerp, clamp, lin, rad, rr, bear, bearPts, sweat, say, frame, clipRoom, minus, pct, hexA, rng, star, sparkle } = S;
    const C = { frame: '#3B2F8A', frameDark: '#1B1450' };

    /** Каюта: сиреневые панели с заклёпками, поручень, пульт. */
    function cabin (c, t)
    {
        c.fillStyle = lin(c, 0, H, [ [ 0, '#EFE9FF' ], [ 1, '#D9CFFF' ] ]);
        c.fillRect(0, 0, W, H);
        c.strokeStyle = '#C6B8F5';
        c.lineWidth = 3;

        for (let x = 0; x < W; x += 74)
        {
            c.beginPath();
            c.moveTo(x, 0);
            c.lineTo(x, H);
            c.stroke();
        }

        [ 120, 250 ].forEach((y) =>
        {
            c.beginPath();
            c.moveTo(0, y);
            c.lineTo(W, y);
            c.stroke();
        });
        c.fillStyle = '#B7A6EE';

        for (let x = 10; x < W; x += 74)
        {
            for (const y of [ 10, 130, 260 ])
            {
                c.beginPath();
                c.arc(x, y, 2.5, 0, TAU);
                c.arc(x + 54, y, 2.5, 0, TAU);
                c.fill();
            }
        }

        // Пол-решётка.
        c.fillStyle = '#9C8BDB';
        c.fillRect(0, F, W, H - F);
        c.fillStyle = '#B7A6EE';

        for (let x = 0; x < W; x += 16)
        {
            c.fillRect(x, F + 4, 8, H - F);
        }

        // Красная лампа тревоги (мигает в панике).
        const on = t >= 0.6 && Math.sin(performance.now() / 160) > 0;
        c.fillStyle = '#5A4AA8';
        rr(c, 22, 18, 36, 14, 4);
        c.fill();
        c.fillStyle = on ? '#FF3B5C' : '#E89AAE';
        c.beginPath();
        c.arc(40, 34, 13, Math.PI, 0);
        c.fill();

        if (on)
        {
            c.fillStyle = rad(c, 40, 34, 4, 160, [ [ 0, 'rgba(255,59,92,.35)' ], [ 1, 'rgba(255,59,92,0)' ] ]);
            c.fillRect(0, 0, W, H);
        }
    }

    /** Открытый космос внутри круга/пути: тёмно-синий, звёзды, планетка. */
    function space (c, cx, cy, r, time)
    {
        c.fillStyle = rad(c, cx, cy, 4, r * 1.3, [ [ 0, '#2B2A7A' ], [ 1, '#0D0B33' ] ]);
        c.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3);
        const R = rng(4);

        for (let i = 0; i < 22; i++)
        {
            const x = cx - r + R() * r * 2, y = cy - r + R() * r * 2;
            const tw = 0.5 + 0.5 * Math.sin(time * 2 + i);
            c.fillStyle = hexA('#FFFFFF', 0.4 + 0.6 * tw);
            c.beginPath();
            c.arc(x, y, 0.8 + R() * 1.4, 0, TAU);
            c.fill();
        }

        c.fillStyle = '#FF9EC7';
        c.beginPath();
        c.arc(cx + r * 0.35, cy + r * 0.3, r * 0.3, 0, TAU);
        c.fill();
        c.strokeStyle = '#FFD86B';
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(cx + r * 0.35, cy + r * 0.3, r * 0.48, r * 0.12, -0.3, 0, TAU);
        c.stroke();
    }

    /** Трещины из точки: ветки, длина растёт с amount (0..1). */
    function cracks (c, cx, cy, maxLen, amount, seed, col = '#FFFFFF')
    {
        const R = rng(seed);
        c.strokeStyle = col;
        c.lineCap = 'round';
        c.lineJoin = 'round';

        for (let i = 0; i < 9; i++)
        {
            const a = (i / 9) * TAU + R() * 0.5;
            const len = maxLen * (0.5 + R() * 0.5) * clamp(amount * 1.4 - i * 0.04);

            if (len < 2)
            {
                continue;
            }

            let x = cx, y = cy, ang = a;
            c.lineWidth = 2.4;
            c.beginPath();
            c.moveTo(x, y);
            const steps = 4;

            for (let j = 0; j < steps; j++)
            {
                ang += (R() - 0.5) * 0.8;
                x += Math.cos(ang) * len / steps;
                y += Math.sin(ang) * len / steps;
                c.lineTo(x, y);
            }

            c.stroke();
        }
    }

    /** Вещи, которые тянет к дыре: чашка, носок, утёнок, печенька. */
    function drawItem (c, kind, x, y, rot)
    {
        c.save();
        c.translate(x, y);
        c.rotate(rot);

        if (kind === 0)
        {
            c.fillStyle = '#FFFFFF';
            rr(c, -8, -8, 16, 16, 3);
            c.fill();
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 3;
            c.beginPath();
            c.arc(9, 0, 5, -1.4, 1.4);
            c.stroke();
            c.fillStyle = '#FF6AA2';
            c.fillRect(-8, -3, 16, 4);
        }
        else if (kind === 1)
        {
            c.fillStyle = '#3BDDB0';
            c.beginPath();
            c.moveTo(-5, -12);
            c.lineTo(4, -12);
            c.lineTo(4, 4);
            c.lineTo(12, 6);
            c.lineTo(10, 12);
            c.lineTo(-5, 10);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.fillRect(-5, -12, 9, 4);
        }
        else if (kind === 2)
        {
            c.fillStyle = '#FFD84A';
            c.beginPath();
            c.ellipse(0, 3, 11, 7, 0, 0, TAU);
            c.arc(-5, -5, 6, 0, TAU);
            c.fill();
            c.fillStyle = '#FF8A2A';
            c.fillRect(-14, -6, 5, 3);
        }
        else
        {
            c.fillStyle = '#C98A4A';
            c.beginPath();
            c.arc(0, 0, 9, 0, TAU);
            c.fill();
            c.fillStyle = '#5E3410';

            for (const [ dx, dy ] of [ [ -3, -3 ], [ 3, 1 ], [ -1, 4 ] ])
            {
                c.beginPath();
                c.arc(dx, dy, 1.6, 0, TAU);
                c.fill();
            }
        }

        c.restore();
    }

    /** Струйки воздуха: штрихи, летящие к точке (hx, hy). */
    function airStreams (c, hx, hy, t, time, n = 18, col = '#FFFFFF')
    {
        const R = rng(12);

        for (let i = 0; i < n; i++)
        {
            const a = R() * TAU, d0 = 60 + R() * 170;
            const u = (time * (0.35 + t * 0.9) + R()) % 1;
            const d = d0 * (1 - u);
            const x = hx + Math.cos(a) * d, y = hy + Math.sin(a) * d;
            const tail = 8 + t * 22;
            c.strokeStyle = hexA(col, 0.65 * Math.sin(u * Math.PI));
            c.lineWidth = 2.2;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x + Math.cos(a) * tail, y + Math.sin(a) * tail);
            c.stroke();
        }
    }

    /** Полоска скотча (жёлтая, с зубчатыми концами). */
    function tape (c, x, y, len, ang, a = 1)
    {
        c.save();
        c.globalAlpha = a;
        c.translate(x, y);
        c.rotate(ang);
        c.fillStyle = '#FFD86B';
        c.beginPath();
        c.moveTo(-len / 2, -8);

        for (let i = 0; i <= 4; i++)
        {
            c.lineTo(len / 2 + (i % 2 ? 3 : 0), -8 + i * 4);
        }

        for (let i = 0; i <= 4; i++)
        {
            c.lineTo(-len / 2 - (i % 2 ? 3 : 0), 8 - i * 4);
        }

        c.fill();
        c.fillStyle = 'rgba(255,255,255,.5)';
        c.fillRect(-len / 2, -6, len, 3);
        c.restore();
    }

    // ---------- А · ваша идея: пробоина в иллюминаторе и скотч ----------
    const leak = {
        user: true,
        title: 'Трещина в иллюминаторе',
        pitch: 'Каюта корабля. Иллюминатор треснул, и воздух со свистом сочится наружу: к трещине летят струйки, чашка, носок и резиновый утёнок. Трещина растёт, края инеют, в панике мигает красная лампа. Мишка в невесомости висит рядом с рулоном скотча.',
        match: 'шлёп — мишка клеит ещё одну полоску скотча крест-накрест, свист стихает. На уровне копятся заплатки.',
        tapes: [],
        lastT: 0,
        draw (c, k)
        {
            const { t, time, pulse, still } = k;
            const hx = 200, hy = 150, pr = 62;

            if (!still)
            {
                if (t < this.lastT - 0.3)
                {
                    this.tapes = [];
                }

                if (pulse > 0.97 && (!this.tapes.length || time - this.tapes[this.tapes.length - 1].at > 1))
                {
                    this.tapes.push({ at: time, ang: (this.tapes.length % 2 ? -0.7 : 0.7) + (Math.random() - 0.5) * 0.4, dx: (Math.random() - 0.5) * 16 });
                }

                this.lastT = t;
            }

            const tapes = still ? [ { ang: 0.7, dx: 0 }, { ang: -0.7, dx: 4 } ].slice(0, t > 0.5 ? 2 : 1) : this.tapes;
            c.save();
            clipRoom(c);
            cabin(c, t);
            // Иллюминатор.
            c.fillStyle = '#5A4AA8';
            c.beginPath();
            c.arc(hx, hy, pr + 14, 0, TAU);
            c.fill();
            c.fillStyle = '#8C7BE0';

            for (let i = 0; i < 8; i++)
            {
                const a = i / 8 * TAU;
                c.beginPath();
                c.arc(hx + Math.cos(a) * (pr + 7), hy + Math.sin(a) * (pr + 7), 3, 0, TAU);
                c.fill();
            }

            c.save();
            c.beginPath();
            c.arc(hx, hy, pr, 0, TAU);
            c.clip();
            space(c, hx, hy, pr, time);
            // Стекло: блик и трещины от точки удара.
            c.fillStyle = 'rgba(200,230,255,.16)';
            c.fillRect(hx - pr, hy - pr, pr * 2, pr * 2);
            c.strokeStyle = 'rgba(255,255,255,.5)';
            c.lineWidth = 6;
            c.beginPath();
            c.arc(hx, hy, pr - 12, -2.4, -1.6);
            c.stroke();
            const ix = hx - 14, iy = hy + 8;
            cracks(c, ix, iy, pr * 1.1, t, 7);
            // Дырочка в стекле — сюда утекает воздух.
            c.fillStyle = '#0D0B33';
            c.beginPath();
            c.arc(ix, iy, 3 + t * 6, 0, TAU);
            c.fill();
            c.restore();
            // Иней вокруг иллюминатора.
            c.fillStyle = hexA('#FFFFFF', 0.25 + t * 0.4);

            for (let i = 0; i < 14; i++)
            {
                const a = i / 14 * TAU;
                const rr2 = pr + 14 + Math.sin(i * 3) * 4;
                c.beginPath();
                c.arc(hx + Math.cos(a) * rr2, hy + Math.sin(a) * rr2, 4 + t * 7, 0, TAU);
                c.fill();
            }

            // Заплатки скотча.
            tapes.forEach((p, i) => tape(c, ix + p.dx, iy + (i % 3) * 3 - 3, 70, p.ang, 0.95));

            // Воздух и вещи летят к дыре.
            airStreams(c, ix, iy, t, time, 16 + Math.round(t * 14), '#5A4AA8');

            for (let i = 0; i < 4; i++)
            {
                const u = (time * (0.08 + t * 0.12) + i * 0.27) % 1;
                const sx = [ 40, 270, 60, 250 ][i], sy = [ 280, 300, 200, 360 ][i];
                const ease = u * u;
                drawItem(c, i, lerp(sx, ix, ease), lerp(sy, iy, ease), time * (1 + i * 0.3), 1);
            }

            // Мишка парит в невесомости.
            const s = 0.66;
            const by = 352 + Math.sin(time * 1.3) * 8 - pulse * 40;
            const bx = 98 + pulse * 40;
            const rot = Math.sin(time * 0.8) * 0.12 + 0.18 * t + pulse * 0.35;
            bear(c, 'cadet', t >= 0.6 ? 'panic' : 'calm', bx, by, s, { rot, pivot: 80 });
            // Рулон скотча у лапки.
            c.save();
            c.translate(bx + 52 * s, by - 74 * s);
            c.fillStyle = '#FFD86B';
            c.beginPath();
            c.arc(0, 0, 13, 0, TAU);
            c.fill();
            c.fillStyle = '#EFE9FF';
            c.beginPath();
            c.arc(0, 0, 6, 0, TAU);
            c.fill();
            c.restore();

            if (t > 0.6)
            {
                sweat(c, bx, bearPts(by, s).head, s, time);
            }

            if (pulse > 0.5)
            {
                say(c, 'ШЛЁП!', hx + 40, hy + 82);
            }

            minus(c, hx - 80, hy - 50, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- Б · затягивает в пробоину ----------
    const breach = {
        title: 'Держись за поручень!',
        pitch: 'В обшивке рваная дыра в открытый космос. Мишка держится лапкой за поручень, а его тянет к дыре: чем выше угроза, тем сильнее его вытягивает горизонтально, мимо пролетают вещи. Поза мишки — и есть шкала.',
        match: 'КЛАЦ — магнитные ботинки прилипают к полу, мишку прижимает обратно.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const hx = 236, hy = 200;
            c.save();
            clipRoom(c);
            cabin(c, t);
            // Рваная дыра.
            const R = rng(3);
            const pts = [];
            const hr = 36 + t * 22;

            for (let i = 0; i < 16; i++)
            {
                const a = i / 16 * TAU;
                const r = hr * (i % 2 ? 0.72 : 1) * (0.9 + R() * 0.2);
                pts.push([ hx + Math.cos(a) * r, hy + Math.sin(a) * r * 1.2 ]);
            }

            c.fillStyle = '#5A4AA8';
            c.beginPath();
            pts.forEach(([ x, y ], i) => (i ? c.lineTo((x - hx) * 1.18 + hx, (y - hy) * 1.18 + hy) : c.moveTo((x - hx) * 1.18 + hx, (y - hy) * 1.18 + hy)));
            c.fill();
            c.save();
            c.beginPath();
            pts.forEach(([ x, y ], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
            c.closePath();
            c.clip();
            space(c, hx, hy, hr * 1.2, time);
            c.restore();
            airStreams(c, hx, hy, t, time, 22, '#5A4AA8');

            for (let i = 0; i < 4; i++)
            {
                const u = (time * (0.12 + t * 0.2) + i * 0.25) % 1;
                drawItem(c, (i + 1) % 4, lerp(20 + i * 20, hx, u * u), lerp(330 - i * 40, hy, u * u), time * 2 + i, 1);
            }

            // Поручень слева.
            const gx = 54, gy = 230;
            c.strokeStyle = '#5A4AA8';
            c.lineWidth = 7;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(gx - 16, gy + 30);
            c.lineTo(gx - 16, gy - 16);
            c.lineTo(gx + 16, gy - 16);
            c.lineTo(gx + 16, gy + 30);
            c.stroke();
            // Мишка: опорная точка — лапка на поручне, тело тянет к дыре.
            const s = 0.62;
            const pull = clamp(t * 1.25) * 1.35 - pulse * 0.9 + Math.sin(time * 9) * 0.03 * t;
            const rot = Math.max(0, pull);
            // Рисуем мишку «стоящим» с центром вращения на высоте лапки.
            bear(c, 'captain', t >= 0.6 ? 'panic' : 'calm', gx + 30, gy + 92 * s, s, { rot, pivot: 92 });

            if (pulse > 0.5)
            {
                say(c, 'КЛАЦ!', gx + 70, F - 20);
            }

            minus(c, 150, 110, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- В · холод из пробоины ----------
    const frost = {
        title: 'Холод из пробоины',
        pitch: 'Пробоина маленькая, но через неё в каюту ползёт космический холод: от краёв коробки к мишке растут ледяные узоры, всё синеет. Мишка в пледе дрожит и стучит зубами. Лёд — шкала: он сжимает каюту к центру.',
        match: 'фен-обогреватель дует тёплым — лёд у краёв тает и отступает.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            c.save();
            clipRoom(c);
            cabin(c, t);
            // Маленькая пробоина и струйка холода.
            const hx = 238, hy = 92;
            c.fillStyle = '#0D0B33';
            c.beginPath();
            c.arc(hx, hy, 10, 0, TAU);
            c.fill();
            cracks(c, hx, hy, 34, 0.8, 5, '#8C7BE0');
            // Синий холод: тонировка.
            c.fillStyle = hexA('#7FB8FF', t * 0.35);
            c.fillRect(0, 0, W, H);
            // Лёд растёт от краёв: кристаллы-«ёлочки».
            const reach = lerp(10, 120, t) - pulse * 30;
            const R = rng(21);

            for (let i = 0; i < 26; i++)
            {
                const side = i % 4;
                const p = R();
                let x, y, ang;

                if (side === 0) [ x, y, ang ] = [ p * W, 0, Math.PI / 2 ];
                else if (side === 1) [ x, y, ang ] = [ W, p * H, Math.PI ];
                else if (side === 2) [ x, y, ang ] = [ p * W, H, -Math.PI / 2 ];
                else [ x, y, ang ] = [ 0, p * H, 0 ];

                const len = reach * (0.6 + R() * 0.6);
                ang += (R() - 0.5) * 0.5;
                c.strokeStyle = 'rgba(255,255,255,.9)';
                c.lineWidth = 3;
                c.lineCap = 'round';
                c.beginPath();
                c.moveTo(x, y);
                const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
                c.lineTo(ex, ey);

                for (let j = 1; j <= 3; j++)
                {
                    const bx = x + Math.cos(ang) * len * j / 4, by = y + Math.sin(ang) * len * j / 4;
                    const bl = len * 0.22 * (1 - j / 5);
                    c.moveTo(bx, by);
                    c.lineTo(bx + Math.cos(ang + 0.7) * bl, by + Math.sin(ang + 0.7) * bl);
                    c.moveTo(bx, by);
                    c.lineTo(bx + Math.cos(ang - 0.7) * bl, by + Math.sin(ang - 0.7) * bl);
                }

                c.stroke();
            }

            // Ледяная кромка-рамка.
            c.strokeStyle = hexA('#DFF2FF', 0.85);
            c.lineWidth = reach * 0.5;
            rr(c, 0, 0, W, H, 24);
            c.stroke();
            // Мишка в пледе дрожит.
            const s = 0.74, bx = 150 + (t > 0.3 ? Math.sin(time * 40) * 1.6 * t : 0);
            bear(c, 'mechanic', t >= 0.6 ? 'panic' : 'calm', bx, F, s);
            c.fillStyle = '#FF9EC7';
            c.beginPath();
            c.moveTo(bx - 60 * s, F);
            c.quadraticCurveTo(bx - 70 * s, F - 70 * s, bx - 40 * s, F - 64 * s);
            c.lineTo(bx + 40 * s, F - 64 * s);
            c.quadraticCurveTo(bx + 70 * s, F - 70 * s, bx + 60 * s, F);
            c.fill();
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 3;

            for (let i = -2; i <= 2; i++)
            {
                c.beginPath();
                c.moveTo(bx + i * 16 * s, F - 60 * s);
                c.lineTo(bx + i * 18 * s, F - 4);
                c.stroke();
            }

            // Пар изо рта.
            const P = bearPts(F, s);
            const u = (time * 0.6) % 1;
            c.fillStyle = hexA('#FFFFFF', (1 - u) * 0.8 * t);
            c.beginPath();
            c.arc(bx + 34 + u * 20, P.chin - u * 20, 5 + u * 8, 0, TAU);
            c.fill();

            if (t > 0.5)
            {
                say(c, 'бррр…', bx + 70, P.top + 6);
            }

            // Тёплый поток обогревателя.
            if (pulse > 0)
            {
                c.fillStyle = rad(c, bx, F - 60, 10, 200, [ [ 0, hexA('#FFB13B', pulse * 0.45) ], [ 1, 'rgba(255,177,59,0)' ] ]);
                c.fillRect(0, 0, W, H);
            }

            minus(c, 150, 150, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    S.spaceKit = { cabin, space, cracks, drawItem, airStreams, tape };
    WORLDS.space = {
        name: 'Космос',
        color: '#6A5AE0',
        ask: 'Ваша просьба: «какой-то корабль, а не воздушный пузырь… из разбитого окна сочится воздух, а мишка пытается его заклеить».',
        concepts: [ leak, breach, frost ]
    };
})();
