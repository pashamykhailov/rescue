/* Вода, второй круг: надувной утёнок в открытом море (не в комнате). Три варианта фона и истории. */
(function ()
{
    const { W, H, TAU, lerp, clamp, lin, rad, rr, bear, sweat, say, frame, clipRoom, minus, pct, hexA, rng, sparkle } = S;
    const { duckRing, waterBack, waterFront, bubbles } = S.waterKit;
    const HZ = 150;

    /** Кораблик-парусник (свой, без чужих символов): корпус, два паруса, флажок с лапкой. */
    function ship (c, x, y, sc, opts = {})
    {
        c.save();
        c.translate(x, y);
        c.scale(sc * (opts.flip ? -1 : 1), sc);
        c.rotate(opts.tilt || 0);
        // Корпус.
        c.fillStyle = opts.hull || '#8A4A22';
        c.beginPath();
        c.moveTo(-48, -14);
        c.lineTo(52, -14);
        c.quadraticCurveTo(46, 8, 30, 10);
        c.lineTo(-34, 10);
        c.quadraticCurveTo(-46, 4, -48, -14);
        c.fill();
        c.fillStyle = '#FFD86B';
        c.fillRect(-44, -10, 92, 3);
        // Иллюминаторы.
        c.fillStyle = opts.lights ? '#FFE27A' : '#5E3410';
        [ -24, -4, 16 ].forEach((px) =>
        {
            c.beginPath();
            c.arc(px, -2, 2.6, 0, TAU);
            c.fill();
        });
        // Мачты и паруса.
        c.strokeStyle = '#5E3410';
        c.lineWidth = 3;
        [ [ -12, 62 ], [ 22, 50 ] ].forEach(([ mx, mh ]) =>
        {
            c.beginPath();
            c.moveTo(mx, -14);
            c.lineTo(mx, -14 - mh);
            c.stroke();
            c.fillStyle = opts.sail || '#FFF6E6';
            c.beginPath();
            c.moveTo(mx + 2, -18 - mh * 0.9);
            c.quadraticCurveTo(mx + 24, -14 - mh * 0.55, mx + 2, -20);
            c.closePath();
            c.fill();
        });
        // Флажок с лапкой.
        c.fillStyle = '#3BDDB0';
        c.beginPath();
        c.moveTo(-12, -76);
        c.lineTo(6, -71);
        c.lineTo(-12, -66);
        c.fill();
        c.fillStyle = '#0B2E33';
        c.beginPath();
        c.arc(-6, -71, 1.8, 0, TAU);
        c.fill();
        c.restore();
    }

    function palm (c, x, y, h, time, lean = 0.2)
    {
        c.strokeStyle = '#A0662E';
        c.lineWidth = 6;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + h * lean, y - h * 0.6, x + h * lean * 1.4, y - h);
        c.stroke();
        const tx = x + h * lean * 1.4, ty = y - h;
        c.fillStyle = '#2E9A55';

        for (let i = 0; i < 6; i++)
        {
            const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(time * 1.5 + i) * 0.05;
            c.save();
            c.translate(tx, ty);
            c.rotate(a);
            c.beginPath();
            c.moveTo(0, 0);
            c.quadraticCurveTo(h * 0.25, -8, h * 0.5, 6);
            c.quadraticCurveTo(h * 0.25, 2, 0, 0);
            c.fill();
            c.restore();
        }

        c.fillStyle = '#6B3E1E';
        c.beginPath();
        c.arc(tx - 3, ty + 4, 3.5, 0, TAU);
        c.arc(tx + 4, ty + 5, 3.5, 0, TAU);
        c.fill();
    }

    function island (c, x, y, w, time, opts = {})
    {
        c.fillStyle = opts.sand || '#FFD98A';
        c.beginPath();
        c.ellipse(x, y, w, w * 0.22, 0, Math.PI, 0);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.7)';
        c.fillRect(x - w, y - 1, w * 2, 3);
        palm(c, x - w * 0.25, y - w * 0.12, w * 0.8, time, 0.25);
        palm(c, x + w * 0.3, y - w * 0.1, w * 0.62, time + 1, -0.15);
    }

    /** Дальнее море: плоская гладь до горизонта с бликами. */
    function farSea (c, time, top, bot, dark)
    {
        c.fillStyle = lin(c, HZ, H, dark ? [ [ 0, '#1E4E7A' ], [ 1, '#0B2A4A' ] ] : [ [ 0, '#5FD0EE' ], [ 1, '#1E9CD0' ] ]);
        c.fillRect(0, HZ, W, H - HZ);

        for (let i = 0; i < 14; i++)
        {
            const y = HZ + 6 + (i * 13) % 60;
            const x = (i * 71 + time * (6 + i % 3 * 4)) % (W + 40) - 20;
            c.strokeStyle = dark ? 'rgba(160,200,255,.25)' : 'rgba(255,255,255,.55)';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x + 10 + (i % 3) * 4, y);
            c.stroke();
        }
    }

    function cloud (c, x, y, sc, col = '#FFFFFF')
    {
        c.fillStyle = col;
        c.beginPath();
        c.arc(x, y, 14 * sc, 0, TAU);
        c.arc(x + 16 * sc, y - 6 * sc, 17 * sc, 0, TAU);
        c.arc(x + 34 * sc, y, 13 * sc, 0, TAU);
        c.fill();
        c.fillRect(x, y, 34 * sc, 13 * sc);
    }

    function gull (c, x, y, time)
    {
        const f = Math.sin(time * 8) * 4;
        c.strokeStyle = '#0B2E33';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x - 9, y - f * 0.5);
        c.quadraticCurveTo(x - 4, y - 5, x, y);
        c.quadraticCurveTo(x + 4, y - 5, x + 9, y - f * 0.5);
        c.stroke();
    }

    /** Общая часть: волны у мишки, круг-утёнок, «пшшш», насос на сбор фишек. */
    function ringScene (c, k, outfit, opts = {})
    {
        const { t, time, pulse } = k;
        const s = opts.s ?? 0.64, bx = opts.bx ?? 150;
        // Большая качка: волна поднимает и опускает мишку.
        const swell = Math.sin(time * 1.1) * (opts.swell ?? 5);
        const L = 272 + swell;
        const puff = clamp(1 - t * 0.92 + pulse * 0.25);
        const rel = lerp(20, 78, t) - pulse * 6;
        const feet = L + rel * s + Math.sin(time * 2.2) * 2;
        waterBack(c, L, time);
        const ringY = L - 4 + Math.sin(time * 2.2) * 2;
        const tilt = Math.sin(time * 1.1 + 0.6) * 0.06;
        c.save();
        c.translate(bx, ringY);
        c.rotate(tilt);
        c.translate(-bx, -ringY);
        duckRing(c, bx, ringY, s, puff, 'back');
        bear(c, outfit, t >= 0.6 ? 'panic' : 'calm', bx, feet, s);
        c.restore();
        waterFront(c, L, time, opts.alpha ?? 0.72);
        c.save();
        c.translate(bx, ringY);
        c.rotate(tilt);
        c.translate(-bx, -ringY);
        duckRing(c, bx, ringY, s, puff, 'front');
        c.restore();

        const hx = bx + 70 * s, hy = ringY + 6;

        for (let i = 0; i < 6; i++)
        {
            const u = (time * 1.4 + i / 6) % 1;
            c.strokeStyle = hexA('#FFFFFF', (1 - u) * 0.9);
            c.lineWidth = 1.6;
            c.beginPath();
            c.arc(hx + u * 26 + Math.sin(u * 9 + i) * 4, hy - u * 40, 2 + u * 3, 0, TAU);
            c.stroke();
        }

        if (t > 0.15)
        {
            c.font = '900 13px "Segoe UI Black",system-ui';
            c.fillStyle = hexA(opts.ink || '#0B2E33', 0.55 + 0.3 * Math.sin(time * 8));
            c.textAlign = 'left';
            c.fillText('пшшш', hx + 16, hy - 40);
        }

        if (t > 0.6)
        {
            sweat(c, bx, feet - 118 * s, s, time);
        }

        // Насос в лапах: на сбор фишек — два качка.
        if (pulse > 0)
        {
            const px = bx - 68, py = L - 4;
            const down = Math.sin(pulse * Math.PI * 4) > 0 ? 12 : 0;
            c.strokeStyle = '#0B2E33';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(px + 8, py - 20);
            c.quadraticCurveTo(px + 30, py + 10, bx - 52 * s, ringY + 4);
            c.stroke();
            c.fillStyle = '#FF4D5E';
            rr(c, px - 9, py - 50, 18, 50, 6);
            c.fill();
            c.fillStyle = '#0B2E33';
            c.fillRect(px - 2, py - 72 + down, 4, 24);
            rr(c, px - 14, py - 76 + down, 28, 7, 3);
            c.fill();
            say(c, 'пых-пых!', px + 24, py - 90);
        }

        bubbles(c, L, time, 3, 7);
        minus(c, bx, L - 150, pulse);
        return { L, bx, ringY };
    }

    // ---------- А · выпал за борт: корабль уплывает, впереди остров ----------
    const overboard = {
        user: true,
        title: 'Смыло за борт',
        pitch: 'Солнечное открытое море. Мишку смыло с палубы: на горизонте его кораблик с флажком-лапкой, справа маленький остров с пальмами, над водой кружат чайки. Он качается на волнах в надувном утёнке, а утёнок потихоньку сдувается. Сразу понятно, где он и куда ему надо: до острова или обратно на корабль.',
        match: 'мишка качает насосом «пых-пых», утёнок раздувается.',
        draw (c, k)
        {
            const { t, time } = k;
            c.save();
            clipRoom(c);
            c.fillStyle = lin(c, 0, HZ, [ [ 0, '#7FD3FF' ], [ 1, '#D8F4FF' ] ]);
            c.fillRect(0, 0, W, HZ);
            c.fillStyle = rad(c, 236, 62, 10, 70, [ [ 0, 'rgba(255,246,200,1)' ], [ 0.35, 'rgba(255,230,140,.9)' ], [ 1, 'rgba(255,230,140,0)' ] ]);
            c.fillRect(160, 0, 160, 140);
            cloud(c, (time * 5) % (W + 100) - 80, 52, 1);
            cloud(c, (time * 3 + 170) % (W + 100) - 80, 96, 0.7);
            farSea(c, time, HZ, H, false);
            island(c, 246, HZ + 4, 46, time);
            ship(c, 56 + Math.sin(time * 0.3) * 4, HZ + 2 + Math.sin(time * 1.2) * 1.5, 0.62, { tilt: Math.sin(time * 1.2) * 0.04 });
            gull(c, 120 + Math.sin(time * 0.5) * 30, 70, time);
            gull(c, 180 + Math.sin(time * 0.4 + 2) * 24, 100, time + 0.3);
            ringScene(c, k, 'pirate');

            if (t < 0.12)
            {
                say(c, 'Эй, подождите!', 96, 104);
            }

            c.restore();
            frame(c, '#0F6A72', '#08393D');
            pct(c, t);
        }
    };

    // ---------- Б · бухта у острова: акулий плавник кружит ----------
    const lagoon = {
        title: 'У острова и акула',
        pitch: 'Мишка плавает в бирюзовой бухте прямо у острова с пальмой и сундуком, на якоре стоит кораблик. Утёнок сдувается, а вокруг кружит акулий плавник, с паники всё ближе. Акула мультяшная, с улыбкой, без зубов: просто «ой-ой». Доплыть мешает дырявый круг.',
        match: 'насос «пых-пых», а плавник испуганно отплывает.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            c.save();
            clipRoom(c);
            c.fillStyle = lin(c, 0, HZ, [ [ 0, '#9FE6FF' ], [ 1, '#E6FBFF' ] ]);
            c.fillRect(0, 0, W, HZ);
            cloud(c, (time * 4) % (W + 100) - 80, 44, 0.9);
            farSea(c, time, HZ, H, false);
            ship(c, 70, HZ + 2 + Math.sin(time * 1.2) * 1.2, 0.45, { tilt: Math.sin(time) * 0.03 });
            // Остров крупно справа.
            c.fillStyle = '#7FE0E8';
            c.beginPath();
            c.ellipse(244, HZ + 60, 110, 26, 0, 0, TAU);
            c.fill();
            c.fillStyle = '#FFD98A';
            c.beginPath();
            c.ellipse(250, HZ + 52, 86, 34, 0, Math.PI, 0);
            c.fill();
            palm(c, 236, HZ + 34, 100, time, 0.22);
            // Сундук.
            c.fillStyle = '#8A4A22';
            rr(c, 268, HZ + 22, 28, 18, 4);
            c.fill();
            c.fillStyle = '#FFD86B';
            c.fillRect(268, HZ + 28, 28, 3);
            sparkle(c, 290, HZ + 18, 5, '#FFF3B0', 0.6 + 0.4 * Math.sin(time * 3));
            const { L, bx } = ringScene(c, k, 'pirate', { bx: 120 });
            // Акулий плавник: кружит по эллипсу, радиус сжимается с угрозой.
            const r = lerp(140, 62, clamp((t - 0.2) / 0.8)) + pulse * 60;
            const a = time * 0.9;
            const fx = bx + Math.cos(a) * r, fy = L + 30 + Math.sin(a) * 18;
            const dir = -Math.sin(a) > 0 ? 1 : -1;
            c.fillStyle = '#7A8CA8';
            c.beginPath();
            c.moveTo(fx - 14 * dir, fy);
            c.quadraticCurveTo(fx - 4 * dir, fy - 30, fx + 12 * dir, fy - 30);
            c.quadraticCurveTo(fx + 2 * dir, fy - 14, fx + 12 * dir, fy);
            c.closePath();
            c.fill();
            c.strokeStyle = 'rgba(255,255,255,.8)';
            c.lineWidth = 2;
            c.beginPath();
            c.ellipse(fx, fy + 1, 20, 4, 0, 0, TAU);
            c.stroke();

            if (t > 0.6 && Math.sin(time * 2) > 0)
            {
                say(c, 'ой-ой…', bx - 30, 176);
            }

            c.restore();
            frame(c, '#0F6A72', '#08393D');
            pct(c, t);
        }
    };

    // ---------- В · шторм ночью ----------
    const storm = {
        title: 'Шторм у корабля',
        pitch: 'Вечер, гроза. Мишку смыло за борт: рядом раскачивается кораблик с тёплыми огоньками в окнах. Высокие волны, дождь, молнии. Чем выше угроза, тем сильнее качка и ливень, утёнок сдувается. Самый драматичный вариант, но всё в нашем мягком мультяшном цвете.',
        match: 'насос «пых-пых», а с корабля мигает фонарь: «держись!».',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            c.save();
            clipRoom(c);
            c.fillStyle = lin(c, 0, HZ, [ [ 0, '#2A2A5A' ], [ 1, '#5A5A8A' ] ]);
            c.fillRect(0, 0, W, HZ);
            cloud(c, 20, 40, 1.4, '#3E3E6E');
            cloud(c, 150, 60, 1.6, '#4A4A7A');
            // Молния.
            const flash = (time % 4.2) < 0.12 && t > 0.2;

            if (flash)
            {
                c.strokeStyle = '#FFF3B0';
                c.lineWidth = 3;
                c.beginPath();
                c.moveTo(210, 30);
                c.lineTo(196, 70);
                c.lineTo(212, 72);
                c.lineTo(194, 120);
                c.stroke();
            }

            farSea(c, time, HZ, H, true);
            const roll = Math.sin(time * 1.3) * (0.06 + t * 0.12);
            ship(c, 236, HZ + 8 + Math.sin(time * 1.3) * 4, 0.8, { tilt: roll, lights: true, flip: true, sail: '#E8DCC8' });

            // Фонарь с корабля мигает на сбор фишек.
            if (pulse > 0)
            {
                c.fillStyle = rad(c, 214, HZ - 22, 2, 60, [ [ 0, hexA('#FFE27A', pulse) ], [ 1, 'rgba(255,226,122,0)' ] ]);
                c.fillRect(154, HZ - 82, 120, 120);
                say(c, 'держись!', 236, HZ - 74);
            }

            ringScene(c, k, 'pirate', { bx: 118, swell: 8 + t * 10, alpha: 0.8, ink: '#FFFFFF' });
            // Ливень.
            c.strokeStyle = 'rgba(200,220,255,.55)';
            c.lineWidth = 1.5;
            const n = 26 + Math.round(t * 40);
            const R = rng(5);

            for (let i = 0; i < n; i++)
            {
                const x = (R() * W + time * 60) % W;
                const y = (R() * H + time * (380 + R() * 120)) % H;
                c.beginPath();
                c.moveTo(x, y);
                c.lineTo(x - 4, y + 12);
                c.stroke();
            }

            c.fillStyle = 'rgba(30,30,70,.18)';
            c.fillRect(0, 0, W, H);

            if (flash)
            {
                c.fillStyle = 'rgba(255,255,255,.35)';
                c.fillRect(0, 0, W, H);
            }

            c.restore();
            frame(c, '#0F6A72', '#08393D');
            pct(c, t, '#FFFFFF', 'rgba(11,46,51,.7)');
        }
    };

    WORLDS.sea = {
        name: 'Вода: утёнок в открытом море',
        color: '#22B8E0',
        ask: 'Ваша правка: «на фоне корабль, возле острова, а то ощущение, что мишка в комнате тонет — не вяжется». Утёнок, насос и звук «пшшш» остаются, меняется место действия.',
        concepts: [ overboard, lagoon, storm ]
    };
    S.seaKit = { ship, island, palm, cloud, gull, farSea, ringScene };
})();
