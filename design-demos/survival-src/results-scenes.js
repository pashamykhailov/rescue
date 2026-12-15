/* Финальные кадры миров для экранов победы и проигрыша. Каждая сцена — 300×400 (как сцены выживания),
   рисуется настоящим мишкой. SCN[мир].win/lose (c, time). focus — центр «кадра» для круглых и фото-окон. */
(function ()
{
    const { W, H, TAU, lerp, clamp, lin, rad, rr, bear, hexA, rng, sparkle, star, say, sweat } = S;
    const { ship, island, cloud, gull } = S.seaKit;
    const { duckRing, waterBack, waterFront, bubbles } = S.waterKit;

    // ---------- общие кусочки ----------

    function confetti (c, time, cols, n = 26, seed = 3)
    {
        const R = rng(seed);

        for (let i = 0; i < n; i++)
        {
            const x = R() * W, sp = 30 + R() * 40;
            const y = ((R() * H + time * sp) % (H + 20)) - 10;
            c.save();
            c.translate(x + Math.sin(time * 2 + i) * 8, y);
            c.rotate(time * (1 + R() * 2) + i);
            c.fillStyle = cols[i % cols.length];
            c.fillRect(-4, -2, 8, 4);
            c.restore();
        }
    }

    function sky (c, stops, h = H)
    {
        c.fillStyle = lin(c, 0, h, stops);
        c.fillRect(-2, -2, W + 4, h + 4);
    }

    function stars (c, time, n, h, seed = 7)
    {
        const R = rng(seed);

        for (let i = 0; i < n; i++)
        {
            c.fillStyle = hexA('#FFFFFF', 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 2 + i)));
            c.beginPath();
            c.arc(R() * W, R() * h, 0.8 + R() * 1.3, 0, TAU);
            c.fill();
        }
    }

    /** Шапка-капюшон из снега или песка на голове: полукруглый бугор. */
    function cap (c, x, y, w, col, shade)
    {
        c.fillStyle = shade;
        c.beginPath();
        c.ellipse(x, y + 3, w, w * 0.42, 0, Math.PI, 0);
        c.fill();
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, w, w * 0.42, 0, Math.PI, 0);
        c.fill();
    }

    function bucket (c, x, y, rot, s = 1)
    {
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        c.scale(s, s);
        c.fillStyle = '#7FA2C8';
        c.beginPath();
        c.moveTo(-14, -12);
        c.lineTo(14, -12);
        c.lineTo(10, 12);
        c.lineTo(-10, 12);
        c.closePath();
        c.fill();
        c.fillStyle = '#A8C4E0';
        c.fillRect(-14, -12, 28, 5);
        c.strokeStyle = '#4E6E90';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, -12, 13, Math.PI, 0);
        c.stroke();
        c.restore();
    }

    function fin (c, x, y, s, dir = 1)
    {
        c.save();
        c.translate(x, y);
        c.scale(s * dir, s);
        c.fillStyle = '#5B7A99';
        c.beginPath();
        c.moveTo(-16, 0);
        c.quadraticCurveTo(-6, -8, 4, -34);
        c.quadraticCurveTo(10, -12, 18, 0);
        c.closePath();
        c.fill();
        c.fillStyle = '#7E9CB8';
        c.beginPath();
        c.moveTo(-8, 0);
        c.quadraticCurveTo(0, -10, 4, -30);
        c.quadraticCurveTo(2, -10, 2, 0);
        c.fill();
        c.restore();
    }

    function tapeX (c, x, y, len)
    {
        S.spaceKit.tape(c, x, y, len, 0.7);
        S.spaceKit.tape(c, x, y, len, -0.7);
    }

    function campfire (c, x, y, power, time)
    {
        c.fillStyle = rad(c, x, y - 14, 4, 50 + power * 90, [ [ 0, hexA('#FFB13B', 0.55 * power + 0.08) ], [ 1, 'rgba(255,177,59,0)' ] ]);
        c.fillRect(x - 160, y - 170, 320, 260);
        c.fillStyle = '#6B3E1E';
        [ 0.35, -0.35 ].forEach((a) =>
        {
            c.save();
            c.translate(x, y);
            c.rotate(a);
            rr(c, -26, -6, 52, 12, 6);
            c.fill();
            c.restore();
        });

        if (power <= 0.02)
        {
            // Погас: дымок.
            for (let i = 0; i < 4; i++)
            {
                const u = (time * 0.4 + i / 4) % 1;
                c.fillStyle = hexA('#B8C4D4', 0.6 * (1 - u));
                c.beginPath();
                c.arc(x + Math.sin(u * 6 + i) * 8, y - 10 - u * 70, 6 + u * 10, 0, TAU);
                c.fill();
            }

            return;
        }

        const h = 10 + power * 50;
        [ [ '#FF5A2A', 1 ], [ '#FFB13B', 0.7 ], [ '#FFF1B0', 0.4 ] ].forEach(([ col, k ], i) =>
        {
            const w = (12 + power * 16) * k;
            const hh = h * k * (1 + Math.sin(time * 9 + i) * 0.08);
            c.fillStyle = col;
            c.beginPath();
            c.moveTo(x - w, y - 2);
            c.quadraticCurveTo(x - w * 0.9, y - hh * 0.6, x + Math.sin(time * 6 + i) * 3, y - hh);
            c.quadraticCurveTo(x + w * 0.9, y - hh * 0.6, x + w, y - 2);
            c.fill();
        });

        for (let i = 0; i < 6; i++)
        {
            const u = (time * 0.8 + i / 6) % 1;
            c.fillStyle = hexA('#FFC24A', (1 - u) * power);
            c.beginPath();
            c.arc(x + Math.sin(i * 3 + time) * 12, y - h - u * 50, 2.2, 0, TAU);
            c.fill();
        }
    }

    function mountains (c, base, cols)
    {
        [ [ 40, 0.42, 90 ], [ 170, 0.3, 120 ], [ 285, 0.4, 95 ] ].forEach(([ x, py, w ], i) =>
        {
            const y = H * py;
            c.fillStyle = cols[i % cols.length];
            c.beginPath();
            c.moveTo(x - w, base);
            c.lineTo(x, y);
            c.lineTo(x + w, base);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.moveTo(x - w * 0.28, y + 40);
            c.lineTo(x, y);
            c.lineTo(x + w * 0.28, y + 40);
            c.lineTo(x + w * 0.12, y + 32);
            c.lineTo(x, y + 42);
            c.lineTo(x - w * 0.12, y + 32);
            c.fill();
        });
    }

    function aurora (c, time)
    {
        [ [ '#7CF2C4', 0 ], [ '#C79BFF', 1.4 ] ].forEach(([ col, ph ], k) =>
        {
            c.save();
            c.globalAlpha = 0.45;
            c.fillStyle = lin(c, 40, 160, [ [ 0, hexA(col, 0) ], [ 0.5, col ], [ 1, hexA(col, 0) ] ]);
            c.beginPath();
            c.moveTo(0, 90 + k * 20);

            for (let x = 0; x <= W; x += 10)
            {
                c.lineTo(x, 70 + k * 24 + Math.sin(x * 0.03 + time * 0.8 + ph) * 18);
            }

            for (let x = W; x >= 0; x -= 10)
            {
                c.lineTo(x, 130 + k * 24 + Math.sin(x * 0.025 + time * 0.6 + ph) * 22);
            }

            c.fill();
            c.restore();
        });
    }

    // ---------- вода: остров и акула ----------

    function bay (c, time, dusk)
    {
        sky(c, dusk ? [ [ 0, '#8FB4D8' ], [ 1, '#D7E8F2' ] ] : [ [ 0, '#7FD8FF' ], [ 1, '#E6FAFF' ] ], 160);

        if (!dusk)
        {
            c.fillStyle = rad(c, 236, 52, 6, 70, [ [ 0, 'rgba(255,240,150,.95)' ], [ 1, 'rgba(255,240,150,0)' ] ]);
            c.fillRect(150, 0, 170, 140);
            c.fillStyle = '#FFE46A';
            c.beginPath();
            c.arc(236, 52, 20, 0, TAU);
            c.fill();
        }

        cloud(c, 30 + (time * 4) % 60, 46, 0.8, dusk ? '#EEF3F8' : '#FFFFFF');
        cloud(c, 160, 80, 0.6, dusk ? '#EEF3F8' : '#FFFFFF');
        c.fillStyle = lin(c, 150, H, [ [ 0, '#5FD0EE' ], [ 1, '#1E9CD0' ] ]);
        c.fillRect(0, 150, W, H - 150);
        island(c, 236, 152, 60, time);
        // Сундук на острове.
        c.fillStyle = '#8A4A22';
        rr(c, 250, 132, 22, 15, 3);
        c.fill();
        c.fillStyle = '#FFD86B';
        c.fillRect(250, 138, 22, 3);

        for (let i = 0; i < 10; i++)
        {
            const y = 160 + (i * 13) % 60;
            const x = (i * 71 + time * (6 + (i % 3) * 4)) % (W + 40) - 20;
            c.strokeStyle = 'rgba(255,255,255,.55)';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x + 12, y);
            c.stroke();
        }
    }

    function waterScene (c, time, win)
    {
        bay(c, time, !win);
        ship(c, 64, 182 + Math.sin(time * 1.3) * 2, 0.95, { tilt: Math.sin(time * 1.1) * 0.03 });
        const s = 0.82, bx = 150;
        const L = 282 + Math.sin(time * 1.1) * 4;
        const puff = win ? 1 : 0;
        const rel = win ? 18 : 90;
        const ringY = L - 4 + Math.sin(time * 2.2) * 2;
        const feet = L + rel * s;

        if (win)
        {
            // Акула уплывает к горизонту.
            const u = (time * 0.12) % 1;
            fin(c, lerp(230, 330, u), 214 - u * 10, 0.6 - u * 0.3, 1);
            c.font = '900 13px "Segoe UI Black",system-ui';
            c.fillStyle = '#0B2E33';
            c.textAlign = 'left';
            c.fillText('пока!', lerp(222, 322, u), 180 - u * 10);
        }

        waterBack(c, L, time);
        duckRing(c, bx, ringY, s, puff, 'back');
        bear(c, 'diver', win ? 'saved' : 'panic', bx, feet, s);
        waterFront(c, L, time, win ? 0.72 : 0.78);
        duckRing(c, bx, ringY, s, puff, 'front');

        if (win)
        {
            gull(c, 210, 110, time);
            gull(c, 240, 96, time + 1);
            confetti(c, time, [ '#FFD23A', '#FF6AA2', '#3BDDB0', '#FFFFFF' ]);
        }
        else
        {
            // Плавник кружит у самого мишки, пузыри «буль».
            const a = time * 1.2;
            fin(c, bx + Math.cos(a) * 96, L + 16 + Math.sin(a) * 10, 0.9, Math.sin(a) > 0 ? -1 : 1);
            bubbles(c, L, time, 3, 10);
            say(c, 'буль!', bx + 70, feet - 160 * s);
            sweat(c, bx, feet - 118 * s, s, time);
        }
    }

    // ---------- лава: вулкан ----------

    function volcanoBg (c, time, calm)
    {
        sky(c, [ [ 0, '#2A1450' ], [ 0.55, '#7A2E5A' ], [ 1, '#FF8A5C' ] ], 260);
        stars(c, time, 26, 150);
        c.fillStyle = '#3A1530';
        c.beginPath();
        c.moveTo(-10, 270);
        c.lineTo(70, 120);
        c.lineTo(120, 120);
        c.lineTo(210, 270);
        c.fill();
        c.fillStyle = calm ? '#8A8A9A' : '#FF6A2A';
        c.beginPath();
        c.ellipse(95, 122, 26, 6, 0, 0, TAU);
        c.fill();

        // Дым: спокойный — белые пухлые облачка, иначе — тёмный с искрами.
        for (let i = 0; i < 5; i++)
        {
            const u = (time * 0.15 + i / 5) % 1;
            c.fillStyle = calm ? hexA('#FFFFFF', 0.7 * (1 - u)) : hexA('#3A2A3A', 0.7 * (1 - u));
            c.beginPath();
            c.arc(95 + Math.sin(u * 5 + i) * 14 + u * 30, 110 - u * 100, 10 + u * 18, 0, TAU);
            c.fill();
        }

        c.fillStyle = '#4A1B38';
        c.fillRect(-2, 262, W + 4, H);
    }

    function rock (c, x, y, w)
    {
        c.fillStyle = '#5A4A5E';
        c.beginPath();
        c.moveTo(x - w, H);
        c.lineTo(x - w * 0.8, y + 6);
        c.quadraticCurveTo(x, y - 8, x + w * 0.85, y + 4);
        c.lineTo(x + w, H);
        c.fill();
        c.fillStyle = '#7A6A80';
        c.beginPath();
        c.moveTo(x - w * 0.8, y + 6);
        c.quadraticCurveTo(x, y - 8, x + w * 0.85, y + 4);
        c.lineTo(x + w * 0.7, y + 14);
        c.quadraticCurveTo(x, y + 4, x - w * 0.7, y + 16);
        c.fill();
    }

    function lavaScene (c, time, win)
    {
        volcanoBg(c, time, win);
        const s = 0.8, bx = 172, ry = 318;

        if (win)
        {
            // Застывшая корка с тлеющими швами.
            c.fillStyle = '#6E6470';
            c.fillRect(-2, 330, W + 4, H);
            c.strokeStyle = 'rgba(255,138,42,.7)';
            c.lineWidth = 2.5;
            const R = rng(5);

            for (let i = 0; i < 8; i++)
            {
                const x = R() * W;
                c.beginPath();
                c.moveTo(x, 336);
                c.lineTo(x + 14, 352 + R() * 20);
                c.lineTo(x - 6, 384);
                c.stroke();
            }

            rock(c, bx, ry, 74);
            bear(c, 'firefighter', 'saved', bx, ry, s);
            bucket(c, bx + 58, ry - 96, Math.PI * 0.95 + Math.sin(time * 3) * 0.2, 1.3);
            // Пар столбами.
            for (let i = 0; i < 6; i++)
            {
                const u = (time * 0.35 + i / 6) % 1;
                c.fillStyle = hexA('#FFFFFF', 0.7 * (1 - u));
                c.beginPath();
                c.arc(30 + i * 50 + Math.sin(u * 6 + i) * 8, 336 - u * 120, 8 + u * 14, 0, TAU);
                c.fill();
            }

            confetti(c, time, [ '#FFB13B', '#FFE46A', '#FF6AA2' ], 18, 8);
        }
        else
        {
            rock(c, bx, ry, 74);
            c.save();
            c.filter = 'brightness(0.55) saturate(0.6)';
            bear(c, 'firefighter', 'panic', bx, ry, s);
            c.restore();
            bucket(c, bx - 4, ry - 176 * s + 4, Math.PI + 0.15, 1.2);
            S.lavaKit.lava(c, ry - 6 + Math.sin(time) * 2, time, { bubbles: 6 });

            // Дымок с макушки.
            for (let i = 0; i < 4; i++)
            {
                const u = (time * 0.6 + i / 4) % 1;
                c.fillStyle = hexA('#5A4A5A', 0.6 * (1 - u));
                c.beginPath();
                c.arc(bx + 30 + Math.sin(u * 7) * 6, ry - 160 * s - u * 60, 5 + u * 10, 0, TAU);
                c.fill();
            }

            say(c, 'кхе-кхе', bx - 70, ry - 190 * s);
        }
    }

    // ---------- пустыня: храм майя ----------

    function templeBg (c, time)
    {
        c.fillStyle = '#E8B98A';
        c.fillRect(0, 0, W, H);

        for (let row = 0; row < 15; row++)
        {
            const y = row * 28 - 4;

            for (let x = (row % 2) * -30; x < W; x += 60)
            {
                c.fillStyle = (row * 7 + x) % 3 ? '#E3AE7C' : '#DBA06C';
                rr(c, x + 2, y + 2, 56, 24, 5);
                c.fill();
            }
        }

        S.sandKit.fret(c, 0, 14, W, 22, '#FFE3A1', '#1E9C7A');
        // Арка-проход со светом.
        c.fillStyle = '#9A4A26';
        rr(c, 102, 90, 96, 230, 4);
        c.fill();
        c.fillStyle = lin(c, 90, 320, [ [ 0, '#FF9E5C' ], [ 0.6, '#FFD39A' ], [ 1, '#FFF0C8' ] ]);
        c.beginPath();
        c.moveTo(110, 320);
        c.lineTo(110, 160);

        for (let i = 0; i < 4; i++)
        {
            c.lineTo(110 + i * 9, 160 - i * 16);
            c.lineTo(110 + (i + 1) * 9, 160 - i * 16);
        }

        c.lineTo(154, 96);

        for (let i = 3; i >= 0; i--)
        {
            c.lineTo(190 - (i + 1) * 9, 160 - i * 16);
            c.lineTo(190 - i * 9, 160 - i * 16);
        }

        c.lineTo(190, 320);
        c.fill();
        c.fillStyle = 'rgba(255,240,190,.4)';
        c.beginPath();
        c.moveTo(128, 120);
        c.lineTo(172, 120);
        c.lineTo(250, H);
        c.lineTo(50, H);
        c.fill();
    }

    function idol (c, x, y, time)
    {
        // Золотая статуэтка-лапка на постаменте (свой символ игры).
        c.fillStyle = '#9A4A26';
        rr(c, x - 22, y - 8, 44, 18, 4);
        c.fill();
        c.fillStyle = '#E0A22A';
        c.beginPath();
        c.ellipse(x, y - 24, 16, 14, 0, 0, TAU);
        c.fill();
        c.fillStyle = '#FFD84A';
        c.beginPath();
        c.ellipse(x, y - 26, 14, 12, 0, 0, TAU);
        c.fill();
        [ [ -12, -44 ], [ -4, -50 ], [ 5, -50 ], [ 13, -44 ] ].forEach(([ dx, dy ]) =>
        {
            c.beginPath();
            c.arc(x + dx, y + dy, 5, 0, TAU);
            c.fill();
        });
        sparkle(c, x + 16, y - 52, 6, '#FFFFFF', 0.5 + 0.5 * Math.sin(time * 4));
        sparkle(c, x - 18, y - 30, 4, '#FFFFFF', 0.5 + 0.5 * Math.sin(time * 4 + 2));
    }

    function sandScene (c, time, win)
    {
        templeBg(c, time);
        const s = 0.78, bx = 140;

        if (win)
        {
            S.sandKit.sandPile(c, 356, time, { peaks: [ { x: 140, w: 60, h: 26 } ] });
            bear(c, 'explorer', 'saved', bx, 336, s);
            // Лопата над головой.
            c.save();
            c.translate(bx + 56, 236);
            c.rotate(-0.5 + Math.sin(time * 3) * 0.1);
            c.fillStyle = '#8A5A34';
            rr(c, -3, -10, 6, 70, 3);
            c.fill();
            c.fillStyle = '#B9C4CE';
            c.beginPath();
            c.moveTo(-12, -10);
            c.quadraticCurveTo(-12, -38, 0, -44);
            c.quadraticCurveTo(12, -38, 12, -10);
            c.closePath();
            c.fill();
            c.restore();
            idol(c, 246, 344, time);
            confetti(c, time, [ '#FFD84A', '#1E9C7A', '#FF6A5C' ], 20, 4);
        }
        else
        {
            S.sandKit.serpent(c, 40, 96, 1, time);
            S.sandKit.serpent(c, W - 40, 96, -1, time + 1);
            S.sandKit.stream(c, 54, 122, 220, time, 16, 1);
            S.sandKit.stream(c, W - 54, 122, 220, time + 0.5, 16, 1);
            bear(c, 'explorer', 'panic', bx, 380, s);
            S.sandKit.sandPile(c, 380 - 62 * s, time, { peaks: [ { x: 54, w: 40, h: 40 }, { x: W - 54, w: 40, h: 40 } ] });
            cap(c, bx, 380 - 168 * s, 30, '#FFE3A1', '#D98E3A');
            // Лопата торчит из песка.
            c.save();
            c.translate(bx + 70, 300);
            c.rotate(0.25);
            c.fillStyle = '#8A5A34';
            rr(c, -3, -50, 6, 60, 3);
            c.fill();
            c.fillStyle = '#5E3410';
            rr(c, -10, -54, 20, 6, 3);
            c.fill();
            c.restore();
            say(c, 'тьфу!', bx - 66, 380 - 190 * s);
        }
    }

    // ---------- мороз: горы и костёр ----------

    function snowScene (c, time, win)
    {
        const s = 0.8, bx = 118, F = 360;

        if (win)
        {
            sky(c, [ [ 0, '#14235A' ], [ 0.6, '#3B4E9A' ], [ 1, '#8FA8E0' ] ], 300);
            stars(c, time, 34, 180, 11);
            aurora(c, time);
            mountains(c, 300, [ '#4A5E9A', '#3A4E8A' ]);
        }
        else
        {
            sky(c, [ [ 0, '#9FC4EE' ], [ 0.6, '#D8E8FA' ], [ 1, '#EEF5FF' ] ], 300);
            mountains(c, 300, [ '#7FA2D0', '#6A8EC2' ]);
        }

        c.fillStyle = win ? '#DDE6F7' : '#EEF5FF';
        c.fillRect(-2, 296, W + 4, H);
        // Палатка и ёлка.
        c.fillStyle = '#FF6A5C';
        c.beginPath();
        c.moveTo(214, F - 6);
        c.lineTo(250, F - 70);
        c.lineTo(286, F - 6);
        c.fill();
        c.fillStyle = win ? '#FFD86B' : '#C43A3A';
        c.beginPath();
        c.moveTo(242, F - 6);
        c.lineTo(250, F - 46);
        c.lineTo(258, F - 6);
        c.fill();

        if (win)
        {
            bear(c, 'polar', 'saved', bx, F, s);
            // Кружка какао в лапе.
            c.fillStyle = '#FFFFFF';
            rr(c, bx + 40, F - 92, 16, 18, 4);
            c.fill();
            c.fillStyle = '#FF6A5C';
            c.fillRect(bx + 40, F - 86, 16, 4);

            for (let i = 0; i < 3; i++)
            {
                const u = (time * 0.7 + i / 3) % 1;
                c.strokeStyle = hexA('#FFFFFF', 1 - u);
                c.lineWidth = 2;
                c.beginPath();
                c.moveTo(bx + 46 + i * 3, F - 96 - u * 20);
                c.quadraticCurveTo(bx + 52 + i * 3, F - 104 - u * 20, bx + 46 + i * 3, F - 112 - u * 20);
                c.stroke();
            }

            campfire(c, 196, F - 2, 1, time);
        }
        else
        {
            campfire(c, 180, F + 4, 0, time);
            bear(c, 'polar', 'panic', bx, F + 30, s);
            // Сугроб до подбородка и снежная шапка.
            const L = F + 30 - 70 * s;
            S.surfPath(c, (x) => L + Math.sin(x * 0.04 + 2) * 6, H);
            c.fillStyle = lin(c, L - 10, H, [ [ 0, '#FFFFFF' ], [ 1, '#B8D4F0' ] ]);
            c.fill();
            cap(c, bx, F + 30 - 172 * s, 32, '#FFFFFF', '#B8D4F0');
            // Сосулька на носу.
            c.fillStyle = '#BFE6FF';
            c.beginPath();
            c.moveTo(bx - 5, F + 30 - 82 * s);
            c.lineTo(bx + 5, F + 30 - 82 * s);
            c.lineTo(bx, F + 30 - 62 * s);
            c.fill();
            const R = rng(9);

            for (let i = 0; i < 50; i++)
            {
                const u = (time * (0.4 + R() * 0.6) + R()) % 1;
                const x = lerp(W + 40, -60, u) + R() * 60;
                const y = (R() * H + u * 120) % H;
                c.strokeStyle = 'rgba(255,255,255,.9)';
                c.lineWidth = 1.5 + R() * 2;
                c.lineCap = 'round';
                c.beginPath();
                c.moveTo(x, y);
                c.lineTo(x + 18, y - 6);
                c.stroke();
            }

            c.fillStyle = 'rgba(255,255,255,.28)';
            c.fillRect(0, 0, W, H);
            say(c, 'бррр…', bx + 80, F - 130);
        }
    }

    // ---------- джунгли: ущелье ----------

    function gorgeBg (c, time)
    {
        sky(c, [ [ 0, '#FFE6B0' ], [ 0.45, '#C8F0D0' ], [ 1, '#6FC0A0' ] ]);
        c.fillStyle = '#8FCFB0';
        c.beginPath();
        c.moveTo(0, 150);
        c.lineTo(60, 120);
        c.lineTo(120, 140);
        c.lineTo(200, 110);
        c.lineTo(W, 140);
        c.lineTo(W, H);
        c.lineTo(0, H);
        c.fill();
        c.fillStyle = '#E6FBFF';
        rr(c, 128, 168, 30, H - 168, 6);
        c.fill();
        c.fillStyle = '#2FB0D8';
        c.fillRect(0, H - 40, W, 40);
        S.strokeSurf(c, (x) => H - 40 + Math.sin(x * 0.08 + time * 2) * 2, '#BFF3FF', 3);
    }

    function ledge (c, x0, x1, top)
    {
        c.fillStyle = '#6B4A3A';
        c.fillRect(Math.min(x0, x1), top, Math.abs(x1 - x0), H);
        c.fillStyle = '#5A3C2E';

        for (let i = 0; i < 4; i++)
        {
            c.fillRect(Math.min(x0, x1) + 4, top + 24 + i * 26, Math.abs(x1 - x0) - 10, 4);
        }

        c.fillStyle = '#3BB86A';
        rr(c, Math.min(x0, x1) - 4, top - 6, Math.abs(x1 - x0) + 8, 14, 7);
        c.fill();
    }

    function vinesScene (c, time, win)
    {
        gorgeBg(c, time);
        const { leaf, flower } = S.jungleKit;
        c.strokeStyle = '#6B4A3A';
        c.lineWidth = 14;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-10, 14);
        c.quadraticCurveTo(90, 34, 190, 22);
        c.stroke();

        for (let i = 0; i < 8; i++)
        {
            leaf(c, 10 + i * 24, 24, 24, Math.PI / 2 + (i % 2 ? 0.5 : -0.4), i % 2 ? '#3BB86A' : '#2E9A55');
        }

        if (win)
        {
            ledge(c, -4, 50, 250);
            ledge(c, 190, W + 4, 250);
            // Пустая лиана качается.
            const th = Math.sin(time * 1.6) * 0.4;
            c.strokeStyle = '#2E8A4E';
            c.lineWidth = 5;
            c.beginPath();
            c.moveTo(150, 26);
            c.lineTo(150 + Math.sin(th) * 180, 26 + Math.cos(th) * 180);
            c.stroke();
            const s = 0.66;
            bear(c, 'ranger', 'saved', 236, 248, s);
            // Флажок в лапе.
            c.strokeStyle = '#5E3410';
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(270, 200);
            c.lineTo(276, 140);
            c.stroke();
            c.fillStyle = '#FF6A5C';
            c.beginPath();
            c.moveTo(276, 140);
            c.lineTo(250, 148 + Math.sin(time * 5) * 3);
            c.lineTo(274, 158);
            c.fill();
            flower(c, 206, 244, 5, '#FFB13B');
            flower(c, 20, 244, 5);
            confetti(c, time, [ '#FFB13B', '#FF6AA2', '#3BDDB0' ], 22, 6);
        }
        else
        {
            ledge(c, -4, 46, 250);
            ledge(c, 258, W + 4, 262);
            // Обрывок лианы на ветке.
            c.strokeStyle = '#2E8A4E';
            c.lineWidth = 5;
            c.beginPath();
            c.moveTo(150, 26);
            c.quadraticCurveTo(160, 60, 146, 82 + Math.sin(time * 3) * 3);
            c.stroke();
            const s = 0.7, bx = 150, feet = H + 20;
            bear(c, 'ranger', 'panic', bx, feet, s);
            c.fillStyle = 'rgba(47,176,216,.9)';
            c.fillRect(0, H - 40, W, 40);
            S.strokeSurf(c, (x) => H - 40 + Math.sin(x * 0.1 + time * 3) * 2, '#BFF3FF', 3);

            for (let i = 0; i < 3; i++)
            {
                const u = (time * 0.8 + i / 3) % 1;
                c.strokeStyle = hexA('#FFFFFF', 1 - u);
                c.lineWidth = 2;
                c.beginPath();
                c.ellipse(bx, H - 38, 30 + u * 60, 6 + u * 10, 0, 0, TAU);
                c.stroke();
            }

            // Кувшинка на голове.
            const ly = feet - 176 * s + 2;
            c.fillStyle = '#2E9A55';
            c.beginPath();
            c.ellipse(bx, ly + 3, 34, 10, 0, 0, TAU);
            c.fill();
            c.fillStyle = '#3BB86A';
            c.beginPath();
            c.ellipse(bx, ly, 32, 8, 0, 0.4, TAU - 0.1);
            c.lineTo(bx, ly);
            c.fill();
            flower(c, bx - 10, ly - 6, 5);
            say(c, 'плюх!', bx + 76, H - 140);
        }
    }

    // ---------- космос: ракета ----------

    function airScene (c, time, win)
    {
        S.spaceKit.cabin(c, win ? 0 : 1);
        const wx = 104, wy = 150, wr = 66;
        c.fillStyle = '#5A4AA8';
        c.beginPath();
        c.arc(wx, wy, wr + 12, 0, TAU);
        c.fill();
        c.save();
        c.beginPath();
        c.arc(wx, wy, wr, 0, TAU);
        c.clip();
        S.spaceKit.space(c, wx, wy, wr, time);
        c.restore();

        if (win)
        {
            S.spaceKit.cracks(c, wx - 10, wy + 6, wr * 0.8, 0.6, 3);
            tapeX(c, wx - 10, wy + 6, 74);
            tapeX(c, wx + 14, wy - 18, 50);
            // Пульт: стрелка в зелёном.
            c.fillStyle = '#5A4AA8';
            rr(c, 20, 270, 110, 66, 12);
            c.fill();
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 2.5;
            c.beginPath();
            c.arc(56, 318, 24, Math.PI, 0);
            c.stroke();
            c.strokeStyle = '#3BDDB0';
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(56, 318);
            c.lineTo(56 + 20, 318 - 12);
            c.stroke();
            c.fillStyle = '#3BDDB0';
            c.font = '900 11px "Segoe UI Black",system-ui';
            c.textAlign = 'left';
            c.fillText('ВОЗДУХ OK', 30, 288);
            const fy = 300 + Math.sin(time * 1.3) * 8;
            bear(c, 'cadet', 'saved', 214, fy, 0.72, { rot: Math.sin(time * 0.8) * 0.12 });
            // Рулон скотча парит рядом.
            c.fillStyle = '#FFD86B';
            c.beginPath();
            c.arc(272, 170 + Math.sin(time * 2) * 6, 11, 0, TAU);
            c.fill();
            c.fillStyle = '#EFE9FF';
            c.beginPath();
            c.arc(272, 170 + Math.sin(time * 2) * 6, 5, 0, TAU);
            c.fill();
            confetti(c, time, [ '#FFD86B', '#FF9EC7', '#3BDDB0' ], 20, 9);
        }
        else
        {
            S.spaceKit.cracks(c, wx, wy, wr * 1.1, 1, 3);
            S.spaceKit.airStreams(c, wx, wy, 1, time, 22, '#5A4AA8');

            // Вещи кружат у дыры.
            for (let i = 0; i < 4; i++)
            {
                const a = time * 1.6 + i * 1.6;
                S.spaceKit.drawItem(c, i, wx + Math.cos(a) * 40, wy + Math.sin(a) * 30, time * 3 + i);
            }

            // Мишка «затыкает» дыру попой: повёрнут, прижат к окну, щёки надуты.
            bear(c, 'cadet', 'panic', wx + 40, wy + 120, 0.7, { rot: -0.5 + Math.sin(time * 6) * 0.03 });
            say(c, 'ммм!!', 228, 120);
        }
    }

    const SCN = {
        water: { name: 'Остров', win: (c, t) => waterScene(c, t, true), lose: (c, t) => waterScene(c, t, false), focus: [ 150, 250 ] },
        lava: { name: 'Вулкан', win: (c, t) => lavaScene(c, t, true), lose: (c, t) => lavaScene(c, t, false), focus: [ 160, 250 ] },
        sand: { name: 'Храм', win: (c, t) => sandScene(c, t, true), lose: (c, t) => sandScene(c, t, false), focus: [ 160, 250 ] },
        snow: { name: 'Горы', win: (c, t) => snowScene(c, t, true), lose: (c, t) => snowScene(c, t, false), focus: [ 150, 260 ] },
        vines: { name: 'Джунгли', win: (c, t) => vinesScene(c, t, true), lose: (c, t) => vinesScene(c, t, false), focus: [ 170, 230 ] },
        air: { name: 'Ракета', win: (c, t) => airScene(c, t, true), lose: (c, t) => airScene(c, t, false), focus: [ 160, 200 ] }
    };

    window.SCN = SCN;
})();
