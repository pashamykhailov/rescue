/* Сценки бонусов поверх сцен выживания. Рисунок мишки перехвачен (Bear.draw), сами сцены не меняются. */
(function ()
{
    const { TAU, W, H, F, lerp, clamp, lin, rad, rr, hexA, bearPts, clipRoom, say, pct, star, sparkle } = S;
    const { sub, igloo, heli, vacuum, alien, dog, whirl, gem, fillE, line, RAIN, INK } = HELP;
    const IN = 0.9, HOLD = 4, OUT = 0.8;
    const TOTAL = IN + HOLD + OUT;
    const GEM = 2.8;
    const ease = (u) => 1 - Math.pow(1 - clamp(u), 3);
    const back = (u) => { const v = clamp(u) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
    /** 0 → 1 на входе, 1 во время паузы, 1 → 0 на выходе. */
    const show = (a) => (a < IN ? a / IN : a < IN + HOLD ? 1 : 1 - (a - IN - HOLD) / OUT);

    Bear.raw = Bear.draw;
    let hook = null;
    let at = null;

    Bear.draw = function (c, outfit, state, x, y, s, closed)
    {
        const m = c.getTransform();
        const k = c.canvas.width / W;
        at = { x: (m.a * x + m.c * y + m.e) / k, y: (m.b * x + m.d * y + m.f) / k, rot: Math.atan2(m.b, m.a), s, outfit, state };

        if (!hook || !hook(c, at, closed))
        {
            Bear.raw(c, outfit, state, x, y, s, closed);
        }
    };

    /** Переодевание в вихре: сначала крутится сам мишка, потом — новый облик. */
    function dressUp (costume)
    {
        return (age, time) => (c, b) =>
        {
            const swapIn = age < IN * 0.5;
            const swapOut = age > IN + HOLD + OUT * 0.5;
            const inWhirl = age < IN || age > IN + HOLD;
            c.save();
            c.scale(b.s, b.s);

            if (swapIn || swapOut)
            {
                c.save();
                c.scale(Math.cos(time * 24) * (age < IN ? 1 : 0.9), 1);
                Bear.raw(c, b.outfit, 'calm', 0, 0, 1);
                c.restore();
            }
            else
            {
                const pop = age < IN + 0.4 ? back((age - IN * 0.5) / 0.7) : 1;
                c.scale(pop * (2 - Math.min(1.08, pop)), pop);
                costume(c, time, b);
            }

            if (inWhirl)
            {
                const u = age < IN ? age / IN : (age - IN - HOLD) / OUT;
                c.translate(0, -(b.lift ?? 34));
                whirl(c, time, Math.pow(Math.sin(clamp(u) * Math.PI), 0.45));
            }

            c.restore();

            return true;
        };
    }

    const BONUS = window.BONUS = {
        water: {
            world: 'Вода', color: '#22B8E0', icon: 'sub', name: 'Подводная лодка', sound: 'sub',
            text: 'Смерч закручивает мишку, и он выныривает подлодкой с ушками. Акула озадачена.',
            scene: LAGOON,
            hook: dressUp((c, time, b) =>
            {
                c.translate(0, -14 + Math.sin(time * 3) * 5);
                c.rotate(Math.sin(time * 2.2) * 0.05);
                sub(c, time, { outfit: b.outfit });
            }),
            hideRing: (age) => age > IN * 0.35 && age < IN + HOLD + OUT * 0.6,
            over (c, age, time)
            {
                if (age > IN && age < IN + HOLD)
                {
                    for (let i = 0; i < 6; i++)
                    {
                        const u = (time * 0.9 + i / 6) % 1;
                        c.strokeStyle = hexA('#FFFFFF', 1 - u);
                        c.lineWidth = 2;
                        c.beginPath();
                        c.arc(36 - u * 18 + Math.sin(i * 4 + u * 6) * 5, 306 - u * 34, 3 + (i % 3) * 2, 0, TAU);
                        c.stroke();
                    }

                    if (age < IN + 1.6)
                    {
                        say(c, 'буль-буль, полный вперёд!', 140, 150);
                    }
                }
            }
        },
        lava: {
            world: 'Лава', color: '#FF6A2A', icon: 'dog', name: 'Пёсик-спасатель', sound: 'dog',
            text: 'Прилетает пёсик в каске, делает свои дела прямо на лаву. «Пшшш», и она каменеет.',
            scene: PICKS.lava,
            over (c, age, time, t)
            {
                const P = bearPts(300, 0.66);
                const lv = t <= 0.6 ? F - lerp(10, 26, t / 0.6) : lerp(F - 26, P.chin + 4, (t - 0.6) / 0.4);
                const k = show(age);
                const px = 112, top = Math.min(336, lv - 14);
                // Камень-площадка выныривает.
                const up = back(k * 1.6);
                const sy = lerp(H + 20, top, up);
                c.fillStyle = '#2E0D1F';
                rr(c, px - 46, sy + 6, 92, H, 18);
                c.fill();
                c.fillStyle = '#7A4A62';
                rr(c, px - 46, sy, 92, 18, 9);
                c.fill();
                fillE(c, px - 18, sy + 6, 16, 3, 'rgba(255,255,255,.25)');
                const lift = clamp((age - IN) / 0.25) * clamp((IN + HOLD - age) / 0.25);
                // Прыжок: вход справа через мишку, выход налево.
                const u = age < IN ? clamp((age - 0.25) / (IN - 0.25)) : 1;
                const v = age > IN + HOLD ? (age - IN - HOLD) / OUT : 0;
                const dx = lerp(W + 60, px + 2, u) - v * 190;
                const dy = sy + 2 - Math.sin(u * Math.PI) * 150 * (u < 1 ? 1 : 0) - Math.sin(v * Math.PI * 0.8) * 90;

                // Струйка и пар.
                if (lift > 0.5)
                {
                    const x0 = px - 27, y0 = sy - 28, x1 = 44, y1 = lv + 4;
                    c.lineCap = 'round';
                    [ [ 6, '#E0A81E' ], [ 3.5, '#FFE76A' ] ].forEach(([ w, col ]) =>
                    {
                        c.strokeStyle = col;
                        c.lineWidth = w;
                        c.beginPath();
                        c.moveTo(x0, y0);
                        c.quadraticCurveTo(x1 + 4, y0 - 18 + Math.sin(time * 14) * 2, x1, y1);
                        c.stroke();
                    });
                    // Корка и пар.
                    const crust = clamp((age - IN) / 1.2);

                    for (let i = 0; i < 6; i++)
                    {
                        fillE(c, x1 - 24 + i * 11, y1 + 3 + (i % 2) * 5, 10 * crust, 7 * crust, i % 2 ? '#6B5A66' : '#8A7886', i * 0.3);
                    }

                    for (let i = 0; i < 7; i++)
                    {
                        const q = (time * 0.9 + i / 7) % 1;
                        fillE(c, x1 - 14 + i * 5 + Math.sin(q * 6 + i) * 7, y1 - 6 - q * 84, 9 + q * 13, 9 + q * 13, hexA('#FFFFFF', (1 - q) * 0.8));
                    }

                    if (age > IN + 0.4 && age < IN + 2.2)
                    {
                        say(c, 'пшшш!', 66, lv - 102);
                    }
                }

                c.save();
                c.translate(dx, dy);
                c.rotate(u < 1 ? (1 - u) * 0.5 : -v * 0.4);
                c.scale(0.62, 0.62);
                dog(c, time, lift);
                c.restore();
            }
        },
        sand: {
            world: 'Пустыня', color: '#E8A94E', icon: 'vacuum', name: 'Пылесос-слоник', sound: 'vacuum',
            text: 'Выезжает довольный пылесос и втягивает песок хоботом быстрее, чем он сыплется.',
            scene: PICKS.sand,
            over (c, age, time, t)
            {
                const P = bearPts(F, 0.74);
                const L = S.sandKit.level(t, P);
                const k = age < IN ? ease(age / IN) : age > IN + HOLD ? 1 - Math.pow((age - IN - HOLD) / OUT, 2) : 1;
                const x = lerp(W + 90, 232, k);
                const on = age > IN * 0.8 && age < IN + HOLD ? 1 : 0;
                const y = Math.min(F - 4, L + 22);
                const sweep = Math.sin(time * 2.6) * 34 * on;
                const nx = -126 + sweep, sc = 0.62;
                const gx = x + nx * sc, gy = y - 2;

                if (on)
                {
                    for (let i = 0; i < 22; i++)
                    {
                        const u = (time * 1.9 + i * 0.137) % 1;
                        const a = Math.PI + (i * 2.4) % Math.PI;
                        const d = (1 - u) * 62;
                        fillE(c, gx + Math.cos(a) * d * 1.3, gy - 6 + Math.sin(a) * d * 0.7, 3.4 - u * 1.4, 3.4 - u * 1.4, i % 3 ? '#FFD98A' : '#C98A3A');
                    }
                }

                c.save();
                c.translate(x, y);
                c.rotate(Math.sin(time * 5) * 0.015);
                c.scale(sc, sc);
                vacuum(c, time, nx, 2, on);
                c.restore();

                if (age > IN + 0.2 && age < IN + 1.9)
                {
                    say(c, 'вжжжж!', 226, y - 96);
                }
            }
        },
        snow: {
            world: 'Мороз', color: '#5AA8E8', icon: 'igloo', name: 'Ледяное иглу', sound: 'igloo',
            text: 'Тот же смерч строит вокруг мишки иглу. Внутри тепло, в лапах какао, метель замерла.',
            scene: PICKS.snow,
            hook: dressUp((c, time, b) =>
            {
                c.translate(0, -50);
                c.scale(1.1, 1.1);
                igloo(c, time, { outfit: b.outfit });
            }),
            over (c, age)
            {
                if (age > IN + 0.2 && age < IN + 1.9)
                {
                    say(c, 'ммм, какао…', 190, 190);
                }
            }
        },
        jungle: {
            world: 'Джунгли', color: '#2E9A55', icon: 'heli', name: 'Вертолёт с верёвкой', sound: 'heli',
            text: 'Прилетает вертолётик с пилотом-попугаем, цепляет мишку верёвкой и держит над ущельем.',
            scene: PICKS.jungle,
            hook: () => () => true,
            over (c, age, time)
            {
                // Вертолёт прилетает справа, мишка перелетает с лианы на верёвку и обратно.
                const inn = ease(age / IN), out = age > IN + HOLD ? (age - IN - HOLD) / OUT : 0;
                const hx = lerp(W + 110, 154, inn) - Math.pow(out, 2) * 270 + Math.sin(time * 1.7) * 5 * inn;
                const hy = 108 - Math.sin(inn * Math.PI) * 14 - out * 46 + Math.sin(time * 3) * 3;
                const grab = clamp((age - IN * 0.45) / (IN * 0.55)) * (1 - clamp(out * 2.2));
                const g = grab * grab * (3 - 2 * grab);
                const sway = Math.sin(time * 2.1) * 0.07;
                const s = at.s;
                const rx = hx + 2 + Math.sin(sway) * 170, ry = 316 + Math.sin(time * 3) * 3;
                const x = lerp(at.x, rx, g), y = lerp(at.y, ry, g);
                const rot = lerp(at.rot, -sway, g);
                const ropeLen = age < IN * 0.45 ? 40 : 1;
                // Верёвка за мишкой.
                const ex = lerp(hx + 2, x, grab > 0 ? 1 : 0), ey = grab > 0 ? y - 40 * s : hy + ropeLen;

                if (out < 0.45)
                {
                    line(c, '#8A5A34', 5, [ [ hx + 2, hy + 4 ], [ ex, ey ] ]);
                    c.setLineDash([ 3, 6 ]);
                    line(c, '#E8C48A', 3, [ [ hx + 2, hy + 4 ], [ ex, ey ] ]);
                    c.setLineDash([]);
                }

                c.save();
                c.translate(x, y);
                c.rotate(rot);
                c.scale(s, s);
                Bear.raw(c, at.outfit, g > 0.6 ? 'calm' : at.state, 0, 0, 1);

                if (g > 0.6)
                {
                    // Спасательный пояс: передняя половина петли.
                    [ [ 17, '#C43A3A', 4 ], [ 15, '#FF6A5C', 0 ] ].forEach(([ w, col, d ]) =>
                    {
                        c.strokeStyle = col;
                        c.lineWidth = w;
                        c.lineCap = 'round';
                        c.beginPath();
                        c.ellipse(0, -38 + d, 50, 14, 0, 0.05, Math.PI - 0.05);
                        c.stroke();
                    });
                    c.strokeStyle = '#FFF3DA';
                    c.lineCap = 'butt';

                    [ 0.5, 1.4, 2.3 ].forEach((a) =>
                    {
                        c.lineWidth = 15;
                        c.beginPath();
                        c.ellipse(0, -38, 50, 14, 0, a, a + 0.35);
                        c.stroke();
                    });
                }

                c.restore();
                c.save();
                c.translate(hx, hy);
                c.rotate(age < IN ? -0.16 * (1 - inn) * 2 : out * -0.25);
                c.scale(0.62, 0.62);
                heli(c, time);
                c.restore();

                if (age > IN + 0.2 && age < IN + 1.9)
                {
                    say(c, 'держу!', hx + 62, hy + 34);
                }
            }
        },
        space: {
            world: 'Космос', color: '#6A5AE0', icon: 'alien', name: 'Пришелец со вспышкой', sound: 'alien',
            text: 'Влетает малыш-пришелец и мягко щёлкает фонариком-часиками. Чашка, носок и трещина застывают.',
            scene: PICKS.space,
            hook: (age) => (c, b) =>
            {
                // Мишка зажмурился от вспышки.
                Bear.raw(c, b.outfit, 'calm', 0, 0, b.s, age > IN * 0.9 && age < IN + 0.7);

                return true;
            },
            over (c, age, time)
            {
                const inn = ease(age / IN), out = age > IN + HOLD ? Math.pow((age - IN - HOLD) / OUT, 2) : 0;
                const x = lerp(-70, 92, inn) + out * 290 + Math.sin(time * 1.6) * 4;
                const y = 176 - Math.sin(inn * Math.PI) * 44 - out * 110 + Math.sin(time * 2.6) * 5;
                const fl = clamp((age - IN) / 0.12) * clamp((IN + 0.8 - age) / 0.65);
                const r = (age - IN) * 420;

                // Одна мягкая волна вместо белого экрана: безопасно для глаз.
                if (age > IN && r < 520)
                {
                    c.strokeStyle = hexA('#FFF6C8', 0.75 * (1 - r / 520));
                    c.lineWidth = 16;
                    c.beginPath();
                    c.arc(x + 50, y - 66, r, 0, TAU);
                    c.stroke();
                }

                c.save();
                c.translate(x, y);
                c.rotate(Math.sin(time * 2) * 0.06 + (age < IN ? 0.2 * (1 - inn) : out * -0.3));
                c.scale(0.62, 0.62);
                alien(c, time, fl);
                c.restore();

                // Застывшие часики вокруг вещей.
                if (age > IN + 0.3 && age < IN + HOLD)
                {
                    [ [ 232, 120 ], [ 66, 268 ], [ 238, 296 ] ].forEach(([ sx, sy ], i) => sparkle(c, sx, sy, 7, '#FFE76A', 0.5 + 0.5 * Math.sin(time * 4 + i * 2)));
                }

                if (age > IN + 0.5 && age < IN + 2.2)
                {
                    say(c, 'чик!', 196, 92);
                }
            }
        }
    };

    /** Радужная плитка: мишка в своём костюме поднимает бриллиант, плитки летят в него. */
    function gemHook (age, time)
    {
        return (c, b) =>
        {
            const jump = age < 0.5 ? Math.sin(clamp(age / 0.5) * Math.PI) * 16 : 0;
            c.save();
            c.scale(b.s, b.s);
            c.translate(0, -jump);
            const up = back((age - 0.25) / 0.45) * (1 - clamp((age - GEM + 0.3) / 0.3));
            const gy = lerp(-60, -232, clamp(up, 0, 1.1));

            if (age > 0.25)
            {
                const a = clamp(up);

                for (let i = 0; i < 12; i++)
                {
                    const an = i / 12 * TAU + time * 0.5;
                    c.fillStyle = rad(c, 0, gy, 20, 160, [ [ 0, hexA(RAIN[i % 6], 0.85 * a) ], [ 1, hexA(RAIN[i % 6], 0) ] ]);
                    c.beginPath();
                    c.moveTo(0, gy);
                    c.lineTo(Math.cos(an - 0.14) * 165, gy + Math.sin(an - 0.14) * 165);
                    c.lineTo(Math.cos(an + 0.14) * 165, gy + Math.sin(an + 0.14) * 165);
                    c.fill();
                }
            }

            Bear.raw(c, b.outfit, age > 0.15 && age < GEM - 0.15 ? 'saved' : 'calm', 0, 0, 1);

            if (age > 0.25 && up > 0.02)
            {
                c.translate(0, gy);
                c.rotate(Math.sin(time * 4) * 0.08);
                gem(c, 40 * clamp(up, 0, 1.1), time);
            }

            c.restore();

            return true;
        };
    }

    function gemTiles (c, age, time)
    {
        if (!at)
        {
            return;
        }

        const gx = at.x - Math.sin(-at.rot) * 0, gy = at.y - 232 * at.s;

        for (let i = 0; i < 14; i++)
        {
            const u = clamp((age - 0.45 - i * 0.1) / 0.62);

            if (u <= 0 || u >= 1)
            {
                continue;
            }

            const x0 = 24 + (i * 67) % 252;
            const e = u * u * (3 - 2 * u);
            const x = lerp(x0, gx, e) + Math.sin(u * Math.PI) * (i % 2 ? 46 : -46);
            const y = lerp(H + 10, gy, e);
            const r = 26 * (1 - u * 0.65);
            c.save();
            c.translate(x, y);
            c.rotate(u * 5 * (i % 2 ? 1 : -1));
            c.drawImage(TILE.bitmap(i % 5), -r / 2, -r / 2, r, r);
            c.restore();
        }
    }

    /** Значок паузы: лапка-секундомер с убывающим кольцом. */
    function clock (c, left, pop)
    {
        c.save();
        c.translate(46, 46);
        c.scale(pop, pop);
        fillE(c, 0, 3, 24, 24, 'rgba(11,46,51,.35)');
        fillE(c, 0, 0, 24, 24, '#FFF3DA');
        c.strokeStyle = 'rgba(11,46,51,.14)';
        c.lineWidth = 5;
        c.beginPath();
        c.arc(0, 0, 19, 0, TAU);
        c.stroke();
        c.strokeStyle = '#16B894';
        c.lineCap = 'round';
        c.beginPath();
        c.arc(0, 0, 19, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(left / HOLD));
        c.stroke();
        c.font = '900 21px "Segoe UI Black","Arial Black",system-ui,sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.fillText(String(Math.max(1, Math.ceil(left))), 0, 1);
        c.restore();
    }

    /** Кадр: st = { t, world: время сцены, time: настоящее время, age/kind бонуса }. */
    window.drawBonus = function (c, b, st)
    {
        const { t, time, age, kind, pulse = 0 } = st;
        const isHelp = kind === 'help' && age >= 0 && age < TOTAL;
        const isGem = kind === 'gem' && age >= 0 && age < GEM;
        hook = isHelp ? (b.hook ? b.hook(age, time) : null) : isGem ? gemHook(age, time) : null;
        window.HIDE_RING = !!(isHelp && b.hideRing && b.hideRing(age));
        window.MUTE_SAY = isHelp;
        b.scene.draw(c, { t, time: st.world, pulse, still: b === BONUS.space });
        hook = null;
        window.HIDE_RING = window.MUTE_SAY = false;

        c.save();
        clipRoom(c);

        if (isHelp)
        {
            // Время стоит: лёгкая прохладная дымка по краям.
            const cold = clamp((age - 0.5) / 0.4) * clamp((IN + HOLD + 0.2 - age) / 0.3);
            c.fillStyle = rad(c, W / 2, H / 2, 120, 260, [ [ 0, 'rgba(190,240,255,0)' ], [ 1, `rgba(190,240,255,${0.5 * cold})` ] ]);
            c.fillRect(0, 0, W, H);
            b.over?.(c, age, time, t);

            if (age > IN * 0.6 && age < IN + HOLD + 0.25)
            {
                const pop = back((age - IN * 0.6) / 0.35) * clamp((IN + HOLD + 0.25 - age) / 0.25);
                clock(c, IN + HOLD - Math.max(age, IN), Math.max(0.01, pop));
            }

            pct(c, t);
        }

        if (isGem)
        {
            gemTiles(c, age, time);
        }

        c.restore();
    };

    Object.assign(window.drawBonus, { IN, HOLD, OUT, TOTAL, GEM });

    // ---------- звуки ----------
    const { noise, tone, now } = SND.kit;
    const note = (t, f, d = 0.3, v = 0.12, type = 'triangle') => tone(t, d, type, f, f, v);

    window.BSND = {
        whirl (t = now())
        {
            noise(t, 0.85, 'bandpass', 300, 1900, 2.2, [ [ 0.35, 0.5 ] ]);
            [ 0, 1, 2, 3, 4, 5 ].forEach((i) => tone(t + i * 0.12, 0.12, 'triangle', 330 + i * 90, 520 + i * 110, 0.07));
        },
        sub () { const t = now(); this.whirl(t); [ 0.95, 1.6 ].forEach((d) => tone(t + d, 0.5, 'sine', 940, 900, 0.14)); for (let i = 0; i < 8; i++) tone(t + 1.1 + i * 0.16, 0.07, 'sine', 300 + (i % 3) * 120, 640 + (i % 3) * 120, 0.09); },
        igloo () { const t = now(); this.whirl(t); for (let i = 0; i < 5; i++) noise(t + 0.5 + i * 0.09, 0.06, 'lowpass', 1400, 500, 1, [ [ 0.005, 0.5 ] ]); [ 1047, 1319, 1568 ].forEach((f, i) => note(t + 1.05 + i * 0.1, f, 0.6, 0.07, 'sine')); },
        heli () { const t = now(); for (let i = 0; i < 34; i++) noise(t + i * 0.085, 0.06, 'lowpass', 420, 160, 1, [ [ 0.01, 0.5 * Math.min(1, i / 8, (34 - i) / 8) ] ]); },
        vacuum () { const t = now(); noise(t + 0.6, 3.2, 'bandpass', 700, 1250, 1.4, [ [ 0.5, 0.28 ], [ 2.7, 0.28 ] ]); tone(t + 0.6, 3.2, 'sawtooth', 120, 190, 0.035); },
        alien () { const t = now(); tone(t, 0.8, 'sine', 420, 1100, 0.09); tone(t + 0.9, 0.5, 'sine', 2400, 500, 0.12); noise(t + 0.9, 0.08, 'highpass', 4000, 6000, 1, [ [ 0.004, 0.4 ] ]); },
        dog () { const t = now(); [ 0.35, 0.6 ].forEach((d) => { tone(t + d, 0.1, 'sawtooth', 520, 260, 0.1); noise(t + d, 0.07, 'bandpass', 1200, 700, 1, [ [ 0.01, 0.3 ] ]); }); noise(t + 1.05, 3.3, 'highpass', 3200, 5200, 0.7, [ [ 0.3, 0.2 ], [ 2.8, 0.16 ] ]); },
        gem () { const t = now(); [ 523, 659, 784, 988, 1175, 1568 ].forEach((f, i) => note(t + 0.25 + i * 0.09, f, 0.5, 0.1)); for (let i = 0; i < 12; i++) note(t + 0.8 + i * 0.1, 1200 + i * 90, 0.12, 0.04, 'sine'); }
    };
})();
