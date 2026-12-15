/* Вода: мишка плывёт и устаёт · надувной утёнок сдувается · кораблик тонет. */
(function ()
{
    const { W, H, F, TAU, lerp, clamp, lin, rad, rr, bear, bearPts, surfPath, strokeSurf, sparkle, sweat, say, frame, clipRoom, minus, pct, hexA } = S;
    const C = { wall: '#FFD3A8', stripe: '#FFE0C0', frame: '#0F6A72', frameDark: '#08393D', water: '#22B8E0', back: '#0D86BF', light: '#7FE3F7' };

    function room (c, t)
    {
        c.fillStyle = C.wall;
        c.fillRect(0, 0, W, H);
        c.fillStyle = C.stripe;

        for (let x = 18; x < W; x += 40)
        {
            c.fillRect(x, 0, 18, H);
        }

        // Кафель у пола — это ванная-бассейн.
        c.fillStyle = '#CFF3E4';
        c.fillRect(0, F - 70, W, 70);
        c.strokeStyle = 'rgba(15,106,114,.18)';
        c.lineWidth = 2;

        for (let x = 0; x < W; x += 30)
        {
            c.beginPath();
            c.moveTo(x, F - 70);
            c.lineTo(x, F);
            c.stroke();
        }

        [ F - 40 ].forEach((y) =>
        {
            c.beginPath();
            c.moveTo(0, y);
            c.lineTo(W, y);
            c.stroke();
        });
        c.fillStyle = lin(c, 0, 50, [ [ 0, 'rgba(120,60,20,.16)' ], [ 1, 'rgba(120,60,20,0)' ] ]);
        c.fillRect(0, 0, W, 50);
    }

    const wave = (L, time, amp = 4, ph = 0) => (x) => L + Math.sin(x * 0.045 + time * 2.1 + ph) * amp + Math.sin(x * 0.11 - time * 3 + ph) * amp * 0.4;

    function waterBack (c, L, time)
    {
        surfPath(c, wave(L - 8, time, 4, 2), H);
        c.fillStyle = C.back;
        c.fill();
    }

    function waterFront (c, L, time, alpha = 0.66)
    {
        const f = wave(L, time);
        surfPath(c, f, H);
        c.fillStyle = lin(c, L, H, [ [ 0, hexA(C.light, alpha) ], [ 0.12, hexA(C.water, alpha) ], [ 1, hexA('#0B6FA6', Math.min(1, alpha + 0.2)) ] ]);
        c.fill();
        // Блики-волны внутри.
        [ 26, 58, 96 ].forEach((d, i) =>
        {
            if (L + d < H - 10)
            {
                strokeSurf(c, (x) => L + d + Math.sin(x * 0.03 + time * 1.6 + i * 2) * 4, 'rgba(255,255,255,.18)', 4);
            }
        });
        strokeSurf(c, (x) => f(x) + 1, 'rgba(255,255,255,.9)', 4);
    }

    function bubbles (c, L, time, seed = 1, n = 10)
    {
        const r = S.rng(seed);

        for (let i = 0; i < n; i++)
        {
            const x = 20 + r() * (W - 40);
            const sp = 20 + r() * 30;
            const span = H - L;
            const y = H - ((time * sp + r() * 400) % span);
            c.strokeStyle = 'rgba(255,255,255,.7)';
            c.lineWidth = 1.6;
            c.beginPath();
            c.arc(x + Math.sin(time * 3 + i) * 3, y, 2 + r() * 3, 0, TAU);
            c.stroke();
        }
    }

    // ---------- А · ваша идея: мишка плывёт и устаёт ----------
    const swim = {
        user: true,
        title: 'Плывёт, но устаёт',
        pitch: 'Вода поднимается — мишка всплывает и держится на поверхности. Чем дальше, тем больше он устаёт и погружается: вода ползёт по нему от груди к подбородку. Под конец глаза слипаются, «Устал…».',
        match: 'мощный гребок: мишка выпрыгивает повыше, брызги во все стороны.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.82, bx = 156, feet0 = F - 4;
            c.save();
            clipRoom(c);
            room(c, t);
            // Вода быстро заливает комнату до середины, дальше — медленнее.
            const L = lerp(F, 150, 1 - Math.pow(1 - t, 1.6));
            const chestRel = 46;
            const floatAt = feet0 - chestRel * s;
            let feet, rel;

            if (L > floatAt)
            {
                feet = feet0;
                rel = (feet0 - L) / s;
            }
            else
            {
                // Плывёт: поверхность на нём опускается от груди к подбородку и выше по мере усталости.
                const u = clamp((t - 0.32) / 0.68);
                rel = lerp(chestRel, 80, Math.pow(u, 1.25));
                feet = L + rel * s;
            }

            const floating = L <= floatAt;
            const bob = floating ? Math.sin(time * 2.6) * 3 - pulse * 16 : 0;
            waterBack(c, L, time);
            const state = t >= 0.6 ? 'panic' : 'calm';
            const tired = t > 0.78 && Math.sin(time * 1.7) > 0.55;
            bear(c, 'diver', state, bx, feet + bob, s, { rot: floating ? Math.sin(time * 1.3) * 0.05 : 0, closed: tired });

            if (floating)
            {
                // Гребки: брызги по бокам, круги на воде.
                const P = bearPts(feet + bob, s);
                [ -1, 1 ].forEach((sd, i) =>
                {
                    const ph = (time * 1.6 + i * 0.5) % 1;
                    const x = bx + sd * 62 * s;
                    c.strokeStyle = 'rgba(255,255,255,.85)';
                    c.lineWidth = 3;
                    c.beginPath();
                    c.arc(x + sd * ph * 10, L - 4, 6 + ph * 14 * (1 + pulse), Math.PI * 1.1, Math.PI * 1.9);
                    c.stroke();
                });
                c.strokeStyle = 'rgba(255,255,255,.5)';
                c.lineWidth = 2;
                const rp = (time * 0.8) % 1;
                c.beginPath();
                c.ellipse(bx, L + 4, 70 + rp * 50, 7 + rp * 5, 0, 0, TAU);
                c.globalAlpha = 1 - rp;
                c.stroke();
                c.globalAlpha = 1;

                if (t > 0.7)
                {
                    sweat(c, bx, P.head, s, time);
                }

                if (t > 0.86)
                {
                    say(c, 'Устал…', bx - 70, P.top + 10);
                }
            }

            waterFront(c, L, time);
            bubbles(c, L, time);

            // Брызги гребка.
            if (pulse > 0)
            {
                for (let i = 0; i < 12; i++)
                {
                    const a = Math.PI + (i / 11) * Math.PI;
                    const d = (1 - pulse) * 70;
                    c.fillStyle = hexA('#FFFFFF', pulse);
                    c.beginPath();
                    c.arc(bx + Math.cos(a) * d * 1.3, L - 6 + Math.sin(a) * d * 0.8 + (1 - pulse) * 30, 3.5, 0, TAU);
                    c.fill();
                }
            }

            minus(c, bx + 70, L - 60, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- Б · надувной утёнок сдувается ----------
    function duckRing (c, x, y, s, puff, half)
    {
        const rx = 86 * s, ry = 20 * s;
        const th = lerp(5, 17, puff) * s;
        c.save();
        c.beginPath();

        if (half === 'back')
        {
            c.rect(x - 200, y - 200, 400, 200);
        }
        else
        {
            c.rect(x - 200, y, 400, 200);
        }

        c.clip();
        c.lineWidth = th * 2;
        c.strokeStyle = '#D4920E';
        c.beginPath();
        c.ellipse(x, y + 4, rx, ry, 0, 0, TAU);
        c.stroke();
        c.strokeStyle = '#FFD23A';
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, TAU);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.65)';
        c.lineWidth = th * 0.45;
        c.beginPath();
        c.ellipse(x, y - th * 0.45, rx, ry, 0, Math.PI * 0.15, Math.PI * 0.85);
        c.stroke();
        c.restore();

        if (half === 'front')
        {
            // Голова утёнка спереди слева, клюв; морщится, когда круг сдулся.
            const hx = x - rx * 0.8, hy = y + ry * 0.3 - th - 10 * s * (0.5 + puff * 0.5);
            const hr = lerp(12, 20, puff) * s;
            c.fillStyle = '#D4920E';
            c.beginPath();
            c.arc(hx, hy + 3, hr, 0, TAU);
            c.fill();
            c.fillStyle = '#FFD23A';
            c.beginPath();
            c.arc(hx, hy, hr, 0, TAU);
            c.fill();
            c.fillStyle = '#FF7A2E';
            c.beginPath();
            c.ellipse(hx - hr * 0.95, hy + 2, hr * 0.55, hr * 0.3, 0.1, 0, TAU);
            c.fill();
            c.fillStyle = '#0B2E33';
            c.beginPath();
            c.arc(hx - hr * 0.35, hy - hr * 0.25, 2.4 * s + 0.6, 0, TAU);
            c.fill();
        }
    }

    const ring = {
        title: 'Надувной утёнок сдувается',
        pitch: 'Комната уже залита, мишка плавает в надувном круге-утёнке. В круге дырочка: «пшшш» — пузырьки, круг худеет, мишка садится всё глубже. Одна понятная мера — толщина круга.',
        match: 'мишка качает насосом: «пых-пых», круг раздувается обратно.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.82, bx = 150;
            c.save();
            clipRoom(c);
            room(c, t);
            const L = 232 + Math.sin(time * 1.2) * 2;
            const puff = clamp(1 - t * 0.92 + pulse * 0.25);
            const rel = lerp(20, 78, t) - pulse * 6;
            const feet = L + rel * s + Math.sin(time * 2.2) * 2;
            waterBack(c, L, time);
            const ringY = L - 4 + Math.sin(time * 2.2) * 2;
            duckRing(c, bx, ringY, s, puff, 'back');
            bear(c, 'pirate', t >= 0.6 ? 'panic' : 'calm', bx, feet, s);
            waterFront(c, L, time);
            duckRing(c, bx, ringY, s, puff, 'front');

            // Дырочка и «пшшш».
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
                c.fillStyle = hexA('#0B2E33', 0.55 + 0.3 * Math.sin(time * 8));
                c.textAlign = 'left';
                c.fillText('пшшш', hx + 16, hy - 40);
            }

            // Насос при сборе фишек.
            if (pulse > 0)
            {
                const px = bx + 104, py = L - 10;
                const down = Math.sin(pulse * Math.PI * 3) > 0 ? 12 : 0;
                c.fillStyle = '#FF4D5E';
                rr(c, px - 9, py - 50, 18, 50, 6);
                c.fill();
                c.fillStyle = '#0B2E33';
                c.fillRect(px - 2, py - 72 + down, 4, 24);
                rr(c, px - 14, py - 76 + down, 28, 7, 3);
                c.fill();
                c.font = '900 14px "Segoe UI Black",system-ui';
                c.fillStyle = '#0B2E33';
                c.textAlign = 'center';
                c.fillText('пых!', px, py - 86);
            }

            bubbles(c, L, time, 3, 7);
            minus(c, bx - 80, L - 70, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- В · кораблик набирает воду ----------
    const boat = {
        title: 'Кораблик набирает воду',
        pitch: 'Мишка-пират в игрушечном кораблике посреди наводнения. Кораблик протекает: внутри поднимается вода, сам он садится всё ниже — сначала по борт, потом по палубу, потом мишке по грудь.',
        match: 'мишка вычерпывает воду ведёрком — дугой за борт, кораблик всплывает.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.78, bx = 150;
            c.save();
            clipRoom(c);
            room(c, t);
            const L = 250;
            const rock = Math.sin(time * 1.5) * 0.05;
            // Палуба (ступни мишки) относительно воды: от «над водой» до «вода у подбородка».
            const rel = lerp(-24, 74, Math.pow(t, 1.1)) - pulse * 8;
            const deck = L + rel * s;
            waterBack(c, L, time);
            c.save();
            c.translate(bx, deck);
            c.rotate(rock);
            // Мачта и флажок с лапкой.
            c.fillStyle = '#8A5A34';
            c.fillRect(56, -150, 6, 150);
            c.fillStyle = '#FF4D5E';
            c.beginPath();
            c.moveTo(62, -148);
            c.quadraticCurveTo(92, -140 + Math.sin(time * 5) * 4, 100, -132);
            c.lineTo(62, -118);
            c.fill();
            // Задний борт.
            c.fillStyle = '#9E5A2A';
            rr(c, -96, -30, 192, 22, 10);
            c.fill();
            c.restore();
            bear(c, 'pirate', t >= 0.6 ? 'panic' : 'calm', bx - 8, deck, s, { rot: rock });
            c.save();
            c.translate(bx, deck);
            c.rotate(rock);
            // Вода внутри кораблика.
            const inside = lerp(0, 26, t);
            c.fillStyle = hexA(C.water, 0.75);
            rr(c, -90, -inside, 180, inside + 4, 6);
            c.fill();
            // Корпус.
            c.beginPath();
            c.moveTo(-112, -26);
            c.lineTo(112, -26);
            c.quadraticCurveTo(100, 34, 60, 40);
            c.lineTo(-60, 40);
            c.quadraticCurveTo(-100, 34, -112, -26);
            c.closePath();
            c.fillStyle = '#C07A3C';
            c.fill();
            c.fillStyle = '#E09A56';
            c.fillRect(-108, -26, 216, 9);
            c.fillStyle = '#FFF3DA';
            [ -60, 0, 60 ].forEach((x) =>
            {
                c.beginPath();
                c.arc(x, 8, 8, 0, TAU);
                c.fill();
            });
            c.strokeStyle = '#7A4A22';
            c.lineWidth = 3;
            [ -60, 0, 60 ].forEach((x) =>
            {
                c.beginPath();
                c.arc(x, 8, 8, 0, TAU);
                c.stroke();
            });
            // Течь: фонтанчик сбоку.
            const u = (time * 2) % 1;
            c.fillStyle = hexA('#FFFFFF', 0.8);
            c.beginPath();
            c.arc(-84 + u * 10, -30 - Math.sin(u * Math.PI) * 16, 3, 0, TAU);
            c.fill();
            c.restore();
            waterFront(c, L, time, 0.5);

            // Ведёрко воды за борт.
            if (pulse > 0)
            {
                for (let i = 0; i < 10; i++)
                {
                    const u2 = 1 - pulse;
                    const x = bx + 40 + u2 * 120 + i * 3;
                    const y = deck - 70 - Math.sin(u2 * Math.PI) * 60 + i * 2 + u2 * u2 * 60;
                    c.fillStyle = hexA(C.water, pulse);
                    c.beginPath();
                    c.arc(x, y, 4, 0, TAU);
                    c.fill();
                }
            }

            minus(c, bx - 90, deck - 120, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    S.waterKit = { duckRing, wave, waterBack, waterFront, bubbles };
    window.WORLDS = window.WORLDS || {};
    WORLDS.water = {
        name: 'Вода',
        color: '#22B8E0',
        ask: 'Ваша просьба: «мишка должен уметь плавать… к финалу устанет — придётся визуально поднять уровень воды».',
        concepts: [ swim, ring, boat ]
    };
})();
