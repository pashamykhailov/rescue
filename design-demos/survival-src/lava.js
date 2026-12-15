/* Лава: кратер вулкана · лава ползёт по склону · корзинка над жерлом. Лава густая и бурлит. */
(function ()
{
    const { W, H, F, TAU, lerp, clamp, lin, rad, rr, bear, bearPts, surfPath, strokeSurf, sweat, say, frame, clipRoom, minus, pct, hexA, rng } = S;
    const C = { frame: '#7A2E55', frameDark: '#2E0D1F' };

    /** Бурлящая лава с поверхностью f: градиент, светящаяся кромка, корка, пузыри-купола, брызги. */
    function lava (c, L, time, opts = {})
    {
        const x0 = opts.x0 ?? -4, x1 = opts.x1 ?? W + 4, bottom = opts.bottom ?? H;
        const domes = [];
        const R = rng(opts.seed || 5);

        // Пузыри-купола: растут, лопаются (кольцо и капли), начинаются заново.
        for (let i = 0; i < (opts.bubbles ?? 5); i++)
        {
            const x = x0 + 20 + R() * (x1 - x0 - 40);
            const period = 1.6 + R() * 1.4;
            const u = ((time + R() * 5) / period) % 1;
            domes.push({ x, u, r: 9 + R() * 10 });
        }

        const f = (x) =>
        {
            let y = L + Math.sin(x * 0.035 + time * 0.9) * 3.5 + Math.sin(x * 0.09 - time * 1.4) * 1.8;

            for (const d of domes)
            {
                if (d.u < 0.8)
                {
                    const k = d.u / 0.8;
                    const rr2 = d.r * (0.4 + k);
                    const dx = x - d.x;

                    if (Math.abs(dx) < rr2)
                    {
                        y -= Math.sqrt(rr2 * rr2 - dx * dx) * 0.75 * k;
                    }
                }
            }

            return y;
        };

        // Тёплый свет на стене над лавой.
        c.fillStyle = lin(c, L - 150, L, [ [ 0, 'rgba(255,120,40,0)' ], [ 1, 'rgba(255,140,50,.45)' ] ]);
        c.fillRect(x0, L - 150, x1 - x0, 150);

        c.save();
        c.shadowColor = '#FF8A2A';
        c.shadowBlur = 26;
        surfPath(c, f, bottom, x0, x1);
        c.fillStyle = lin(c, L - 20, bottom, [ [ 0, '#FFE27A' ], [ 0.08, '#FFB13B' ], [ 0.25, '#FF7A22' ], [ 0.6, '#D6421E' ], [ 1, '#7A1830' ] ]);
        c.fill();
        c.restore();
        c.save();
        surfPath(c, f, bottom, x0, x1);
        c.clip();

        // Корка: тёмные плиты с раскалёнными швами плывут по поверхности.
        const Rc = rng((opts.seed || 5) + 11);

        for (let i = 0; i < 6; i++)
        {
            const span = x1 - x0 + 120;
            const x = x0 - 60 + ((Rc() * span + time * (8 + Rc() * 10)) % span);
            const y = L + 10 + Rc() * 14;
            const w = 26 + Rc() * 22, h = 7 + Rc() * 4;
            c.fillStyle = 'rgba(90,20,30,.55)';
            rr(c, x, y, w, h, h / 2);
            c.fill();
            c.strokeStyle = 'rgba(255,226,122,.7)';
            c.lineWidth = 1.4;
            c.stroke();
        }

        // Горячие прожилки.
        [ 30, 62 ].forEach((d, i) => strokeSurf(c, (x) => L + d + Math.sin(x * 0.04 + time * 1.2 + i * 2) * 5, 'rgba(255,226,122,.35)', 3, x0, x1));
        c.restore();
        strokeSurf(c, (x) => f(x) + 1, '#FFF1B0', 3.5, x0, x1);

        // Лопнувшие пузыри: кольцо и капли.
        for (const d of domes)
        {
            if (d.u >= 0.8)
            {
                const k = (d.u - 0.8) / 0.2;
                c.strokeStyle = hexA('#FFE27A', 1 - k);
                c.lineWidth = 2.5;
                c.beginPath();
                c.ellipse(d.x, L, d.r * (1 + k * 1.5), d.r * 0.35 * (1 + k), 0, 0, TAU);
                c.stroke();

                for (let j = 0; j < 5; j++)
                {
                    const a = -Math.PI * (0.15 + 0.7 * (j / 4));
                    const dist = k * 30;
                    c.fillStyle = hexA('#FFB13B', 1 - k);
                    c.beginPath();
                    c.arc(d.x + Math.cos(a) * dist, L + Math.sin(a) * dist + k * k * 26, 2.6, 0, TAU);
                    c.fill();
                }
            }
            else
            {
                // Блик на куполе.
                const k = d.u / 0.8;
                c.fillStyle = hexA('#FFFFFF', 0.5 * k);
                c.beginPath();
                c.arc(d.x - d.r * 0.3 * k, L - d.r * 0.55 * k, 2.2 * k + 0.5, 0, TAU);
                c.fill();
            }
        }

        // Угольки.
        const Re = rng((opts.seed || 5) + 3);

        for (let i = 0; i < 10; i++)
        {
            const x = x0 + Re() * (x1 - x0);
            const u = (time * (0.25 + Re() * 0.3) + Re()) % 1;
            c.fillStyle = hexA('#FFC24A', 1 - u);
            c.beginPath();
            c.arc(x + Math.sin(u * 6 + i) * 6, L - u * 90, 2 * (1 - u) + 0.6, 0, TAU);
            c.fill();
        }

        return f;
    }

    /** Пар при остывании (сбор фишек): облачка поднимаются, тёмная корка на миг затягивает поверхность. */
    function steam (c, x, y, pulse, w = 120)
    {
        if (pulse <= 0)
        {
            return;
        }

        const u = 1 - pulse;

        for (let i = 0; i < 6; i++)
        {
            const px = x - w / 2 + (i / 5) * w;
            c.fillStyle = hexA('#FFFFFF', pulse * 0.75);
            c.beginPath();
            c.arc(px + Math.sin(i * 2) * 6, y - 10 - u * 60 - (i % 2) * 10, 10 + u * 16, 0, TAU);
            c.fill();
        }
    }

    function crater (c)
    {
        c.fillStyle = lin(c, 0, H, [ [ 0, '#2A0B1E' ], [ 1, '#4A1B38' ] ]);
        c.fillRect(0, 0, W, H);
        // Каменные стены кратера с раскалёнными трещинами.
        const R = rng(9);
        c.fillStyle = '#3A1530';

        for (let i = 0; i < 14; i++)
        {
            const x = R() * W, y = R() * (H - 60);
            c.beginPath();
            c.ellipse(x, y, 30 + R() * 30, 18 + R() * 16, R() * 3, 0, TAU);
            c.fill();
        }

        c.strokeStyle = 'rgba(255,138,42,.55)';
        c.lineWidth = 2;
        c.lineCap = 'round';

        for (let i = 0; i < 7; i++)
        {
            let x = R() * W, y = R() * (H - 80);
            c.beginPath();
            c.moveTo(x, y);

            for (let j = 0; j < 4; j++)
            {
                x += (R() - 0.5) * 30;
                y += 12 + R() * 14;
                c.lineTo(x, y);
            }

            c.stroke();
        }

        // Небо в жерле сверху.
        c.fillStyle = lin(c, 0, 70, [ [ 0, '#FF8A5C' ], [ 1, 'rgba(255,138,92,0)' ] ]);
        c.beginPath();
        c.ellipse(W / 2, -10, 120, 70, 0, 0, TAU);
        c.fill();
    }

    // ---------- А · ваша идея: мишка на столбе в кратере вулкана ----------
    const craterScene = {
        user: true,
        title: 'Островок в кратере',
        pitch: 'Мишка стоит на каменном столбе посреди кратера вулкана. Снизу поднимается озеро лавы: густые купола-пузыри вздуваются и лопаются, плывёт корка, летят угольки, стены светятся. Видно и столб — сколько ещё осталось.',
        match: 'шипение и пар: лава остывает тёмной коркой и опускается.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.78, bx = 150, top = F - 128;
            c.save();
            clipRoom(c);
            crater(c);
            const P = bearPts(top, s);
            const L = t <= 0.6 ? lerp(F + 6, P.chest, t / 0.6) : lerp(P.chest, P.chin + 4, (t - 0.6) / 0.4);
            const Ld = L + pulse * 8;
            // Базальтовый столб из шестигранников.
            c.fillStyle = '#2E0D1F';
            c.beginPath();
            c.moveTo(bx - 52, top);
            c.lineTo(bx + 52, top);
            c.lineTo(bx + 60, H);
            c.lineTo(bx - 60, H);
            c.fill();
            [ -36, -12, 12, 36 ].forEach((x, i) =>
            {
                c.fillStyle = i % 2 ? '#4A1B38' : '#55203F';
                c.fillRect(bx + x - 11, top + 4, 22, H - top);
            });
            c.fillStyle = '#6A2A4E';
            rr(c, bx - 56, top - 8, 112, 14, 6);
            c.fill();
            bear(c, 'firefighter', t >= 0.6 ? 'panic' : 'calm', bx, top - 2, s);

            if (t > 0.6)
            {
                sweat(c, bx, P.head, s, time);
            }

            lava(c, Ld, time, { seed: 5, bubbles: 6 });

            if (pulse > 0)
            {
                // Корка затягивает поверхность.
                surfPath(c, (x) => Ld + Math.sin(x * 0.05) * 2, Ld + 14);
                c.fillStyle = hexA('#3A1530', pulse * 0.8);
                c.fill();
            }

            steam(c, bx, Ld, pulse, 220);
            minus(c, 70, Ld - 50, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- Б · лава ползёт по склону к мишке ----------
    const slope = {
        title: 'Лава ползёт к камню',
        pitch: 'Вид снаружи: позади извергается вулкан, мишка стоит на валуне. Слева к нему ползёт язык лавы — бугристый, с кромкой и коркой. Сначала угроза — это расстояние, с паники (60%) лава окружила камень и поднимается по нему.',
        match: 'мишка плещет ведром воды: пар, край лавы застывает чёрным камнем и отползает.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.66, bx = 214;
            c.save();
            clipRoom(c);
            // Вечернее небо и вулкан.
            c.fillStyle = lin(c, 0, H, [ [ 0, '#3A1550' ], [ 0.55, '#C2486A' ], [ 1, '#FF9A5C' ] ]);
            c.fillRect(0, 0, W, H);
            c.fillStyle = '#2E0D1F';
            c.beginPath();
            c.moveTo(-20, 300);
            c.lineTo(70, 130);
            c.lineTo(112, 130);
            c.lineTo(220, 300);
            c.fill();
            // Извержение: фонтан и дым.
            c.fillStyle = rad(c, 91, 128, 4, 60, [ [ 0, 'rgba(255,226,122,.95)' ], [ 1, 'rgba(255,120,40,0)' ] ]);
            c.fillRect(30, 70, 120, 120);

            for (let i = 0; i < 8; i++)
            {
                const u = (time * 0.7 + i / 8) % 1;
                c.fillStyle = hexA('#FFB13B', 1 - u);
                c.beginPath();
                c.arc(91 + Math.sin(i * 2.3) * u * 40, 128 - Math.sin(u * Math.PI) * 70, 3, 0, TAU);
                c.fill();
            }

            for (let i = 0; i < 4; i++)
            {
                const u = (time * 0.15 + i / 4) % 1;
                c.fillStyle = hexA('#7A4A6A', 0.6 * (1 - u));
                c.beginPath();
                c.arc(91 + u * 40, 110 - u * 120, 16 + u * 30, 0, TAU);
                c.fill();
            }

            // Ручей лавы с вулкана.
            c.strokeStyle = '#FF7A22';
            c.lineWidth = 6;
            c.beginPath();
            c.moveTo(96, 134);
            c.quadraticCurveTo(110, 220, 60, 300);
            c.stroke();
            // Земля.
            c.fillStyle = '#4A1B38';
            c.fillRect(0, 300, W, H);
            c.fillStyle = '#5A2140';
            c.fillRect(0, 296, W, 8);
            // Валун.
            const rockL = bx - 66, rockTop = F - 74;
            c.fillStyle = '#2E0D1F';
            c.beginPath();
            c.moveTo(rockL, F + 6);
            c.quadraticCurveTo(rockL - 6, rockTop + 10, bx - 30, rockTop);
            c.lineTo(bx + 46, rockTop + 2);
            c.quadraticCurveTo(bx + 84, rockTop + 20, bx + 86, F + 6);
            c.fill();
            c.fillStyle = '#55203F';
            rr(c, bx - 40, rockTop - 6, 90, 12, 6);
            c.fill();
            bear(c, 'ninja', t >= 0.6 ? 'panic' : 'calm', bx + 4, rockTop - 2, s);
            const P = bearPts(rockTop - 2, s);

            // Язык лавы: до паники ползёт к камню, после — поднимается по нему.
            const push = pulse * 26;
            const front = t <= 0.6 ? lerp(-30, rockL + 6, Math.pow(t / 0.6, 0.9)) - push : rockL + 6 + 70;
            const level = t <= 0.6 ? F - lerp(10, 26, t / 0.6) : lerp(F - 26, P.chin + 4, (t - 0.6) / 0.4) + pulse * 6;
            c.save();
            c.beginPath();
            c.rect(-4, 0, Math.max(0, front) + 4, H);

            if (t > 0.6)
            {
                c.rect(-4, 0, W + 8, H);
            }

            c.clip();
            const f = lava(c, level, time, { seed: 8, bubbles: 4 });
            c.restore();

            // Бугристый фронт с коркой.
            if (t <= 0.6 && front > 0)
            {
                for (let i = 0; i < 4; i++)
                {
                    const y = level + 4 + i * 6;
                    const bump = 8 + Math.sin(time * 2 + i) * 3;
                    c.fillStyle = i === 0 ? '#FFB13B' : '#FF7A22';
                    c.beginPath();
                    c.arc(front, y, bump, 0, TAU);
                    c.fill();
                }

                c.strokeStyle = '#FFF1B0';
                c.lineWidth = 2.5;
                c.beginPath();
                c.arc(front, level + 4, 10, -1.2, 1.2);
                c.stroke();
            }

            if (pulse > 0)
            {
                // Ведро воды дугой из лап мишки к фронту лавы.
                const u = 1 - pulse;
                for (let i = 0; i < 9; i++)
                {
                    const x = lerp(bx - 30, Math.max(40, front), Math.min(1, u * 1.6)) + i * 4;
                    const y = P.chest - Math.sin(Math.min(1, u * 1.6) * Math.PI) * 50 + i * 2 + (Math.min(1, u * 1.6)) * (level - P.chest);
                    c.fillStyle = hexA('#7FE3F7', pulse);
                    c.beginPath();
                    c.arc(x, y, 3.5, 0, TAU);
                    c.fill();
                }

                steam(c, Math.max(40, front), level, pulse * 0.8, 70);
            }

            if (t > 0.6)
            {
                sweat(c, bx + 4, P.head, s, time);
            }

            minus(c, 60, 260, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- В · корзинка на верёвке над жерлом ----------
    const basket = {
        title: 'Корзинка над жерлом',
        pitch: 'Мишка в плетёной корзинке висит на верёвке над бурлящим жерлом. Верёвка разматывается и перетирается — корзинка опускается к лаве. Лава сама на месте, двигается мишка: свежо и очень наглядно.',
        match: 'мишка крутит ручку лебёдки — корзинка рывком поднимается.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.62, bx = 150;
            c.save();
            clipRoom(c);
            crater(c);
            const L = F - 50;
            // Лебёдка на балке.
            c.fillStyle = '#2E0D1F';
            c.fillRect(0, 26, W, 16);
            c.fillStyle = '#8A5A34';
            c.fillRect(0, 22, W, 10);
            const spin = time * 1.4 + pulse * 6;
            c.save();
            c.translate(bx, 44);
            c.rotate(spin);
            c.fillStyle = '#B07A4A';
            c.beginPath();
            c.arc(0, 0, 16, 0, TAU);
            c.fill();
            c.strokeStyle = '#5E3410';
            c.lineWidth = 3;

            for (let i = 0; i < 4; i++)
            {
                c.beginPath();
                c.moveTo(0, 0);
                c.lineTo(Math.cos(i * Math.PI / 2) * 16, Math.sin(i * Math.PI / 2) * 16);
                c.stroke();
            }

            c.restore();
            // Корзинка: дно опускается от 230 до лавы.
            const bottom = lerp(200, L + 6, Math.pow(t, 1.15)) - pulse * 22;
            const sway = Math.sin(time * 1.3) * 0.04;
            const top = bottom - 46;
            c.strokeStyle = '#C9A06A';
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(bx, 60);
            c.lineTo(bx + sway * 200, top - 50);
            c.stroke();

            // Перетёртые волокна (тем больше, чем выше угроза).
            for (let i = 0; i < Math.round(t * 7); i++)
            {
                c.strokeStyle = '#E8C99A';
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(bx + sway * 60, 92);
                c.lineTo(bx + sway * 60 + (i % 2 ? 1 : -1) * (6 + i * 2), 96 + i * 3);
                c.stroke();
            }

            // Стропы.
            c.strokeStyle = '#C9A06A';
            c.lineWidth = 2;
            [ -54, 54 ].forEach((dx) =>
            {
                c.beginPath();
                c.moveTo(bx + sway * 200, top - 50);
                c.lineTo(bx + dx, top + 4);
                c.stroke();
            });
            bear(c, 'rockstar', t >= 0.6 ? 'panic' : 'calm', bx, bottom - 8, s, { rot: sway });
            // Плетёная корзинка.
            c.fillStyle = '#B07A4A';
            c.beginPath();
            c.moveTo(bx - 60, top);
            c.lineTo(bx + 60, top);
            c.lineTo(bx + 48, bottom);
            c.lineTo(bx - 48, bottom);
            c.fill();
            c.strokeStyle = '#7A4A22';
            c.lineWidth = 2;

            for (let y = top + 9; y < bottom; y += 9)
            {
                c.beginPath();
                c.moveTo(bx - 58, y);
                c.lineTo(bx + 58, y);
                c.stroke();
            }

            c.fillStyle = '#D9A066';
            rr(c, bx - 64, top - 6, 128, 10, 5);
            c.fill();

            if (t > 0.6)
            {
                sweat(c, bx, bearPts(bottom - 8, s).head, s, time);
            }

            lava(c, L, time, { seed: 3, bubbles: 6 });
            const heat = clamp((bottom - (L - 120)) / 120);
            c.fillStyle = hexA('#FF8A2A', heat * 0.25);
            c.fillRect(0, 0, W, H);

            if (pulse > 0)
            {
                c.font = '900 15px "Segoe UI Black",system-ui';
                c.fillStyle = '#FFE27A';
                c.textAlign = 'center';
                c.fillText('скрип-скрип!', bx + 70, 76);
            }

            minus(c, 62, top - 20, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    S.lavaKit = { lava, steam, crater };
    WORLDS.lava = {
        name: 'Лава',
        color: '#FF6A2A',
        ask: 'Ваша просьба: «мишка стоит на вулкане и к нему подбирается лава… лава должна красиво бурлить».',
        concepts: [ craterScene, slope, basket ]
    };
})();
