/* Пустыня: храм майя · песочные часы · вершина пирамиды. */
(function ()
{
    const { W, H, F, TAU, lerp, clamp, lin, rad, rr, bear, bearPts, surfPath, strokeSurf, sweat, say, frame, clipRoom, minus, pct, hexA, rng, sparkle } = S;
    const C = { frame: '#C77A2E', frameDark: '#6E3A10' };

    /** Уровень кучи: пол → грудь (60%) → подбородок. */
    function level (t, P, floor = F)
    {
        return t <= 0.6 ? lerp(floor + 4, P.chest, t / 0.6) : lerp(P.chest, P.chin + 4, (t - 0.6) / 0.4);
    }

    /** Песчаная куча с горкой под струёй: золотой градиент, рябь, блики. */
    function sandPile (c, L, time, opts = {})
    {
        const peaks = opts.peaks || [];
        const x0 = opts.x0 ?? -4, x1 = opts.x1 ?? W + 4, bottom = opts.bottom ?? H;
        const f = (x) =>
        {
            let y = L + Math.sin(x * 0.03 + 1) * 5 + Math.sin(x * 0.08) * 2;

            for (const p of peaks)
            {
                const d = (x - p.x) / p.w;
                y -= p.h * Math.exp(-d * d);
            }

            return y;
        };

        surfPath(c, f, bottom, x0, x1);
        c.fillStyle = lin(c, L - 40, bottom, [ [ 0, '#FFE3A1' ], [ 0.3, '#F5C46A' ], [ 1, '#D98E3A' ] ]);
        c.fill();
        c.save();
        surfPath(c, f, bottom, x0, x1);
        c.clip();
        [ 14, 30, 50 ].forEach((d, i) => strokeSurf(c, (x) => f(x) + d + Math.sin(x * 0.06 + i) * 3, 'rgba(184,110,40,.35)', 2.5, x0, x1));
        c.restore();
        strokeSurf(c, (x) => f(x), '#FFF3CF', 3, x0, x1);
        const R = rng(31);

        for (let i = 0; i < 6; i++)
        {
            const x = x0 + R() * (x1 - x0);
            sparkle(c, x, f(x) + 6 + R() * 20, 3 + R() * 2, '#FFFFFF', 0.5 + 0.5 * Math.sin(time * 3 + i));
        }

        return f;
    }

    /** Струя песка сверху от (x, y0) до y1: тело, кромка, падающие песчинки. */
    function stream (c, x, y0, y1, time, w = 10, a = 1)
    {
        if (a <= 0)
        {
            return;
        }

        c.save();
        c.globalAlpha = a;
        c.fillStyle = lin(c, y0, y1, [ [ 0, '#E8A94E' ], [ 1, '#F5C46A' ] ]);
        c.beginPath();
        c.moveTo(x - w / 2, y0);
        c.quadraticCurveTo(x - w * 0.3, (y0 + y1) / 2, x - w * 0.35 + Math.sin(time * 6) * 1.5, y1);
        c.lineTo(x + w * 0.35 + Math.sin(time * 6) * 1.5, y1);
        c.quadraticCurveTo(x + w * 0.3, (y0 + y1) / 2, x + w / 2, y0);
        c.fill();
        c.strokeStyle = '#B86E28';
        c.lineWidth = 1.5;
        c.stroke();

        for (let i = 0; i < 8; i++)
        {
            const u = (time * 1.6 + i / 8) % 1;
            c.fillStyle = '#FFE3A1';
            c.beginPath();
            c.arc(x + Math.sin(i * 7) * w * 0.9, lerp(y0, y1, u), 1.8, 0, TAU);
            c.fill();
        }

        // Пыльное облачко внизу.
        c.fillStyle = 'rgba(255,227,161,.5)';
        c.beginPath();
        c.ellipse(x, y1, w * 1.8 + Math.sin(time * 4) * 2, 6, 0, 0, TAU);
        c.fill();
        c.restore();
    }

    /** Взмах лопаты: веер песчинок вверх. */
    function spray (c, x, y, pulse, dir = 1)
    {
        if (pulse <= 0)
        {
            return;
        }

        const u = 1 - pulse;

        for (let i = 0; i < 16; i++)
        {
            const a = -Math.PI / 2 + dir * (0.2 + (i / 15) * 0.9);
            const d = u * (60 + (i % 4) * 14);
            c.fillStyle = hexA('#F5C46A', pulse);
            c.beginPath();
            c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d + u * u * 50, 3, 0, TAU);
            c.fill();
        }
    }

    /**
     * Лопата в лапах мишки. Покой — воткнута в песок. Сбор фишек (pulse 1→0):
     * втыкает глубже → поддевает и замахивается → ком песка летит через плечо вправо.
     */
    function dig (c, gx, gy, L, pulse, time)
    {
        const p = 1 - pulse;
        let ang = 1.05 + Math.sin(time * 1.4) * 0.03;
        let push = 0;

        if (pulse > 0)
        {
            if (p < 0.3)
            {
                ang = 1.05 + (p / 0.3) * 0.2;
                push = (p / 0.3) * 10;
            }
            else if (p < 0.6)
            {
                const u = (p - 0.3) / 0.3;
                ang = lerp(1.25, -0.75, u * u);
                push = lerp(10, -6, u);
            }
            else
            {
                ang = lerp(-0.75, 1.05, (p - 0.6) / 0.4);
            }
        }

        const len = 78;
        c.save();
        c.translate(gx, gy + push);
        c.rotate(ang);
        // Черенок с ручкой-перекладиной.
        c.fillStyle = '#8A5A34';
        rr(c, -12, -3, len - 10, 6, 3);
        c.fill();
        c.fillStyle = '#5E3410';
        rr(c, -16, -8, 6, 16, 3);
        c.fill();
        // Штык.
        c.fillStyle = '#B9C4CE';
        c.beginPath();
        c.moveTo(len - 16, -11);
        c.quadraticCurveTo(len + 18, -12, len + 22, 0);
        c.quadraticCurveTo(len + 18, 12, len - 16, 11);
        c.closePath();
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)';
        c.fillRect(len - 12, -7, 16, 3);

        // Ком песка на штыке, пока замахивается.
        if (pulse > 0 && p > 0.3 && p < 0.62)
        {
            c.fillStyle = '#F5C46A';
            c.beginPath();
            c.ellipse(len + 4, -12, 16, 9, 0, 0, TAU);
            c.fill();
        }

        c.restore();

        // Ком улетает дугой через плечо, рассыпаясь.
        if (pulse > 0 && p >= 0.6)
        {
            const u = (p - 0.6) / 0.4;
            const sx = gx + Math.cos(-0.75) * (len + 4), sy = gy + Math.sin(-0.75) * (len + 4);

            for (let i = 0; i < 9; i++)
            {
                const spread = (i - 4) * 5 * u;
                c.fillStyle = hexA(i % 2 ? '#F5C46A' : '#FFE3A1', 1 - u * 0.6);
                c.beginPath();
                c.arc(sx + u * 90 + spread, sy - Math.sin(u * Math.PI) * 50 + u * 30 + Math.abs(spread) * 0.4, 4 - u * 1.5, 0, TAU);
                c.fill();
            }
        }
    }

    /** Ступенчатый меандр майя (лента узора). */
    function fret (c, x0, y, w, h, col, bg)
    {
        c.fillStyle = bg;
        c.fillRect(x0, y, w, h);
        c.strokeStyle = col;
        c.lineWidth = 3;
        c.lineJoin = 'miter';
        const step = h * 1.6;

        for (let x = x0; x < x0 + w; x += step)
        {
            c.beginPath();
            c.moveTo(x, y + h - 4);
            c.lineTo(x, y + 4);
            c.lineTo(x + step * 0.6, y + 4);
            c.lineTo(x + step * 0.6, y + h * 0.5);
            c.lineTo(x + step * 0.3, y + h * 0.5);
            c.moveTo(x + step * 0.3, y + h - 4);
            c.lineTo(x + step, y + h - 4);
            c.stroke();
        }
    }

    /** Милая голова змея (Кукулькан образно): нефритовая, с перьями, рот открыт — оттуда песок. */
    function serpent (c, x, y, dir, time)
    {
        c.save();
        c.translate(x, y);
        c.scale(dir, 1);
        // Перья-гребень.
        [ '#FF6A5C', '#FFD84A', '#3BDDB0' ].forEach((col, i) =>
        {
            c.fillStyle = col;
            c.beginPath();
            c.ellipse(-22 - i * 2, -16 + i * 7, 14, 6, -0.8 + i * 0.4, 0, TAU);
            c.fill();
        });
        // Голова.
        c.fillStyle = '#1E9C7A';
        rr(c, -24, -18, 46, 34, 12);
        c.fill();
        c.fillStyle = '#2BC79B';
        rr(c, -24, -18, 46, 16, 10);
        c.fill();
        // Нижняя челюсть (рот открыт).
        c.fillStyle = '#1E9C7A';
        rr(c, -14, 18, 36, 10, 5);
        c.fill();
        c.fillStyle = '#6E1F2A';
        c.fillRect(-10, 12, 30, 8);
        // Глаз.
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.arc(2, -6, 6, 0, TAU);
        c.fill();
        c.fillStyle = '#0B2E33';
        c.beginPath();
        c.arc(3 + Math.sin(time) * 1, -6, 3, 0, TAU);
        c.fill();
        // Узор-завиток.
        c.strokeStyle = '#FFD84A';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(-12, 2, 5, 0, Math.PI * 1.5);
        c.stroke();
        c.restore();
    }

    // ---------- А · ваша идея: храм майя ----------
    const temple = {
        user: true,
        title: 'Храм майя',
        pitch: 'Внутри ступенчатого храма майя: тёплые каменные блоки, нефритовые и терракотовые ленты узоров, арка-проход с солнечным лучом. Из пастей двух милых змей-стражей сыплется песок, куча с горками поднимается вокруг мишки-исследователя.',
        match: 'мишка машет лопатой — фонтан песка, куча оседает.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.74, bx = 150;
            c.save();
            clipRoom(c);
            // Каменная кладка.
            c.fillStyle = '#E8B98A';
            c.fillRect(0, 0, W, H);

            for (let row = 0; row < 14; row++)
            {
                const y = 14 + row * 28;
                for (let x = (row % 2) * -30; x < W; x += 60)
                {
                    c.fillStyle = (row * 7 + x) % 3 ? '#E3AE7C' : '#DBA06C';
                    rr(c, x + 2, y + 2, 56, 24, 5);
                    c.fill();
                }
            }

            // Ленты узора.
            fret(c, 0, 18, W, 22, '#FFE3A1', '#1E9C7A');
            fret(c, 0, 230, W, 16, '#FFE3A1', '#B8502E');
            // Арка со ступенчатым сводом и лучом.
            // Ступенчатая арка майя (ложный свод): тёмный проём, внутри — свет снаружи.
            const archPath = (g) =>
            {
                c.beginPath();
                c.moveTo(110 - g, 232);
                c.lineTo(110 - g, 150);

                for (let i = 0; i < 4; i++)
                {
                    c.lineTo(110 - g + i * 9, 150 - i * 16);
                    c.lineTo(110 - g + (i + 1) * 9, 150 - i * 16);
                }

                c.lineTo(190 + g - 36, 86 - g);

                for (let i = 3; i >= 0; i--)
                {
                    c.lineTo(190 + g - (i + 1) * 9, 150 - i * 16);
                    c.lineTo(190 + g - i * 9, 150 - i * 16);
                }

                c.lineTo(190 + g, 232);
                c.closePath();
            };

            archPath(8);
            c.fillStyle = '#9A4A26';
            c.fill();
            archPath(0);
            c.fillStyle = lin(c, 86, 232, [ [ 0, '#FF9E5C' ], [ 0.6, '#FFD39A' ], [ 1, '#FFF0C8' ] ]);
            c.fill();
            // Далёкий силуэт пирамиды в проёме.
            c.fillStyle = 'rgba(184,80,46,.45)';
            c.beginPath();
            c.moveTo(118, 232);
            c.lineTo(138, 196);
            c.lineTo(162, 196);
            c.lineTo(182, 232);
            c.fill();
            // Луч света.
            c.fillStyle = 'rgba(255,240,190,.35)';
            c.beginPath();
            c.moveTo(130, 120);
            c.lineTo(170, 120);
            c.lineTo(240, F);
            c.lineTo(60, F);
            c.fill();

            // Змеи-стражи с двух сторон, из пастей песок.
            const Pb = bearPts(F, s);
            const L = level(t, Pb) + pulse * 10;
            const flow = 1 - pulse;
            serpent(c, 40, 96, 1, time);
            serpent(c, W - 40, 96, -1, time + 1);
            stream(c, 54, 122, L - 30, time, 14 + t * 6, flow);
            stream(c, W - 54, 122, L - 30, time + 0.5, 14 + t * 6, flow);
            // Свет и пыль.
            for (let i = 0; i < 10; i++)
            {
                const u = (time * 0.1 + i / 10) % 1;
                c.fillStyle = 'rgba(255,255,255,.6)';
                c.beginPath();
                c.arc(110 + (i * 37) % 120 + Math.sin(time + i) * 6, lerp(F, 120, u), 1.5, 0, TAU);
                c.fill();
            }

            bear(c, 'explorer', t >= 0.6 ? 'panic' : 'calm', bx, F, s);

            if (t > 0.6)
            {
                sweat(c, bx, Pb.head, s, time);
            }

            dig(c, bx + 38, Math.min(F - 70 * s, L - 16), L, pulse, time);
            sandPile(c, L, time, { peaks: [ { x: 54, w: 40, h: 26 + t * 20 }, { x: W - 54, w: 40, h: 26 + t * 20 } ] });

            if (pulse > 0.5)
            {
                say(c, 'шурх!', bx + 96, L - 92);
            }

            minus(c, 74, L - 60, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- Б · песочные часы ----------
    const hourglass = {
        title: 'Песочные часы',
        pitch: 'Мишка заперт в нижней колбе огромных резных песочных часов. Верхняя колба пустеет, песок сыплется ему на макушку. Сразу понятно без слов: время буквально кончается — и видно, сколько песка ещё сверху.',
        match: 'мишка затыкает горлышко пробкой — струя на миг пропадает, куча оседает.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            c.save();
            clipRoom(c);
            c.fillStyle = lin(c, 0, H, [ [ 0, '#FFE9C7' ], [ 1, '#FFD39A' ] ]);
            c.fillRect(0, 0, W, H);
            // Солнечные лучи-веер.
            c.fillStyle = 'rgba(255,255,255,.35)';

            for (let i = 0; i < 10; i++)
            {
                const a = i / 10 * TAU + time * 0.05;
                c.beginPath();
                c.moveTo(W / 2, 170);
                c.arc(W / 2, 170, 400, a, a + 0.18);
                c.fill();
            }

            const cx = W / 2, neck = 150, top = 30, bot = F - 4;
            // Стекло: две колбы.
            const glass = () =>
            {
                c.beginPath();
                c.moveTo(cx - 100, top + 18);
                c.bezierCurveTo(cx - 100, neck - 40, cx - 10, neck - 18, cx - 8, neck);
                c.bezierCurveTo(cx - 10, neck + 18, cx - 118, neck + 60, cx - 118, bot - 20);
                c.lineTo(cx + 118, bot - 20);
                c.bezierCurveTo(cx + 118, neck + 60, cx + 10, neck + 18, cx + 8, neck);
                c.bezierCurveTo(cx + 10, neck - 18, cx + 100, neck - 40, cx + 100, top + 18);
                c.closePath();
            };

            glass();
            c.fillStyle = 'rgba(220,245,255,.45)';
            c.fill();
            c.save();
            glass();
            c.clip();
            // Песок в верхней колбе убывает.
            const topY = lerp(top + 26, neck - 6, Math.pow(t, 0.9));
            c.fillStyle = lin(c, top, neck, [ [ 0, '#FFE3A1' ], [ 1, '#E8A94E' ] ]);
            c.beginPath();
            c.moveTo(cx - 110, topY);
            c.quadraticCurveTo(cx, topY + 22, cx + 110, topY);
            c.lineTo(cx + 110, neck);
            c.lineTo(cx - 110, neck);
            c.fill();
            const s = 0.64, bx = cx;
            const Pb = bearPts(bot - 20, s);
            const L = level(t, Pb, bot - 20) + pulse * 8;
            bear(c, 'tourist', t >= 0.6 ? 'panic' : 'calm', bx, bot - 20, s);

            if (t > 0.6)
            {
                sweat(c, bx, Pb.head, s, time);
            }

            const plug = pulse > 0.15;
            stream(c, cx, neck, Math.min(L - 10, Pb.top + 6), time, 7, plug ? 0 : 1);
            sandPile(c, L, time, { peaks: [ { x: cx, w: 50, h: 14 } ], x0: cx - 130, x1: cx + 130, bottom: bot });
            c.restore();
            // Блик стекла.
            c.strokeStyle = 'rgba(255,255,255,.75)';
            c.lineWidth = 5;
            c.beginPath();
            c.moveTo(cx - 84, top + 40);
            c.quadraticCurveTo(cx - 80, neck - 50, cx - 40, neck - 24);
            c.moveTo(cx - 100, neck + 70);
            c.quadraticCurveTo(cx - 108, bot - 60, cx - 100, bot - 34);
            c.stroke();
            glass();
            c.strokeStyle = '#B86E28';
            c.lineWidth = 3;
            c.stroke();
            // Резная деревянная оправа.
            c.fillStyle = '#8A4A22';
            rr(c, cx - 128, top, 256, 20, 8);
            c.fill();
            rr(c, cx - 140, bot - 24, 280, 22, 8);
            c.fill();
            c.fillStyle = '#C77A2E';
            [ -126, 120 ].forEach((dx) => c.fillRect(cx + dx, top + 18, 8, bot - top - 40));
            c.fillStyle = '#FFD84A';

            for (let i = 0; i < 7; i++)
            {
                c.beginPath();
                c.arc(cx - 108 + i * 36, top + 10, 3, 0, TAU);
                c.fill();
            }

            // Пробка.
            if (plug)
            {
                c.fillStyle = '#B07A4A';
                rr(c, cx - 11, neck - 10, 22, 18, 5);
                c.fill();
                say(c, 'чпок!', cx + 56, neck + 4);
            }

            minus(c, cx - 70, neck + 40, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- В · вершина пирамиды и песчаная буря ----------
    const summit = {
        title: 'Вершина пирамиды',
        pitch: 'Вид снаружи: мишка-ковбой стоит на верхушке ступенчатой пирамиды, вокруг бушует песчаная буря. Бархан поднимается и съедает ступени одну за другой — легко считать, сколько осталось.',
        match: 'порыв ветра сдувает песок со ступени, и она снова видна.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            c.save();
            clipRoom(c);
            c.fillStyle = lin(c, 0, H, [ [ 0, '#FFB86B' ], [ 0.6, '#FFD9A0' ], [ 1, '#FFE9C7' ] ]);
            c.fillRect(0, 0, W, H);
            c.fillStyle = '#FFF3CF';
            c.beginPath();
            c.arc(230, 70, 26, 0, TAU);
            c.fill();
            // Пирамида из 6 ступеней.
            const cx = W / 2, steps = 6, base = H - 10, sh = 38;

            for (let i = 0; i < steps; i++)
            {
                const w = 260 - i * 38;
                const y = base - (i + 1) * sh;
                c.fillStyle = i % 2 ? '#D98E5A' : '#E3A06C';
                c.fillRect(cx - w / 2, y, w, sh);
                c.fillStyle = '#B8502E';
                c.fillRect(cx - w / 2, y, w, 5);

                if (i === steps - 1)
                {
                    fret(c, cx - w / 2 + 6, y + 10, w - 12, 18, '#FFE3A1', '#1E9C7A');
                }
            }

            // Лестница посередине.
            c.fillStyle = 'rgba(122,58,30,.25)';
            c.fillRect(cx - 18, base - steps * sh, 36, steps * sh);
            const s = 0.6, topY = base - steps * sh;
            bear(c, 'cowboy', t >= 0.6 ? 'panic' : 'calm', cx, topY, s);
            const Pb = bearPts(topY, s);

            if (t > 0.6)
            {
                sweat(c, cx, Pb.head, s, time);
            }

            // Бархан: до 60% — съедает ступени, дальше — по мишке.
            const L = t <= 0.6 ? lerp(base, topY + 4, t / 0.6) : lerp(Pb.knee, Pb.chin + 6, (t - 0.6) / 0.4);
            sandPile(c, L + pulse * 22, time, { peaks: [ { x: 30, w: 60, h: 30 }, { x: 270, w: 70, h: 24 } ] });
            // Песчаная буря: горизонтальные полосы и крупинки.
            for (let i = 0; i < 18; i++)
            {
                const y = (i * 23) % H;
                const u = (time * (0.6 + (i % 4) * 0.2) + i * 0.13) % 1;
                c.strokeStyle = hexA('#FFFFFF', (0.25 + t * 0.35) * Math.sin(u * Math.PI));
                c.lineWidth = 2;
                c.beginPath();
                c.moveTo(lerp(-60, W + 60, u), y);
                c.lineTo(lerp(-60, W + 60, u) - 40 - t * 30, y + 4);
                c.stroke();
            }

            c.fillStyle = hexA('#F5C46A', 0.12 + t * 0.2);
            c.fillRect(0, 0, W, H);

            if (pulse > 0)
            {
                for (let i = 0; i < 5; i++)
                {
                    c.strokeStyle = hexA('#FFFFFF', pulse);
                    c.lineWidth = 4;
                    c.beginPath();
                    const y = L - 20 - i * 14;
                    c.moveTo(20 + (1 - pulse) * 80, y);
                    c.bezierCurveTo(100, y - 20, 180, y + 10, 260 + (1 - pulse) * 40, y - 8);
                    c.stroke();
                }

                say(c, 'фух!', 70, L - 80);
            }

            minus(c, 230, L - 40, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    S.sandKit = { dig, sandPile, stream, spray, fret, serpent, level };
    WORLDS.sand = {
        name: 'Пустыня',
        color: '#E8A94E',
        ask: 'Ваша просьба: «засыпать, например, в пирамиде… красивой, типа пирамиды майя, образно».',
        concepts: [ temple, hourglass, summit ]
    };
})();
