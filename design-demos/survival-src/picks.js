/* Выбранные сцены (второй круг): лава у склона с ведром, ракета с пробоиной, ущелье с лианой, метель в горах. */
(function ()
{
    const { W, H, F, TAU, lerp, clamp, lin, rad, rr, bear, bearPts, surfPath, strokeSurf, sweat, say, frame, clipRoom, minus, pct, hexA, rng, sparkle, star } = S;
    const PICKS = window.PICKS = {};

    // =====================================================================
    // ЛАВА · лава ползёт от вулкана, мишка заливает её водой из ведра
    // =====================================================================
    PICKS.lava = (function ()
    {
        const { lava, steam } = S.lavaKit;

        function bucket (c, x, y, ang, full)
        {
            c.save();
            c.translate(x, y);
            c.rotate(ang);
            c.fillStyle = '#2F8FD8';
            c.beginPath();
            c.moveTo(-15, -14);
            c.lineTo(15, -14);
            c.lineTo(11, 14);
            c.lineTo(-11, 14);
            c.closePath();
            c.fill();
            c.fillStyle = '#7FC8FF';
            c.fillRect(-15, -14, 30, 5);
            c.fillStyle = 'rgba(255,255,255,.45)';
            c.fillRect(-11, -6, 4, 16);

            if (full)
            {
                c.fillStyle = '#7FE3F7';
                c.beginPath();
                c.ellipse(0, -14, 13, 3, 0, 0, TAU);
                c.fill();
            }

            c.strokeStyle = '#1B5E8F';
            c.lineWidth = 2;
            c.beginPath();
            c.arc(0, -14, 15, Math.PI, 0);
            c.stroke();
            c.restore();
        }

        return {
            world: 'Лава',
            color: '#FF6A2A',
            title: 'Лава ползёт к камню',
            pitch: 'Мишка стоит на валуне у подножия вулкана, к нему ползёт язык лавы. С паники (60%) лава окружает камень и поднимается. Рядом бочка с водой, в лапах ведро: так сразу понятно, чем он защищается.',
            match: 'мишка размахивается и выплёскивает ведро на край лавы. Толстая струя воды, большое облако пара «ПШШ!», край застывает серыми камнями, и лава отползает.',
            sound: 'steam',
            soundText: 'всплеск и долгое шипение пара',
            draw (c, k)
            {
                const { t, time, pulse } = k;
                const s = 0.66, bx = 218;
                c.save();
                clipRoom(c);
                c.fillStyle = lin(c, 0, H, [ [ 0, '#3A1550' ], [ 0.55, '#C2486A' ], [ 1, '#FF9A5C' ] ]);
                c.fillRect(0, 0, W, H);
                // Вулкан с извержением и дымом.
                c.fillStyle = '#2E0D1F';
                c.beginPath();
                c.moveTo(-20, 300);
                c.lineTo(66, 120);
                c.lineTo(108, 120);
                c.lineTo(200, 300);
                c.fill();
                c.fillStyle = rad(c, 87, 118, 4, 60, [ [ 0, 'rgba(255,226,122,.95)' ], [ 1, 'rgba(255,120,40,0)' ] ]);
                c.fillRect(27, 58, 120, 120);

                for (let i = 0; i < 10; i++)
                {
                    const u = (time * 0.7 + i / 10) % 1;
                    c.fillStyle = hexA('#FFB13B', 1 - u);
                    c.beginPath();
                    c.arc(87 + Math.sin(i * 2.3) * u * 44, 118 - Math.sin(u * Math.PI) * 74, 3, 0, TAU);
                    c.fill();
                }

                for (let i = 0; i < 4; i++)
                {
                    const u = (time * 0.15 + i / 4) % 1;
                    c.fillStyle = hexA('#7A4A6A', 0.6 * (1 - u));
                    c.beginPath();
                    c.arc(87 + u * 40, 100 - u * 110, 16 + u * 30, 0, TAU);
                    c.fill();
                }

                c.strokeStyle = '#FF7A22';
                c.lineWidth = 7;
                c.lineCap = 'round';
                c.beginPath();
                c.moveTo(92, 124);
                c.quadraticCurveTo(110, 220, 44, 302);
                c.stroke();
                c.fillStyle = '#4A1B38';
                c.fillRect(0, 300, W, H);
                c.fillStyle = '#5A2140';
                c.fillRect(0, 296, W, 8);

                // Валун, бочка с водой.
                const rockL = bx - 62, rockTop = F - 70;
                c.fillStyle = '#2E0D1F';
                c.beginPath();
                c.moveTo(rockL, F + 6);
                c.quadraticCurveTo(rockL - 6, rockTop + 10, bx - 30, rockTop);
                c.lineTo(bx + 50, rockTop + 2);
                c.quadraticCurveTo(bx + 86, rockTop + 20, bx + 88, F + 6);
                c.fill();
                c.fillStyle = '#55203F';
                rr(c, bx - 40, rockTop - 6, 100, 12, 6);
                c.fill();
                const bxr = bx + 46;
                c.fillStyle = '#8A5A34';
                rr(c, bxr - 14, rockTop - 40, 28, 36, 6);
                c.fill();
                c.fillStyle = '#5E3410';
                c.fillRect(bxr - 14, rockTop - 32, 28, 3);
                c.fillRect(bxr - 14, rockTop - 16, 28, 3);
                c.fillStyle = '#7FE3F7';
                c.beginPath();
                c.ellipse(bxr, rockTop - 40, 12, 3.5, 0, 0, TAU);
                c.fill();

                const P = bearPts(rockTop - 2, s);
                // Фаза броска: 1→0.75 — замах назад, 0.75→0.45 — выплеск, дальше — ведро опускается.
                const p = 1 - pulse;
                const throwing = pulse > 0;
                let lean = 0, bAng = 0.2, bX = bx - 44 * s, bY = P.chest + 6;

                if (throwing)
                {
                    if (p < 0.25)
                    {
                        lean = 0.12 * (p / 0.25);
                        bAng = lerp(0.2, 0.9, p / 0.25);
                        bX += 18 * (p / 0.25);
                    }
                    else if (p < 0.55)
                    {
                        const u = (p - 0.25) / 0.3;
                        lean = lerp(0.12, -0.22, u);
                        bAng = lerp(0.9, -2.2, u);
                        bX -= 26 * u;
                        bY -= 16 * Math.sin(u * Math.PI);
                    }
                    else
                    {
                        lean = lerp(-0.22, 0, (p - 0.55) / 0.45);
                        bAng = lerp(-2.2, 0.2, (p - 0.55) / 0.45);
                        bX -= 26 * (1 - (p - 0.55) / 0.45);
                    }
                }

                bear(c, 'ninja', t >= 0.6 ? 'panic' : 'calm', bx + 4, rockTop - 2, s, { rot: lean });
                bucket(c, bX, bY, bAng, !throwing || p < 0.3);

                // Язык лавы.
                const push = pulse * 34;
                const beforePanic = t <= 0.6;
                const front = beforePanic ? lerp(-30, rockL + 6, Math.pow(t / 0.6, 0.9)) - push : W + 10;
                const lv = beforePanic ? F - lerp(10, 26, t / 0.6) : lerp(F - 26, P.chin + 4, (t - 0.6) / 0.4) + pulse * 10;
                c.save();
                c.beginPath();
                c.rect(-4, 0, Math.max(0, front) + 4, H);
                c.clip();
                lava(c, lv, time, { seed: 8, bubbles: 5 });
                c.restore();

                if (beforePanic && front > 0)
                {
                    for (let i = 0; i < 4; i++)
                    {
                        c.fillStyle = i === 0 ? '#FFB13B' : '#FF7A22';
                        c.beginPath();
                        c.arc(front, lv + 4 + i * 6, 8 + Math.sin(time * 2 + i) * 3, 0, TAU);
                        c.fill();
                    }

                    c.strokeStyle = '#FFF1B0';
                    c.lineWidth = 2.5;
                    c.beginPath();
                    c.arc(front, lv + 4, 10, -1.2, 1.2);
                    c.stroke();
                }

                // Куда падает вода: край лавы (до паники) или лава у подножия камня.
                const tx = beforePanic ? Math.max(30, front + push) : rockL - 24;
                const ty = lv;

                if (throwing && p > 0.3)
                {
                    // Застывшая корка — серые камни на месте удара.
                    const crust = clamp((p - 0.4) / 0.2) * (1 - clamp((p - 0.85) / 0.15) * 0.4);
                    c.fillStyle = hexA('#5A4A55', crust);

                    for (let i = 0; i < 6; i++)
                    {
                        c.beginPath();
                        c.ellipse(tx - 26 + i * 11, ty + 2 + (i % 2) * 4, 9, 6, 0.3 * i, 0, TAU);
                        c.fill();
                    }
                }

                // Струя воды: толстая дуга из ведра в лаву.
                if (throwing && p > 0.3 && p < 0.7)
                {
                    const u = clamp((p - 0.3) / 0.25);
                    const fade = 1 - clamp((p - 0.55) / 0.15);
                    const sx = bX - 6, sy = bY - 12;
                    const cx2 = (sx + tx) / 2, cy2 = Math.min(sy, ty) - 70;
                    const pt = (v) => [ (1 - v) * (1 - v) * sx + 2 * (1 - v) * v * cx2 + v * v * tx, (1 - v) * (1 - v) * sy + 2 * (1 - v) * v * cy2 + v * v * ty ];
                    c.lineCap = 'round';
                    [ [ 14, '#2F8FD8' ], [ 9, '#7FE3F7' ], [ 3, '#FFFFFF' ] ].forEach(([ w, col ]) =>
                    {
                        c.strokeStyle = hexA(col, fade);
                        c.lineWidth = w;
                        c.beginPath();

                        for (let i = 0; i <= 20; i++)
                        {
                            const [ x, y ] = pt(i / 20 * u);
                            i ? c.lineTo(x, y) : c.moveTo(x, y);
                        }

                        c.stroke();
                    });

                    for (let i = 0; i < 8; i++)
                    {
                        const [ x, y ] = pt(Math.max(0, u - i * 0.06));
                        c.fillStyle = hexA('#BFF3FF', fade);
                        c.beginPath();
                        c.arc(x + Math.sin(i * 5) * 7, y + Math.cos(i * 3) * 6, 2.5, 0, TAU);
                        c.fill();
                    }
                }

                // Пар — большое облако там, где вода встретила лаву.
                if (throwing && p > 0.48)
                {
                    const sp = 1 - clamp((p - 0.48) / 0.52);
                    steam(c, tx, ty, sp, 110);
                    c.fillStyle = hexA('#FFFFFF', sp * 0.85);

                    for (let i = 0; i < 5; i++)
                    {
                        const u = 1 - sp;
                        c.beginPath();
                        c.arc(tx - 30 + i * 15, ty - 18 - u * 70 - (i % 2) * 14, 14 + u * 22, 0, TAU);
                        c.fill();
                    }

                    if (sp > 0.35)
                    {
                        say(c, 'ПШШ!', tx + 10, ty - 96);
                    }
                }

                if (t > 0.6)
                {
                    sweat(c, bx + 4, P.head, s, time);
                }

                minus(c, 70, 240, pulse);
                c.restore();
                frame(c, '#7A2E55', '#2E0D1F');
                pct(c, t);
            }
        };
    })();

    // =====================================================================
    // КОСМОС · ракета в разрезе: несколько иллюминаторов, один треснул
    // =====================================================================
    PICKS.space = (function ()
    {
        const { space, cracks, drawItem, airStreams, tape } = S.spaceKit;
        const hull = (c, inset) =>
        {
            const l = 26 + inset, r = W - 26 - inset, shoulder = 168 + inset * 0.4;
            c.beginPath();
            c.moveTo(l, H + 10);
            c.lineTo(l, shoulder);
            c.bezierCurveTo(l, 80 + inset, W / 2 - 40, 14 + inset, W / 2, 6 + inset * 1.2);
            c.bezierCurveTo(W / 2 + 40, 14 + inset, r, 80 + inset, r, shoulder);
            c.lineTo(r, H + 10);
            c.closePath();
        };

        function window_ (c, x, y, r, time, flight)
        {
            c.fillStyle = '#5A4AA8';
            c.beginPath();
            c.arc(x, y, r + 9, 0, TAU);
            c.fill();
            c.fillStyle = '#C6B8F5';

            for (let i = 0; i < 8; i++)
            {
                const a = i / 8 * TAU;
                c.beginPath();
                c.arc(x + Math.cos(a) * (r + 4.5), y + Math.sin(a) * (r + 4.5), 2, 0, TAU);
                c.fill();
            }

            c.save();
            c.beginPath();
            c.arc(x, y, r, 0, TAU);
            c.clip();
            c.fillStyle = '#0D0B33';
            c.fillRect(x - r, y - r, r * 2, r * 2);
            const R = rng(Math.round(x + y));

            // Звёзды летят вниз — ракета в полёте.
            for (let i = 0; i < 12; i++)
            {
                const sx = x - r + R() * r * 2;
                const sy = y - r + ((R() * r * 2 + time * flight * (20 + R() * 30)) % (r * 2));
                c.strokeStyle = 'rgba(255,255,255,.85)';
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(sx, sy);
                c.lineTo(sx, sy - 4);
                c.stroke();
            }

            c.fillStyle = 'rgba(200,230,255,.14)';
            c.fillRect(x - r, y - r, r * 2, r * 2);
            c.strokeStyle = 'rgba(255,255,255,.5)';
            c.lineWidth = 4;
            c.beginPath();
            c.arc(x, y, r - 7, -2.5, -1.7);
            c.stroke();
            c.restore();
        }

        return {
            world: 'Космос',
            color: '#6A5AE0',
            title: 'Пробоина в ракете',
            pitch: 'Ракета в разрезе: острый нос, кили, три иллюминатора, за окнами летят звёзды. Есть пульт с кнопками и стрелкой «Воздух», лестница, трубы. Большое окно треснуло: туда со свистом утекает воздух, затягиваются чашка, носок и утёнок. Трещина растёт, по краям иней, в панике мигает красная лампа.',
            match: '«тррр-ШЛЁП!» — мишка отрывает скотч и клеит ещё одну полоску крест-накрест. Заплатки копятся, стрелка «Воздух» поднимается.',
            sound: 'tape',
            soundText: 'треск отрываемого скотча и шлепок лапкой',
            tapes: [],
            lastT: 0,
            draw (c, k)
            {
                const { t, time, pulse, still } = k;

                if (!still)
                {
                    if (t < this.lastT - 0.3)
                    {
                        this.tapes = [];
                    }

                    if (pulse > 0.97 && (!this.tapes.length || time - this.tapes[this.tapes.length - 1].at > 1))
                    {
                        this.tapes.push({ at: time, ang: (this.tapes.length % 2 ? -0.7 : 0.7) + (Math.random() - 0.5) * 0.4, dx: (Math.random() - 0.5) * 18 });
                    }

                    this.lastT = t;
                }

                const tapes = still ? [ { ang: 0.7, dx: 0 }, { ang: -0.7, dx: 4 } ].slice(0, t > 0.5 ? 2 : 1) : this.tapes;
                c.save();
                clipRoom(c);
                // Открытый космос вокруг ракеты.
                c.fillStyle = lin(c, 0, H, [ [ 0, '#1B1450' ], [ 1, '#3B2F8A' ] ]);
                c.fillRect(0, 0, W, H);
                const R = rng(77);

                for (let i = 0; i < 40; i++)
                {
                    const x = R() * W, y = (R() * H + time * 26) % H;
                    c.fillStyle = hexA('#FFFFFF', 0.4 + R() * 0.6);
                    c.fillRect(x, y, 1.6, 1.6);
                }

                // Кили по бокам.
                c.fillStyle = '#FF6A8A';
                c.beginPath();
                c.moveTo(26, 270);
                c.quadraticCurveTo(-6, 320, -6, H + 10);
                c.lineTo(30, H + 10);
                c.fill();
                c.beginPath();
                c.moveTo(W - 26, 270);
                c.quadraticCurveTo(W + 6, 320, W + 6, H + 10);
                c.lineTo(W - 30, H + 10);
                c.fill();
                // Обшивка.
                hull(c, 0);
                c.fillStyle = '#F4F0FF';
                c.fill();
                c.strokeStyle = '#1B1450';
                c.lineWidth = 3;
                c.stroke();
                // Красная полоса на носу.
                c.save();
                hull(c, 0);
                c.clip();
                c.fillStyle = '#FF6A8A';
                c.fillRect(0, 54, W, 14);
                c.restore();
                // Каюта внутри.
                c.save();
                hull(c, 10);
                c.clip();
                c.fillStyle = lin(c, 0, H, [ [ 0, '#EFE9FF' ], [ 1, '#D9CFFF' ] ]);
                c.fillRect(0, 0, W, H);
                // Рёбра-шпангоуты и трубы.
                c.strokeStyle = '#C6B8F5';
                c.lineWidth = 3;

                for (let y = 120; y < H; y += 56)
                {
                    c.beginPath();
                    c.moveTo(0, y);
                    c.lineTo(W, y);
                    c.stroke();
                }

                c.strokeStyle = '#B7A6EE';
                c.lineWidth = 6;
                c.beginPath();
                c.moveTo(44, 110);
                c.lineTo(44, F);
                c.stroke();
                // Лестница.
                c.strokeStyle = '#9C8BDB';
                c.lineWidth = 3;
                c.beginPath();
                c.moveTo(232, 230);
                c.lineTo(232, F);
                c.moveTo(254, 230);
                c.lineTo(254, F);

                for (let y = 240; y < F; y += 16)
                {
                    c.moveTo(232, y);
                    c.lineTo(254, y);
                }

                c.stroke();
                // Пол.
                c.fillStyle = '#9C8BDB';
                c.fillRect(0, F, W, H - F);
                c.restore();

                // Иллюминаторы: два целых, большой — треснувший.
                window_(c, 150, 66, 18, time, 1);
                window_(c, 82, 160, 22, time, 1);
                const hx = 186, hy = 176, pr = 46;
                window_(c, hx, hy, pr, time, 1);
                c.save();
                c.beginPath();
                c.arc(hx, hy, pr, 0, TAU);
                c.clip();
                const ix = hx - 10, iy = hy + 6;
                cracks(c, ix, iy, pr * 1.15, t, 7);
                c.fillStyle = '#0D0B33';
                c.beginPath();
                c.arc(ix, iy, 3 + t * 6, 0, TAU);
                c.fill();
                c.restore();
                c.fillStyle = hexA('#FFFFFF', 0.25 + t * 0.45);

                for (let i = 0; i < 14; i++)
                {
                    const a = i / 14 * TAU;
                    const r2 = pr + 10 + Math.sin(i * 3) * 3;
                    c.beginPath();
                    c.arc(hx + Math.cos(a) * r2, hy + Math.sin(a) * r2, 3 + t * 6, 0, TAU);
                    c.fill();
                }

                tapes.forEach((p, i) => tape(c, ix + p.dx, iy + (i % 3) * 3 - 3, 62, p.ang, 0.95));

                // Пульт с кнопками и стрелкой «Воздух».
                const px = 168, py = F - 52;
                c.fillStyle = '#5A4AA8';
                rr(c, px - 46, py, 92, 52, 10);
                c.fill();
                c.fillStyle = '#3B2F8A';
                rr(c, px - 40, py + 6, 44, 30, 6);
                c.fill();
                const air = clamp(1 - t + pulse * 0.08);
                c.strokeStyle = '#FFFFFF';
                c.lineWidth = 2;
                c.beginPath();
                c.arc(px - 18, py + 32, 18, Math.PI, 0);
                c.stroke();
                c.strokeStyle = air < 0.4 ? '#FF3B5C' : '#3BDDB0';
                c.lineWidth = 3;
                c.beginPath();
                c.moveTo(px - 18, py + 32);
                c.lineTo(px - 18 + Math.cos(Math.PI + air * Math.PI) * 15, py + 32 + Math.sin(Math.PI + air * Math.PI) * 15);
                c.stroke();
                c.font = '900 8px "Segoe UI Black",system-ui';
                c.fillStyle = '#FFFFFF';
                c.textAlign = 'center';
                c.fillText('ВОЗДУХ', px - 18, py + 46);
                [ '#FF6A8A', '#FFD86B', '#3BDDB0', '#7FB8FF' ].forEach((col, i) =>
                {
                    const on = Math.sin(time * 3 + i * 1.7) > 0;
                    c.fillStyle = on ? col : hexA(col, 0.35);
                    c.beginPath();
                    c.arc(px + 16 + (i % 2) * 16, py + 14 + Math.floor(i / 2) * 16, 5, 0, TAU);
                    c.fill();
                });

                // Лампа тревоги на носу.
                const alarm = t >= 0.6 && Math.sin(time * 6) > 0;
                c.fillStyle = alarm ? '#FF3B5C' : '#E89AAE';
                c.beginPath();
                c.arc(W / 2, 108, 9, Math.PI, 0);
                c.fill();

                if (alarm)
                {
                    c.fillStyle = rad(c, W / 2, 108, 4, 170, [ [ 0, 'rgba(255,59,92,.35)' ], [ 1, 'rgba(255,59,92,0)' ] ]);
                    c.fillRect(0, 0, W, H);
                }

                airStreams(c, ix, iy, t, time, 16 + Math.round(t * 14), '#5A4AA8');

                for (let i = 0; i < 4; i++)
                {
                    const u = (time * (0.08 + t * 0.12) + i * 0.27) % 1;
                    const sx = [ 60, 250, 70, 240 ][i], sy = [ 300, 330, 230, 290 ][i];
                    drawItem(c, i, lerp(sx, ix, u * u), lerp(sy, iy, u * u), time * (1 + i * 0.3));
                }

                // Мишка в невесомости с рулоном скотча; при сборе фишек подлетает к окну.
                const s = 0.6;
                const reach = Math.sin(clamp(1 - pulse) * Math.PI) * (pulse > 0 ? 1 : 0);
                const bx = 96 + reach * 40;
                const by = 330 + Math.sin(time * 1.3) * 7 - reach * 60;
                const rot = Math.sin(time * 0.8) * 0.12 + 0.15 * t + reach * 0.4;
                bear(c, 'cadet', t >= 0.6 ? 'panic' : 'calm', bx, by, s, { rot, pivot: 80 });
                c.save();
                c.translate(bx + 52 * s, by - 74 * s);
                c.fillStyle = '#FFD86B';
                c.beginPath();
                c.arc(0, 0, 11, 0, TAU);
                c.fill();
                c.fillStyle = '#EFE9FF';
                c.beginPath();
                c.arc(0, 0, 5, 0, TAU);
                c.fill();
                c.restore();

                if (t > 0.6)
                {
                    sweat(c, bx, bearPts(by, s).head, s, time);
                }

                if (pulse > 0.45)
                {
                    say(c, 'тррр-ШЛЁП!', hx + 10, hy - 66);
                }

                minus(c, 76, 112, pulse);
                c.restore();
                frame(c, '#3B2F8A', '#1B1450');
                pct(c, t);
            }
        };
    })();

    // =====================================================================
    // ДЖУНГЛИ · ущелье, порванный подвесной мост, мишка раскачивается на лиане
    // =====================================================================
    PICKS.jungle = (function ()
    {
        const { leaf, flower } = S.jungleKit;
        const PX = 150, PY = 26, LEN = 196;
        const LEDGE_X = 258, LEDGE_Y = 262;

        function cliff (c, x0, x1, top, side)
        {
            c.fillStyle = '#6B4A3A';
            c.beginPath();
            c.moveTo(x0, H);
            c.lineTo(x0, top);
            c.lineTo(x1, top);

            for (let y = top; y <= H; y += 20)
            {
                c.lineTo(x1 + side * (Math.sin(y * 0.09) * 5 - (y - top) * 0.08), y);
            }

            c.closePath();
            c.fill();
            c.fillStyle = '#5A3C2E';

            for (let i = 0; i < 5; i++)
            {
                c.fillRect(Math.min(x0, x1) + 4, top + 24 + i * 26, Math.abs(x1 - x0) - 12, 4);
            }

            // Трава и свисающие листья.
            c.fillStyle = '#3BB86A';
            rr(c, Math.min(x0, x1) - 4, top - 6, Math.abs(x1 - x0) + 8, 14, 7);
            c.fill();

            for (let i = 0; i < 3; i++)
            {
                leaf(c, x1 - side * (6 + i * 12), top + 4, 16, Math.PI / 2 + side * 0.3, '#2E9A55');
            }
        }

        /** Обрывок подвесного моста: две верёвки и болтающиеся дощечки от края вниз. */
        function brokenBridge (c, ax, ay, dir, time)
        {
            const n = 6;
            let x = ax, y = ay;
            c.strokeStyle = '#C9A06A';
            c.lineWidth = 2.5;

            for (let i = 0; i < n; i++)
            {
                const sway = Math.sin(time * 1.3 + i * 0.5) * (i * 0.9);
                const nx = ax + dir * (4 + i * 3) + sway, ny = ay + (i + 1) * 15;
                c.beginPath();
                c.moveTo(x, y);
                c.lineTo(nx, ny);
                c.stroke();
                c.fillStyle = i % 2 ? '#B07A4A' : '#8A5A34';
                c.save();
                c.translate(nx, ny);
                c.rotate(dir * 0.25 + sway * 0.04);
                rr(c, -11, -3, 22, 7, 2);
                c.fill();
                c.restore();
                x = nx;
                y = ny;
            }
        }

        return {
            world: 'Джунгли',
            color: '#2E9A55',
            title: 'Через ущелье на лиане',
            pitch: 'Над ущельем порвался подвесной мост: на обоих краях болтаются обрывки с дощечками. Внизу река, за спиной водопад и туман. Мишка раскачивается на лиане и тянется к дальнему краю с флажком. Шкала — размах качания: пунктир показывает, докуда он долетает. С ростом угрозы размах затухает, мишка повисает над пропастью, а лиана у ветки начинает лохматиться.',
            match: '«ух!» — мишка поджимает лапы и раскачивается сильнее: размах растёт, лиана скрипит.',
            lose: 'на 100% лиана рвётся, мишка с визгом падает в реку «плюх!» и выныривает с кувшинкой на голове. Смешной, безопасный провал.',
            sound: 'swing',
            soundText: 'свист воздуха «ууух» и скрип лианы',
            fallAt: 0,
            draw (c, k)
            {
                const { t, time, pulse, still } = k;
                const s = 0.54;
                c.save();
                clipRoom(c);
                // Небо, дальние скалы, водопад, туман.
                c.fillStyle = lin(c, 0, H, [ [ 0, '#FFE6B0' ], [ 0.45, '#C8F0D0' ], [ 1, '#6FC0A0' ] ]);
                c.fillRect(0, 0, W, H);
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
                c.fillStyle = '#5FAF8E';
                c.beginPath();
                c.moveTo(40, H);
                c.lineTo(70, 180);
                c.lineTo(230, 170);
                c.lineTo(260, H);
                c.fill();
                // Водопад.
                c.fillStyle = '#E6FBFF';
                rr(c, 128, 168, 30, H - 168, 6);
                c.fill();
                c.strokeStyle = '#A8E6F5';
                c.lineWidth = 2;

                for (let i = 0; i < 6; i++)
                {
                    const y = 170 + ((time * 80 + i * 40) % (H - 170));
                    c.beginPath();
                    c.moveTo(132 + (i % 3) * 8, y);
                    c.lineTo(132 + (i % 3) * 8, y + 14);
                    c.stroke();
                }

                // Река внизу.
                c.fillStyle = '#2FB0D8';
                c.fillRect(0, H - 34, W, 34);
                strokeSurf(c, (x) => H - 34 + Math.sin(x * 0.08 + time * 2) * 2, '#BFF3FF', 3);
                c.fillStyle = 'rgba(255,255,255,.6)';
                c.beginPath();
                c.ellipse(143, H - 32, 28, 7, 0, 0, TAU);
                c.fill();
                // Туман.
                for (let i = 0; i < 3; i++)
                {
                    c.fillStyle = 'rgba(255,255,255,.35)';
                    c.beginPath();
                    c.ellipse((time * 8 + i * 120) % (W + 160) - 80, 300 + i * 18, 90, 14, 0, 0, TAU);
                    c.fill();
                }

                // Ближние скалы и обрывки моста.
                cliff(c, -4, 46, 250, 1);
                cliff(c, W + 4, LEDGE_X, LEDGE_Y, -1);
                brokenBridge(c, 44, 252, 1, time);
                brokenBridge(c, LEDGE_X + 2, LEDGE_Y + 2, -1, time + 1);
                // Флажок цели на дальнем краю.
                c.strokeStyle = '#5E3410';
                c.lineWidth = 3;
                c.beginPath();
                c.moveTo(W - 22, LEDGE_Y - 4);
                c.lineTo(W - 22, LEDGE_Y - 44);
                c.stroke();
                c.fillStyle = '#FF6A5C';
                c.beginPath();
                c.moveTo(W - 22, LEDGE_Y - 44);
                c.lineTo(W - 22 - 22, LEDGE_Y - 37 + Math.sin(time * 4) * 2);
                c.lineTo(W - 22, LEDGE_Y - 30);
                c.fill();

                // Ветка сверху.
                c.strokeStyle = '#6B4A3A';
                c.lineWidth = 14;
                c.lineCap = 'round';
                c.beginPath();
                c.moveTo(-10, 12);
                c.quadraticCurveTo(90, 34, PX + 40, 22);
                c.stroke();

                for (let i = 0; i < 7; i++)
                {
                    leaf(c, 10 + i * 24, 22 + Math.sin(i) * 6, 24, Math.PI / 2 + (i % 2 ? 0.5 : -0.4) + Math.sin(time + i) * 0.05, i % 2 ? '#3BB86A' : '#2E9A55');
                }

                // Качание: размах затухает с угрозой, сбор фишек его подбрасывает.
                const amp = lerp(0.62, 0.1, t) + pulse * 0.32;
                let theta = amp * Math.sin(time * 1.9);
                const reachX = PX + Math.sin(amp) * (LEN + 40 * s);
                // Пунктир: докуда долетает.
                c.setLineDash([ 4, 6 ]);
                c.strokeStyle = 'rgba(255,255,255,.85)';
                c.lineWidth = 2;
                c.beginPath();
                c.arc(PX, PY, LEN + 40 * s, Math.PI / 2 - amp, Math.PI / 2 + amp);
                c.stroke();
                c.setLineDash([]);
                // Зазор до края — красная скобка.
                if (reachX < LEDGE_X)
                {
                    c.strokeStyle = t >= 0.6 ? '#FF3B5C' : '#FF8A5C';
                    c.lineWidth = 3;
                    const gy = PY + Math.cos(amp) * (LEN + 40 * s);
                    c.beginPath();
                    c.moveTo(reachX, gy - 6);
                    c.lineTo(reachX, gy + 6);
                    c.moveTo(reachX, gy);
                    c.lineTo(LEDGE_X, gy);
                    c.moveTo(LEDGE_X, gy - 6);
                    c.lineTo(LEDGE_X, gy + 6);
                    c.stroke();
                }

                // Провал на 100%: лиана рвётся, мишка падает в реку.
                let fall = 0;

                if (!still)
                {
                    if (t >= 0.999)
                    {
                        this.fallAt = this.fallAt || time;
                        fall = time - this.fallAt;
                    }
                    else
                    {
                        this.fallAt = 0;
                    }
                }

                // Лиана лохматится у ветки с паники.
                const fray = clamp((t - 0.55) / 0.45);

                if (fall > 0)
                {
                    theta = 0;
                    const y = Math.min(H - 30, 260 + 300 * fall * fall);
                    const landed = y >= H - 30;
                    // Падает кувырком; в реке — сидит по шею, на голове кувшинка.
                    bear(c, 'ranger', 'panic', PX, landed ? H + 6 : y, s, { rot: landed ? Math.sin(time * 3) * 0.08 : fall * 4 });

                    if (landed)
                    {
                        c.fillStyle = '#2FB0D8';
                        c.fillRect(PX - 60, H - 30, 120, 30);
                        strokeSurf(c, (x) => H - 30 + Math.sin(x * 0.1 + time * 3) * 2, '#BFF3FF', 3, PX - 60, PX + 60);
                        const ly = H + 6 - 176 * s;
                        c.fillStyle = '#3BB86A';
                        c.beginPath();
                        c.ellipse(PX, ly + 4, 24, 7, 0, 0.35, TAU - 0.15);
                        c.lineTo(PX, ly + 4);
                        c.fill();
                    }

                    if (y >= H - 30)
                    {
                        c.fillStyle = '#FFFFFF';

                        for (let i = 0; i < 8; i++)
                        {
                            const a = Math.PI + i / 7 * Math.PI;
                            c.beginPath();
                            c.arc(PX + Math.cos(a) * 30, H - 34 + Math.sin(a) * 26, 5, 0, TAU);
                            c.fill();
                        }

                        say(c, 'плюх!', PX + 60, H - 90);
                    }
                    else
                    {
                        say(c, 'аааа!', PX + 60, y - 70);
                    }

                    // Обрывок лианы на ветке.
                    c.strokeStyle = '#2E8A4E';
                    c.lineWidth = 5;
                    c.beginPath();
                    c.moveTo(PX, PY);
                    c.quadraticCurveTo(PX + 10, PY + 30, PX - 4, PY + 50);
                    c.stroke();
                }
                else
                {
                    c.save();
                    c.translate(PX, PY);
                    c.rotate(-theta);
                    // Лиана.
                    c.strokeStyle = '#2E8A4E';
                    c.lineWidth = 5;
                    c.beginPath();
                    c.moveTo(0, 0);
                    c.quadraticCurveTo(6, LEN / 2, 0, LEN);
                    c.stroke();

                    for (let i = 1; i < 5; i++)
                    {
                        leaf(c, (i % 2 ? 2 : -2), i * LEN / 5, 12, i % 2 ? 0.4 : Math.PI - 0.4, '#3BB86A');
                    }

                    // Растрёпанные волокна.
                    c.strokeStyle = '#A8D84A';
                    c.lineWidth = 1.5;

                    for (let i = 0; i < Math.round(fray * 8); i++)
                    {
                        c.beginPath();
                        c.moveTo(0, 12 + i * 2);
                        c.lineTo((i % 2 ? 1 : -1) * (6 + i * 1.5), 16 + i * 3);
                        c.stroke();
                    }

                    // Мишка висит на конце лианы; поджимает лапы при раскачке.
                    const tuck = pulse > 0 ? Math.sin(pulse * Math.PI) * 0.15 : 0;
                    bear(c, 'ranger', t >= 0.6 ? 'panic' : 'calm', -52 * s, LEN + 74 * s, s, { rot: tuck, pivot: 74 });
                    c.restore();

                    const bxW = PX + Math.sin(theta) * LEN, byW = PY + Math.cos(theta) * LEN;

                    if (t > 0.6)
                    {
                        sweat(c, bxW - 52 * s, byW - 44 * s, s, time);
                    }

                    if (pulse > 0.5)
                    {
                        say(c, 'ух!', bxW + 40, byW - 70);
                    }
                }

                flower(c, 20, 246, 5);
                flower(c, W - 16, LEDGE_Y - 6, 5, '#FFB13B');
                minus(c, 70, 150, pulse);
                c.restore();
                frame(c, '#2E8A4E', '#124A26');
                pct(c, t);
            }
        };
    })();

    // =====================================================================
    // МОРОЗ · метель в горах, мишка греется у костра
    // =====================================================================
    PICKS.snow = (function ()
    {
        function snowPile (c, L, time)
        {
            const f = (x) => L + Math.sin(x * 0.035 + 2) * 6 + Math.sin(x * 0.09) * 2.5;
            surfPath(c, f, H);
            c.fillStyle = lin(c, L - 20, H, [ [ 0, '#FFFFFF' ], [ 0.35, '#E6F3FF' ], [ 1, '#B8D4F0' ] ]);
            c.fill();
            c.save();
            surfPath(c, f, H);
            c.clip();
            [ 16, 36 ].forEach((d) => strokeSurf(c, (x) => f(x) + d + Math.sin(x * 0.05) * 4, 'rgba(150,185,225,.45)', 3));
            c.restore();
            strokeSurf(c, f, '#FFFFFF', 3);
            const R = rng(61);

            for (let i = 0; i < 7; i++)
            {
                const x = R() * W;
                sparkle(c, x, f(x) + 8 + R() * 20, 3, '#9FD0FF', 0.5 + 0.5 * Math.sin(time * 3 + i));
            }

            return f;
        }

        function campfire (c, x, y, power, time)
        {
            // Свечение.
            c.fillStyle = rad(c, x, y - 14, 4, 50 + power * 90, [ [ 0, hexA('#FFB13B', 0.55 * power + 0.1) ], [ 1, 'rgba(255,177,59,0)' ] ]);
            c.fillRect(x - 160, y - 170, 320, 260);
            // Поленья.
            c.fillStyle = '#6B3E1E';
            c.save();
            c.translate(x, y);
            c.rotate(0.35);
            rr(c, -24, -5, 48, 10, 5);
            c.fill();
            c.rotate(-0.7);
            rr(c, -24, -5, 48, 10, 5);
            c.fill();
            c.restore();
            // Пламя: три слоя, размер = сила огня.
            const h = 8 + power * 40;
            [ [ '#FF5A2A', 1 ], [ '#FFB13B', 0.7 ], [ '#FFF1B0', 0.4 ] ].forEach(([ col, k ], i) =>
            {
                const w = (10 + power * 14) * k;
                const hh = h * k * (1 + Math.sin(time * 9 + i) * 0.08);
                c.fillStyle = col;
                c.beginPath();
                c.moveTo(x - w, y - 2);
                c.quadraticCurveTo(x - w * 0.9, y - hh * 0.6, x + Math.sin(time * 6 + i) * 3, y - hh);
                c.quadraticCurveTo(x + w * 0.9, y - hh * 0.6, x + w, y - 2);
                c.fill();
            });

            for (let i = 0; i < 4; i++)
            {
                const u = (time * 0.8 + i / 4) % 1;
                c.fillStyle = hexA('#FFC24A', (1 - u) * power);
                c.beginPath();
                c.arc(x + Math.sin(i * 3 + time) * 10, y - h - u * 40, 2, 0, TAU);
                c.fill();
            }
        }

        return {
            world: 'Мороз',
            color: '#5AA8E8',
            title: 'Метель в горах',
            pitch: 'Горный уступ среди снежных вершин, мишка-полярник у костра. Начинается метель: снег летит косо, видно всё хуже, сугроб растёт до груди и подбородка, костёр слабеет. Шкала — высота сугроба (как вода), а размер огня подсказывает, сколько осталось.',
            match: '«бух — вжух!» — мишка бросает полено, огонь вспыхивает, летят искры, снег вокруг подтаивает и оседает.',
            sound: 'fire',
            soundText: 'глухой стук полена, «вуух» огня и треск угольков',
            draw (c, k)
            {
                const { t, time, pulse } = k;
                const s = 0.72, bx = 112;
                c.save();
                clipRoom(c);
                c.fillStyle = lin(c, 0, H, [ [ 0, '#9FC4EE' ], [ 0.6, '#D8E8FA' ], [ 1, '#EEF5FF' ] ]);
                c.fillRect(0, 0, W, H);
                // Дальние вершины со снежными шапками.
                [ [ 40, 150, 90, '#7FA2D0' ], [ 170, 110, 110, '#6A8EC2' ], [ 280, 160, 90, '#7FA2D0' ] ].forEach(([ x, y, w, col ]) =>
                {
                    c.fillStyle = col;
                    c.beginPath();
                    c.moveTo(x - w, 300);
                    c.lineTo(x, y);
                    c.lineTo(x + w, 300);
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
                // Уступ.
                c.fillStyle = '#5A6E8E';
                c.fillRect(0, F - 4, W, H);
                // Ёлочка и палатка.
                c.fillStyle = '#2E6E5A';

                for (let i = 0; i < 3; i++)
                {
                    c.beginPath();
                    c.moveTo(262 - 26 + i * 4, F - 10 - i * 26);
                    c.lineTo(262, F - 52 - i * 26);
                    c.lineTo(262 + 26 - i * 4, F - 10 - i * 26);
                    c.fill();
                }

                c.fillStyle = '#FF6A5C';
                c.beginPath();
                c.moveTo(186, F);
                c.lineTo(222, F - 58);
                c.lineTo(258, F);
                c.fill();
                c.fillStyle = '#C43A3A';
                c.beginPath();
                c.moveTo(214, F);
                c.lineTo(222, F - 40);
                c.lineTo(230, F);
                c.fill();

                const P = bearPts(F, s);
                const L = (t <= 0.6 ? lerp(F + 6, P.chest, t / 0.6) : lerp(P.chest, P.chin + 6, (t - 0.6) / 0.4)) + pulse * 12;
                const power = clamp(1 - t * 0.85) * (1 + pulse * 0.9);
                bear(c, 'polar', t >= 0.6 ? 'panic' : 'calm', bx, F, s);
                campfire(c, bx + 66, Math.min(F - 4, L - 2), power, time);

                // Полено летит в костёр.
                if (pulse > 0.7)
                {
                    const u = (1 - pulse) / 0.3;
                    c.save();
                    c.translate(lerp(bx + 30, bx + 66, u), lerp(P.chest, L - 10, u) - Math.sin(u * Math.PI) * 30);
                    c.rotate(u * 3);
                    c.fillStyle = '#8A5A34';
                    rr(c, -16, -5, 32, 10, 5);
                    c.fill();
                    c.restore();
                }

                if (pulse > 0)
                {
                    for (let i = 0; i < 10; i++)
                    {
                        const u = 1 - pulse;
                        const a = -Math.PI / 2 + (i - 4.5) * 0.25;
                        c.fillStyle = hexA('#FFD86B', pulse);
                        c.beginPath();
                        c.arc(bx + 66 + Math.cos(a) * u * 70, L - 30 + Math.sin(a) * u * 70, 2.4, 0, TAU);
                        c.fill();
                    }
                }

                if (t > 0.6)
                {
                    sweat(c, bx, P.head, s, time);
                }

                snowPile(c, L, time);
                // Метель: косые штрихи, гуще с угрозой; белая пелена.
                const n = 20 + Math.round(t * 50);
                const R = rng(9);

                for (let i = 0; i < n; i++)
                {
                    const sp = 0.4 + R() * 0.6;
                    const u = (time * sp * (0.6 + t) + R()) % 1;
                    const x = lerp(W + 40, -60, u) + R() * 60;
                    const y = (R() * H + u * 120) % H;
                    c.strokeStyle = 'rgba(255,255,255,.85)';
                    c.lineWidth = 1.5 + R() * 2;
                    c.lineCap = 'round';
                    c.beginPath();
                    c.moveTo(x, y);
                    c.lineTo(x + 8 + t * 14, y - 3 - t * 4);
                    c.stroke();
                }

                c.fillStyle = hexA('#FFFFFF', t * 0.32);
                c.fillRect(0, 0, W, H);

                if (pulse > 0.4)
                {
                    say(c, 'вжух!', bx + 110, L - 80);
                }
                else if (t > 0.5)
                {
                    say(c, 'бррр…', bx + 70, P.top + 4);
                }

                minus(c, 60, L - 50, pulse);
                c.restore();
                frame(c, '#3C7CC4', '#1A3E6E');
                pct(c, t);
            }
        };
    })();

    // Вода и пустыня — выбранные варианты из первого круга (+ звук).
    PICKS.water = Object.assign(Object.create(WORLDS.water.concepts[1]), {
        world: 'Вода',
        color: '#22B8E0',
        sound: 'pump',
        soundText: 'два качка насосом «пшшш-пшшш» и скрип надувшегося круга',
        draw: WORLDS.water.concepts[1].draw
    });
    PICKS.sand = Object.assign(Object.create(WORLDS.sand.concepts[0]), {
        world: 'Пустыня',
        color: '#E8A94E',
        match: 'мишка втыкает лопату в песок, поддевает и отбрасывает ком через плечо — «шурх!», куча оседает.',
        sound: 'dig',
        soundText: '«шурх» штыка в песке, «шшух» броска и шорох песчинок',
        draw: WORLDS.sand.concepts[0].draw
    });
})();
