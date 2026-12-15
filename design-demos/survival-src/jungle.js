/* Джунгли: лианы-путы · мухоловка-обнимашка · болото. */
(function ()
{
    const { W, H, F, TAU, lerp, clamp, lin, rad, rr, bear, bearPts, surfPath, strokeSurf, sweat, say, frame, clipRoom, minus, pct, hexA, rng, sparkle } = S;
    const C = { frame: '#2E8A4E', frameDark: '#124A26' };

    function leaf (c, x, y, len, ang, col = '#3BB86A', vein = '#9BE8A8')
    {
        c.save();
        c.translate(x, y);
        c.rotate(ang);
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(len * 0.5, -len * 0.38, len, 0);
        c.quadraticCurveTo(len * 0.5, len * 0.38, 0, 0);
        c.fill();
        c.strokeStyle = vein;
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(len * 0.1, 0);
        c.lineTo(len * 0.85, 0);
        c.stroke();
        c.restore();
    }

    /** Фон: зелёный полумрак, лучи сверху, крупные листья по краям. */
    function jungleBg (c, time)
    {
        c.fillStyle = lin(c, 0, H, [ [ 0, '#BFF0B0' ], [ 0.5, '#7FD48A' ], [ 1, '#3E9E5E' ] ]);
        c.fillRect(0, 0, W, H);
        c.fillStyle = 'rgba(255,255,220,.3)';

        for (let i = 0; i < 3; i++)
        {
            c.beginPath();
            c.moveTo(80 + i * 70, 0);
            c.lineTo(110 + i * 70, 0);
            c.lineTo(60 + i * 90, H);
            c.lineTo(20 + i * 90, H);
            c.fill();
        }

        const R = rng(41);

        for (let i = 0; i < 12; i++)
        {
            const left = i % 2 === 0;
            const y = 30 + R() * 330;
            leaf(c, left ? -10 : W + 10, y, 70 + R() * 40, (left ? 0 : Math.PI) + (R() - 0.5) * 0.8 + Math.sin(time + i) * 0.04, i % 3 ? '#2E9A55' : '#46B86A', '#7FD48A');
        }
    }

    function flower (c, x, y, r, col = '#FF6AA2')
    {
        c.fillStyle = col;

        for (let i = 0; i < 5; i++)
        {
            const a = i / 5 * TAU;
            c.beginPath();
            c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8, 0, TAU);
            c.fill();
        }

        c.fillStyle = '#FFD84A';
        c.beginPath();
        c.arc(x, y, r * 0.6, 0, TAU);
        c.fill();
    }

    // ---------- А · лианы обвивают ----------
    const coils = {
        title: 'Лианы-путы',
        pitch: 'Мишку обвивают живые лианы: виток за витком снизу вверх — лодыжки, коленки, животик, плечи. Мордочка не закрывается никогда. Витки считаются глазами, на лианах распускаются цветы. Похоже на «засыпание», но из стеблей и с цветами.',
        match: 'чик-чик — мишка срезает верхний виток ножницами, листики разлетаются.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.76, bx = 150;
            c.save();
            clipRoom(c);
            jungleBg(c, time);
            c.fillStyle = '#5E3A1E';
            c.fillRect(0, F, W, H - F);
            c.fillStyle = '#3E9E5E';

            for (let x = 0; x < W; x += 12)
            {
                c.beginPath();
                c.moveTo(x, F + 2);
                c.lineTo(x + 6, F - 10 - (x % 5) * 2);
                c.lineTo(x + 12, F + 2);
                c.fill();
            }

            const P = bearPts(F, s);
            const top = t <= 0.6 ? lerp(F, P.chest, t / 0.6) : lerp(P.chest, P.chin + 6, (t - 0.6) / 0.4);
            const reach = top + pulse * 14;
            const n = Math.max(0, Math.floor((F - 4 - reach) / 9) + (t > 0.04 ? 1 : 0));
            const rx = 50 * s;
            // Задние половинки витков.
            const coilY = (i) => F - 6 - i * 9;
            c.lineCap = 'round';

            for (let i = 0; i < n; i++)
            {
                c.strokeStyle = '#1E6E3A';
                c.lineWidth = 7;
                c.beginPath();
                c.ellipse(bx, coilY(i), rx + 6, 7, 0.12, Math.PI, TAU);
                c.stroke();
            }

            bear(c, 'ranger', t >= 0.6 ? 'panic' : 'calm', bx, F, s);
            // Стебли из земли.
            c.strokeStyle = '#2E8A4E';
            c.lineWidth = 8;
            c.beginPath();
            c.moveTo(30, F + 10);
            c.bezierCurveTo(60, F - 20, 80, F - 10, bx - rx, coilY(0));
            c.moveTo(W - 30, F + 10);
            c.bezierCurveTo(W - 60, F - 30, W - 90, F, bx + rx, coilY(0));
            c.stroke();

            // Передние половинки + листья и цветы.
            for (let i = 0; i < n; i++)
            {
                const y = coilY(i);
                c.strokeStyle = '#1E7A3E';
                c.lineWidth = 8;
                c.beginPath();
                c.ellipse(bx, y, rx + 6, 7, 0.12, 0, Math.PI);
                c.stroke();
                c.strokeStyle = '#A8F0B0';
                c.lineWidth = 2.5;
                c.beginPath();
                c.ellipse(bx, y - 1, rx + 4, 6, 0.12, 0.3, Math.PI - 0.3);
                c.stroke();
                leaf(c, bx + (i % 2 ? rx + 4 : -rx - 4), y, 18, i % 2 ? -0.5 : Math.PI + 0.5);

                if (i % 3 === 1)
                {
                    flower(c, bx + (i % 2 ? -18 : 20), y + 6, 4.5, i % 6 === 1 ? '#FF6AA2' : '#FFB13B');
                }
            }

            // Усик на самом верху тянется к мордочке.
            if (n > 0)
            {
                const y = coilY(n - 1);
                c.strokeStyle = '#2E8A4E';
                c.lineWidth = 3;
                c.beginPath();
                c.moveTo(bx + rx, y);
                const wig = Math.sin(time * 2) * 6;
                c.bezierCurveTo(bx + rx + 20, y - 20, bx + rx + 10 + wig, y - 30, bx + rx - 4, y - 24);
                c.stroke();
            }

            if (t > 0.6)
            {
                sweat(c, bx, P.head, s, time);
            }

            if (pulse > 0)
            {
                const y = coilY(n);
                for (let i = 0; i < 6; i++)
                {
                    const u = 1 - pulse;
                    leaf(c, bx - 40 + i * 16 + u * (i - 2.5) * 20, y - u * 50 + u * u * 80, 12, time * 4 + i, '#46B86A');
                }

                say(c, 'чик!', bx + 80, y - 30);
            }

            minus(c, 66, top - 40, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- Б · мухоловка-обнимашка ----------
    const trap = {
        title: 'Мухоловка-обнимашка',
        pitch: 'Мишка стоит в огромном добродушном цветке-мухоловке. Её две половинки с мягкими ресничками медленно смыкаются вокруг него, как ладошки. Угол раскрытия — и есть шкала: в начале широко открыта, к концу видна только мордочка в щёлке.',
        match: 'мишка щекочет её пёрышком — «хи-хи!», половинки разжимаются.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.68, bx = 150, base = F - 6;
            c.save();
            clipRoom(c);
            jungleBg(c, time);
            c.fillStyle = '#5E3A1E';
            c.fillRect(0, F, W, H - F);
            // Стебель и листья растения.
            c.fillStyle = '#2E8A4E';
            c.fillRect(bx - 10, base, 20, H - base);
            leaf(c, bx, F + 8, 80, Math.PI + 0.3, '#2E9A55');
            leaf(c, bx, F + 8, 80, -0.3, '#2E9A55');
            const P = bearPts(base - 6, s);
            // Угол створок: 1.15 рад (широко) → 0.12 (почти закрыта).
            const ang = lerp(1.2, 0.14, t) + pulse * 0.45 + Math.sin(time * 1.5) * 0.03;
            const lobe = (dir, front) =>
            {
                c.save();
                c.translate(bx, base);
                c.rotate(dir * ang);
                const Lh = 190 * s * 1.15, Lw = 70 * s;
                c.fillStyle = front ? '#3BB86A' : '#E8506A';
                c.beginPath();
                c.moveTo(0, 0);
                c.bezierCurveTo(dir * Lw * 1.4, -Lh * 0.2, dir * Lw * 1.3, -Lh, dir * 6, -Lh);
                c.lineTo(0, -Lh);
                c.closePath();
                c.fill();

                if (front)
                {
                    // Розовая внутренняя сторона и реснички.
                    c.fillStyle = '#FF9EC7';
                    c.beginPath();
                    c.moveTo(dir * 4, -10);
                    c.bezierCurveTo(dir * Lw * 1.0, -Lh * 0.25, dir * Lw * 0.9, -Lh * 0.9, dir * 6, -Lh + 8);
                    c.lineTo(dir * 4, -Lh + 8);
                    c.closePath();
                    c.globalAlpha = 0.0;
                    c.fill();
                    c.globalAlpha = 1;
                }

                c.strokeStyle = '#2E8A4E';
                c.lineWidth = 3;
                c.lineCap = 'round';

                for (let i = 1; i < 9; i++)
                {
                    const u = i / 9;
                    const y = -Lh * u;
                    const x = dir * (Math.sin(u * Math.PI) * Lw * 1.05 + 4);
                    c.beginPath();
                    c.moveTo(x * 0.15, y);
                    c.lineTo(-dir * 10, y - 6);
                    c.stroke();
                }

                c.restore();
            };

            lobe(-1, false);
            bear(c, 'botanist', t >= 0.6 ? 'panic' : 'calm', bx, base - 6, s);
            // Передняя створка закрывает мишку снизу до уровня угрозы (визуально — половинки сходятся).
            c.save();
            c.globalAlpha = 1;
            lobe(1, true);
            c.restore();
            // Цветочки на краях.
            flower(c, bx - Math.sin(ang) * 150 * s, base - Math.cos(ang) * 150 * s, 5);
            flower(c, bx + Math.sin(ang) * 150 * s, base - Math.cos(ang) * 150 * s, 5, '#FFB13B');

            if (t > 0.6)
            {
                sweat(c, bx, P.head, s, time);
            }

            if (pulse > 0.3)
            {
                // Пёрышко.
                c.save();
                c.translate(bx + 70, base - 60 + Math.sin(time * 20) * 4);
                c.rotate(-0.7);
                c.fillStyle = '#FFFFFF';
                c.beginPath();
                c.ellipse(0, 0, 6, 18, 0, 0, TAU);
                c.fill();
                c.restore();
                say(c, 'хи-хи!', bx + 90, base - 110);
            }

            minus(c, 60, 150, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    // ---------- В · болото ----------
    const swamp = {
        title: 'Болото засасывает',
        pitch: 'Мишка-скаут висит на лиане над болотом. Зелёная тина поднимается: булькают пузыри, плывут кувшинки, лягушка сидит на листе и смотрит на мишку. Похоже на воду, но густое, медленное и смешное.',
        match: 'мишка подтягивается по лиане выше — «хоп!», с лап капает тина.',
        draw (c, k)
        {
            const { t, time, pulse } = k;
            const s = 0.7, bx = 150;
            c.save();
            clipRoom(c);
            jungleBg(c, time);
            // Мишка висит: лиана сверху, держится лапками.
            const hang = F - 20 - pulse * 30;
            const P = bearPts(hang, s);
            c.strokeStyle = '#2E8A4E';
            c.lineWidth = 6;
            c.beginPath();
            c.moveTo(bx + 4, 0);
            c.quadraticCurveTo(bx + 20, P.top / 2, bx + 30 * s, P.chest - 10);
            c.stroke();
            leaf(c, bx + 10, 60, 22, 0.4);
            leaf(c, bx + 18, 120, 20, Math.PI - 0.4);
            bear(c, 'scout', t >= 0.6 ? 'panic' : 'calm', bx, hang, s, { rot: Math.sin(time * 1.1) * 0.05, pivot: 140 });

            if (t > 0.6)
            {
                sweat(c, bx, P.head, s, time);
            }

            const L = t <= 0.6 ? lerp(F + 10, P.chest, t / 0.6) : lerp(P.chest, P.chin + 4, (t - 0.6) / 0.4);
            const f = (x) => L + Math.sin(x * 0.04 + time * 0.6) * 2.5;
            surfPath(c, f, H);
            c.fillStyle = lin(c, L, H, [ [ 0, '#7DAA3A' ], [ 0.2, '#5E8A2E' ], [ 1, '#3A5A1E' ] ]);
            c.fill();
            strokeSurf(c, f, '#B8D86A', 3);
            // Ряска.
            const R = rng(51);

            for (let i = 0; i < 24; i++)
            {
                const x = R() * W;
                c.fillStyle = '#A8D84A';
                c.beginPath();
                c.ellipse(x + Math.sin(time * 0.4 + i) * 4, f(x) + 3 + R() * 6, 4, 2, 0, 0, TAU);
                c.fill();
            }

            // Пузыри «бульк».
            for (let i = 0; i < 4; i++)
            {
                const u = (time * 0.6 + i * 0.27) % 1;
                const x = 30 + i * 74;
                if (u < 0.7)
                {
                    const r = 3 + u * 10;
                    c.fillStyle = '#8AB84A';
                    c.beginPath();
                    c.arc(x, f(x) - r * 0.5, r, Math.PI, 0);
                    c.fill();
                    c.strokeStyle = '#C8E87A';
                    c.lineWidth = 1.5;
                    c.stroke();
                }
                else
                {
                    c.strokeStyle = hexA('#C8E87A', (1 - u) * 3);
                    c.beginPath();
                    c.ellipse(x, f(x), 14 * u, 4 * u, 0, 0, TAU);
                    c.stroke();
                }
            }

            // Кувшинка с лягушкой.
            const lx = 236, ly = f(236);
            c.fillStyle = '#2E9A55';
            c.beginPath();
            c.ellipse(lx, ly + 2, 30, 9, 0, 0.3, TAU - 0.2);
            c.lineTo(lx, ly + 2);
            c.fill();
            c.fillStyle = '#7FD48A';
            c.beginPath();
            c.ellipse(lx, ly - 8, 13, 10, 0, 0, TAU);
            c.fill();
            [ -6, 6 ].forEach((dx) =>
            {
                c.fillStyle = '#7FD48A';
                c.beginPath();
                c.arc(lx + dx, ly - 17, 5, 0, TAU);
                c.fill();
                c.fillStyle = '#0B2E33';
                c.beginPath();
                c.arc(lx + dx - 1, ly - 17, 2, 0, TAU);
                c.fill();
            });
            flower(c, 60, f(60) - 2, 5, '#FF9EC7');

            if (pulse > 0.4)
            {
                say(c, 'хоп!', bx + 70, P.top);
            }

            minus(c, 70, L - 40, pulse);
            c.restore();
            frame(c, C.frame, C.frameDark);
            pct(c, t);
        }
    };

    S.jungleKit = { leaf, flower, jungleBg };
    WORLDS.jungle = {
        name: 'Джунгли',
        color: '#2E9A55',
        ask: 'Ваша просьба: «с джунглями надо подумать, что можно придумать с лианами или другая механика».',
        concepts: [ coils, trap, swamp ]
    };
})();
