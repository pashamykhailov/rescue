/* Экраны победы/проигрыша (3 направления) и компактная плашка «Собирай» (3 варианта). Телефон 360×740. */
(function ()
{
    const { TAU, lerp, lin, rad, rr, hexA, rng } = S;
    const PW = 360, PH = 740;
    const INK = '#0B2E33';
    const HEAVY = '"Segoe UI Black","Arial Black",system-ui,sans-serif';
    const HAND = '"Segoe Print","Comic Sans MS","Bradley Hand","Marker Felt",cursive';
    const TOY = [ '#FF4D6D', '#FFB13B', '#3BDDB0', '#3B9BFF', '#B36BFF', '#FFD23A' ];

    /** Мир: цвета, тексты. Тексты — шуточные, у каждого мира свои. */
    const WM = {
        water: { level: 3, c: '#22B8E0', dark: '#0B5E86', light: '#BFF3FF', acc: '#FFD23A', bg: [ '#2FC6E8', '#24B4D8' ],
            win: 'Спасён у острова!', winSub: 'Акула уплыла ни с чем', lose: 'Круг сдулся!', loseSub: 'Буль-буль… ещё разок?',
            hello: 'Привет с острова!', oops: 'На память: буль!', stamp: 'ОСТРОВ' },
        lava: { level: 8, c: '#FF8A2A', dark: '#2A0B1E', light: '#FFD39A', acc: '#FF5A2A', bg: [ '#4A1B38', '#3A1530' ],
            win: 'Лава остыла!', winSub: 'Ведро воды — и готово', lose: 'Подкоптился!', loseSub: 'Кхе-кхе… ещё разок?',
            hello: 'Привет с вулкана!', oops: 'На память: копчёный', stamp: 'ВУЛКАН' },
        sand: { level: 12, c: '#E8A94E', dark: '#6E3A10', light: '#FFE3A1', acc: '#1E9C7A', bg: [ '#F2C177', '#E8B067' ],
            win: 'Выкопался!', winSub: 'И нашёл золотую лапку', lose: 'Засыпало!', loseSub: 'Песок в ушах… ещё разок?',
            hello: 'Привет из храма!', oops: 'На память: тьфу-тьфу', stamp: 'ХРАМ' },
        snow: { level: 17, c: '#5AA8E8', dark: '#1A3E6E', light: '#E6F3FF', acc: '#FF6A5C', bg: [ '#8CC6F2', '#7CB8EA' ],
            win: 'Тепло и уютно!', winSub: 'Метель стихла, костёр горит', lose: 'Замёрз!', loseSub: 'Бррр… ещё разок?',
            hello: 'Привет с гор!', oops: 'На память: бррр', stamp: 'ГОРЫ' },
        vines: { level: 22, c: '#3BB86A', dark: '#124A26', light: '#D9F7C8', acc: '#FFB13B', bg: [ '#6FD06A', '#5FC45C' ],
            win: 'Перелетел!', winSub: 'Ущелье позади, флажок наш', lose: 'Плюх в реку!', loseSub: 'Лиана порвалась… ещё разок?',
            hello: 'Привет из джунглей!', oops: 'На память: плюх!', stamp: 'ДЖУНГЛИ' },
        air: { level: 27, c: '#7A6AD0', dark: '#2B2370', light: '#EFE9FF', acc: '#FFD86B', bg: [ '#9E8BF0', '#8F7BE6' ],
            win: 'Окно заклеено!', winSub: 'Воздуха — полная ракета', lose: 'Скотч кончился!', loseSub: 'Ммм!.. ещё разок?',
            hello: 'Привет с орбиты!', oops: 'На память: ммм!', stamp: 'КОСМОС' }
    };

    // ---------- общие элементы интерфейса ----------

    function toyText (c, text, x, y, size, opts = {})
    {
        c.save();
        c.font = `900 ${size}px ${HEAVY}`;
        c.textBaseline = 'middle';
        const w = c.measureText(text).width + [ ...text ].length * (opts.gap ?? size * 0.05);
        let cx = x - w / 2;
        let k = 0;

        for (const ch of text)
        {
            const cw = c.measureText(ch).width;

            if (ch !== ' ')
            {
                c.save();
                c.translate(cx + cw / 2, y + (k % 2 ? 2 : -2));
                c.rotate((k % 2 ? 1 : -1) * 0.05);
                c.lineJoin = 'round';
                c.lineWidth = size * 0.2;
                c.strokeStyle = opts.outline || INK;
                c.textAlign = 'center';
                c.strokeText(ch, 0, 3);
                c.strokeText(ch, 0, 0);
                c.fillStyle = (opts.cols || TOY)[k % (opts.cols || TOY).length];
                c.fillText(ch, 0, 0);
                c.fillStyle = 'rgba(255,255,255,.35)';
                c.fillText(ch, 0, -size * 0.06);
                c.fillStyle = (opts.cols || TOY)[k % (opts.cols || TOY).length];
                c.fillText(ch, 0, size * 0.02);
                c.restore();
                k++;
            }

            cx += cw + (opts.gap ?? size * 0.05);
        }

        c.restore();
    }

    function label (c, text, x, y, size, col = INK, font = HEAVY, align = 'center')
    {
        c.font = `900 ${size}px ${font}`;
        c.textAlign = align;
        c.textBaseline = 'middle';
        c.fillStyle = col;
        c.fillText(text, x, y);
    }

    function jellyBtn (c, x, y, w, h, text, face, dark, size = 24, ink = INK)
    {
        c.fillStyle = dark;
        rr(c, x - w / 2, y - h / 2 + 5, w, h, h / 2);
        c.fill();
        c.fillStyle = face;
        rr(c, x - w / 2, y - h / 2, w, h, h / 2);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.4)';
        rr(c, x - w / 2 + 12, y - h / 2 + 5, w - 24, h * 0.28, h * 0.14);
        c.fill();
        label(c, text, x, y + 1, size, ink);
    }

    function starShape (c, x, y, r)
    {
        c.beginPath();

        for (let i = 0; i < 10; i++)
        {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const rr2 = i % 2 ? r * 0.48 : r;
            c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
        }

        c.closePath();
    }

    function stars (c, x, y, r, n, gap, time, empty = 'rgba(11,46,51,.18)')
    {
        for (let i = 0; i < 3; i++)
        {
            const sx = x + (i - 1) * gap;
            const sy = y + (i === 1 ? -r * 0.35 : 0);
            const pop = i < n ? 1 + Math.max(0, Math.sin(time * 3 - i * 0.7)) * 0.06 : 1;
            c.lineJoin = 'round';
            c.lineWidth = r * 0.28;
            c.strokeStyle = INK;
            starShape(c, sx, sy + 3, r * pop);
            c.stroke();
            starShape(c, sx, sy, r * pop);
            c.stroke();
            c.fillStyle = i < n ? '#FFD23A' : empty;
            c.fill();

            if (i < n)
            {
                c.fillStyle = 'rgba(255,255,255,.55)';
                starShape(c, sx - r * 0.12, sy - r * 0.14, r * 0.42);
                c.fill();
            }
        }
    }

    function pill (c, x, y, w, h, face, text, size, col = INK)
    {
        c.fillStyle = 'rgba(11,46,51,.25)';
        rr(c, x - w / 2, y - h / 2 + 4, w, h, h / 2);
        c.fill();
        c.fillStyle = face;
        rr(c, x - w / 2, y - h / 2, w, h, h / 2);
        c.fill();
        label(c, text, x, y + 1, size, col);
    }

    /** Сцена мира в прямоугольник (sx, sy, sw, sh) кадра: масштаб k, центр кадра — focus. */
    function sceneInto (c, w, state, time, x, y, ww, hh, k, focus)
    {
        const f = focus || SCN[w].focus;
        c.save();
        c.beginPath();
        c.rect(x, y, ww, hh);
        c.clip();
        c.translate(x + ww / 2 - f[0] * k, y + hh / 2 - f[1] * k);
        c.scale(k, k);
        SCN[w][state](c, time);
        c.restore();
    }

    function sceneCircle (c, w, state, time, cx, cy, r, k)
    {
        c.save();
        c.beginPath();
        c.arc(cx, cy, r, 0, TAU);
        c.clip();
        const f = SCN[w].focus;
        c.translate(cx - f[0] * k, cy - f[1] * k);
        c.scale(k, k);
        SCN[w][state](c, time);
        c.restore();
    }

    function stripes (c, a, b, ang = -0.6, step = 34)
    {
        c.fillStyle = a;
        c.fillRect(0, 0, PW, PH);
        c.save();
        c.translate(PW / 2, PH / 2);
        c.rotate(ang);
        c.fillStyle = b;

        for (let x = -PH; x < PH; x += step * 2)
        {
            c.fillRect(x, -PH, step, PH * 2);
        }

        c.restore();
    }

    function buttons (c, m, won, y, opts = {})
    {
        jellyBtn(c, PW / 2, y, 236, 58, won ? 'Дальше' : 'Ещё раз', opts.face || '#3BDDB0', opts.dark || '#159C7A', 26);
        jellyBtn(c, PW / 2, y + 62, 160, 42, 'Карта', opts.face2 || '#FFF3DA', opts.dark2 || '#D9C7A6', 20);
    }

    // ---------- А · Кадр из сцены ----------
    /* Весь верх экрана — финальный кадр мира в полный размер (без рамки-коробки). Снизу «шторка»
       из материала мира (волна, камень, плита с узором, снежный край, доска, обшивка) — на ней итог. */

    const sheetEdge = {
        water (c, y, m, time)
        {
            c.fillStyle = '#FFF3DA';
            c.beginPath();
            c.moveTo(0, PH);
            c.lineTo(0, y);

            for (let x = 0; x <= PW; x += 6)
            {
                c.lineTo(x, y + Math.sin(x * 0.05 + time * 2) * 6);
            }

            c.lineTo(PW, PH);
            c.fill();
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 5;
            c.beginPath();

            for (let x = 0; x <= PW; x += 6)
            {
                c.lineTo(x, y + Math.sin(x * 0.05 + time * 2) * 6);
            }

            c.stroke();
        },
        lava (c, y)
        {
            c.fillStyle = '#3A1530';
            c.beginPath();
            c.moveTo(0, PH);
            const R = rng(4);

            for (let x = 0; x <= PW; x += 24)
            {
                c.lineTo(x, y + R() * 10);
            }

            c.lineTo(PW, PH);
            c.fill();
            c.strokeStyle = '#FF8A2A';
            c.lineWidth = 3;
            c.beginPath();
            const R2 = rng(4);

            for (let x = 0; x <= PW; x += 24)
            {
                c.lineTo(x, y + R2() * 10);
            }

            c.stroke();
        },
        sand (c, y)
        {
            c.fillStyle = '#E3AE7C';
            c.fillRect(0, y, PW, PH - y);
            S.sandKit.fret(c, 0, y, PW, 20, '#FFE3A1', '#1E9C7A');
            c.fillStyle = '#E8B98A';
            c.fillRect(0, y + 20, PW, PH);
        },
        snow (c, y, m, time)
        {
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.moveTo(0, PH);

            for (let x = 0; x <= PW; x += 20)
            {
                c.quadraticCurveTo(x + 10, y - 10 - (x % 40 ? 4 : 0), x + 20, y);
            }

            c.lineTo(PW, PH);
            c.fill();
            c.fillStyle = '#E6F3FF';
            c.fillRect(0, y + 14, PW, PH);
        },
        vines (c, y)
        {
            c.fillStyle = '#B07A4A';
            rr(c, -10, y, PW + 20, PH - y + 20, 18);
            c.fill();
            c.fillStyle = '#C9915A';

            for (let i = 0; i < 9; i++)
            {
                c.fillRect(0, y + 10 + i * 34, PW, 26);
            }

            for (let i = 0; i < 10; i++)
            {
                S.jungleKit.leaf(c, i * 40 + 6, y - 2, 26, Math.PI / 2 + (i % 2 ? 0.6 : -0.5), i % 2 ? '#3BB86A' : '#2E9A55');
            }
        },
        air (c, y)
        {
            c.fillStyle = '#5A4AA8';
            rr(c, -10, y, PW + 20, PH - y + 20, 20);
            c.fill();
            c.fillStyle = '#6E5EC0';
            rr(c, 8, y + 10, PW - 16, PH - y, 16);
            c.fill();
            c.fillStyle = '#C6B8F5';

            for (let x = 20; x < PW; x += 40)
            {
                c.beginPath();
                c.arc(x, y + 18, 3, 0, TAU);
                c.fill();
            }
        }
    };

    function dirA (c, w, won, time)
    {
        const m = WM[w];
        const state = won ? 'win' : 'lose';
        sceneInto(c, w, state, time, 0, 0, PW, 470, 1.22, [ 150, 205 ]);
        pill(c, PW / 2, 34, 136, 36, hexA(m.dark, 0.85), `Уровень ${m.level}`, 17, '#FFFFFF');
        const top = 432;
        sheetEdge[w](c, top, m, time);
        const dark = w === 'lava' || w === 'air';
        const ink = dark ? '#FFF3DA' : INK;
        toyText(c, won ? m.win : m.lose, PW / 2, top + 50, 30);
        label(c, won ? m.winSub : m.loseSub, PW / 2, top + 92, 17, ink, '"Segoe UI",system-ui');

        if (won)
        {
            stars(c, PW / 2, top + 134, 20, 3, 54, time, dark ? 'rgba(255,255,255,.2)' : undefined);
            label(c, 'Осталось 42 с', PW / 2, top + 168, 16, ink);
        }
        else
        {
            label(c, 'Угроза дошла до Лапкинса', PW / 2, top + 140, 15, hexA(dark ? '#FFF3DA' : INK, 0.7));
        }

        buttons(c, m, won, won ? top + 214 : top + 196);
    }

    // ---------- Б · Предмет мира ----------
    /* Итог — на предмете из мира: спасательный круг, базальтовая плита, календарный диск майя, ледяной блок,
       деревянная табличка на лианах, иллюминатор. Внутри — окно в финальный кадр. На проигрыше предмет
       «пострадал» (сдулся, треснул, засыпан, покосился). */

    function lifeRing (c, cx, cy, won, time)
    {
        const R = 142, r = 98;
        const sq = won ? 1 : 0.9;
        c.save();
        c.translate(cx, cy);
        c.scale(1, sq);

        for (let i = 0; i < 8; i++)
        {
            c.fillStyle = i % 2 ? '#FFFFFF' : '#FF4D5E';
            c.beginPath();
            c.arc(0, 0, R, (i / 8) * TAU, ((i + 1) / 8) * TAU);
            c.arc(0, 0, r, ((i + 1) / 8) * TAU, (i / 8) * TAU, true);
            c.fill();
        }

        c.strokeStyle = 'rgba(11,46,51,.25)';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(0, 0, R, 0, TAU);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.55)';
        c.lineWidth = 8;
        c.beginPath();
        c.arc(0, 0, R - 14, -2.6, -1.6);
        c.stroke();
        // Верёвка вокруг.
        c.strokeStyle = '#E8C27A';
        c.lineWidth = 4;
        c.setLineDash([ 14, 8 ]);
        c.beginPath();
        c.arc(0, 0, R + 6, 0, TAU);
        c.stroke();
        c.setLineDash([]);
        c.restore();

        if (!won)
        {
            // Заплатка и «пшшш».
            c.fillStyle = '#FFD86B';
            c.save();
            c.translate(cx + 96, cy - 90);
            c.rotate(0.5);
            rr(c, -18, -10, 36, 20, 4);
            c.fill();
            c.restore();
            label(c, 'пшшш', cx + 130, cy - 128, 14, INK);
        }

        return r;
    }

    function itemFrame (c, w, won, time, cx, cy)
    {
        const st = won ? 'win' : 'lose';

        if (w === 'water')
        {
            const r = lifeRing(c, cx, cy, won, time);
            sceneCircle(c, w, st, time, cx, cy, r, 0.92);
            c.strokeStyle = 'rgba(11,46,51,.3)';
            c.lineWidth = 3;
            c.beginPath();
            c.arc(cx, cy, r, 0, TAU);
            c.stroke();

            return;
        }

        if (w === 'air')
        {
            const R = 148, r = 112;
            c.fillStyle = '#3B2F8A';
            c.beginPath();
            c.arc(cx, cy + 6, R, 0, TAU);
            c.fill();
            c.fillStyle = lin(c, cy - R, cy + R, [ [ 0, '#9C8BDB' ], [ 1, '#5A4AA8' ] ]);
            c.beginPath();
            c.arc(cx, cy, R, 0, TAU);
            c.fill();
            c.fillStyle = '#EFE9FF';

            for (let i = 0; i < 14; i++)
            {
                const a = (i / 14) * TAU;
                c.beginPath();
                c.arc(cx + Math.cos(a) * (R - 18), cy + Math.sin(a) * (R - 18), 5, 0, TAU);
                c.fill();
            }

            sceneCircle(c, w, st, time, cx, cy, r, 1.0);
            c.strokeStyle = 'rgba(255,255,255,.5)';
            c.lineWidth = 8;
            c.beginPath();
            c.arc(cx, cy, r - 12, -2.6, -1.8);
            c.stroke();

            if (!won)
            {
                S.spaceKit.cracks(c, cx - 30, cy - 40, 70, 1, 5);
                S.spaceKit.tape(c, cx - 30, cy - 40, 60, 0.5);
            }

            return;
        }

        if (w === 'sand')
        {
            // Календарный диск майя: каменный круг с кольцом знаков-ступенек.
            const R = 150, r = 100;
            c.fillStyle = '#9A6A3E';
            c.beginPath();
            c.arc(cx, cy + 6, R, 0, TAU);
            c.fill();
            c.fillStyle = '#D9A26A';
            c.beginPath();
            c.arc(cx, cy, R, 0, TAU);
            c.fill();
            c.fillStyle = '#1E9C7A';
            c.beginPath();
            c.arc(cx, cy, R - 12, 0, TAU);
            c.arc(cx, cy, r + 14, 0, TAU, true);
            c.fill();

            for (let i = 0; i < 20; i++)
            {
                const a = (i / 20) * TAU;
                c.save();
                c.translate(cx + Math.cos(a) * (r + 26), cy + Math.sin(a) * (r + 26));
                c.rotate(a + Math.PI / 2);
                c.strokeStyle = '#FFE3A1';
                c.lineWidth = 2.5;
                c.beginPath();
                c.moveTo(-7, 6);
                c.lineTo(-7, -6);
                c.lineTo(5, -6);
                c.lineTo(5, 1);
                c.lineTo(-1, 1);
                c.stroke();
                c.restore();
            }

            sceneCircle(c, w, st, time, cx, cy, r, 0.95);

            if (!won)
            {
                // Песок сыплется на диск сверху.
                S.sandKit.stream(c, cx + 80, cy - R - 20, cy - R + 34, time, 16, 1);
                c.fillStyle = '#F5C46A';
                c.beginPath();
                c.ellipse(cx + 80, cy - R + 32, 40, 12, 0, Math.PI, 0);
                c.fill();
            }

            return;
        }

        if (w === 'lava')
        {
            const ww = 296, hh = 300;
            c.fillStyle = '#1E0A16';
            rr(c, cx - ww / 2, cy - hh / 2 + 8, ww, hh, 26);
            c.fill();
            c.fillStyle = '#3A1530';
            rr(c, cx - ww / 2, cy - hh / 2, ww, hh, 26);
            c.fill();
            if (!won)
            {
                // Плита треснула: светящиеся швы снизу.
                c.strokeStyle = '#FF8A2A';
                c.lineWidth = 3;
                [ -110, -30, 60, 120 ].forEach((dx, i) =>
                {
                    c.beginPath();
                    c.moveTo(cx + dx, cy + hh / 2);
                    c.lineTo(cx + dx + 8, cy + hh / 2 - 10 - i * 2);
                    c.lineTo(cx + dx - 2, cy + hh / 2 - 22);
                    c.stroke();
                });
            }

            // Окно-арка.
            c.save();
            c.beginPath();
            c.moveTo(cx - 108, cy + 128);
            c.lineTo(cx - 108, cy - 30);
            c.arc(cx, cy - 30, 108, Math.PI, 0);
            c.lineTo(cx + 108, cy + 128);
            c.closePath();
            c.clip();
            const f = SCN.lava.focus;
            c.translate(cx - f[0] * 1.05, cy - f[1] * 1.05 + 20);
            c.scale(1.05, 1.05);
            SCN.lava[st](c, time);
            c.restore();
            c.strokeStyle = won ? '#8A8A9A' : '#FF8A2A';
            c.lineWidth = 5;
            c.beginPath();
            c.moveTo(cx - 108, cy + 128);
            c.lineTo(cx - 108, cy - 30);
            c.arc(cx, cy - 30, 108, Math.PI, 0);
            c.lineTo(cx + 108, cy + 128);
            c.closePath();
            c.stroke();

            return;
        }

        if (w === 'snow')
        {
            const ww = 296, hh = 296;
            c.fillStyle = '#8FC6EE';
            rr(c, cx - ww / 2, cy - hh / 2 + 8, ww, hh, 30);
            c.fill();
            c.fillStyle = lin(c, cy - hh / 2, cy + hh / 2, [ [ 0, '#F2FAFF' ], [ 1, '#BFE3FA' ] ]);
            rr(c, cx - ww / 2, cy - hh / 2, ww, hh, 30);
            c.fill();
            c.strokeStyle = 'rgba(255,255,255,.9)';
            c.lineWidth = 6;
            c.beginPath();
            c.moveTo(cx - ww / 2 + 26, cy - hh / 2 + 18);
            c.lineTo(cx - ww / 2 + 90, cy - hh / 2 + 18);
            c.stroke();
            sceneInto(c, w, st, time, cx - 124, cy - 120, 248, 244, 0.95);
            c.strokeStyle = 'rgba(90,168,232,.6)';
            c.lineWidth = 3;
            c.strokeRect(cx - 124, cy - 120, 248, 244);

            // Сосульки снизу.
            for (let i = 0; i < 9; i++)
            {
                const x = cx - ww / 2 + 26 + i * 31;
                const len = 14 + ((i * 7) % 5) * 5;
                c.fillStyle = '#BFE3FA';
                c.beginPath();
                c.moveTo(x - 7, cy + hh / 2 + 4);
                c.lineTo(x + 7, cy + hh / 2 + 4);
                c.lineTo(x, cy + hh / 2 + 4 + len);
                c.fill();
            }

            if (!won)
            {
                c.fillStyle = '#FFFFFF';
                c.beginPath();
                c.moveTo(cx - ww / 2 - 6, cy - hh / 2 + 16);

                for (let x = 0; x <= ww + 12; x += 24)
                {
                    c.quadraticCurveTo(cx - ww / 2 - 6 + x + 12, cy - hh / 2 - 22 - (x % 48 ? 8 : 0), cx - ww / 2 - 6 + x + 24, cy - hh / 2 + 4);
                }

                c.lineTo(cx + ww / 2 + 6, cy - hh / 2 + 16);
                c.fill();
            }

            return;
        }

        // vines: деревянная табличка на двух лианах.
        const ww = 300, hh = 286;
        const tilt = won ? Math.sin(time * 1.3) * 0.02 : 0.07 + Math.sin(time * 1.6) * 0.015;
        c.strokeStyle = '#2E8A4E';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(cx - 110, 0);
        c.lineTo(cx - 110, cy - hh / 2 + 10);

        if (won)
        {
            c.moveTo(cx + 110, 0);
            c.lineTo(cx + 110, cy - hh / 2 + 10);
        }
        else
        {
            c.moveTo(cx + 110, 0);
            c.quadraticCurveTo(cx + 124, 60, cx + 116, 96);
        }

        c.stroke();

        for (let i = 0; i < 6; i++)
        {
            S.jungleKit.leaf(c, cx - 110 + (i % 2 ? 2 : -2), 20 + i * 18, 18, i % 2 ? 0.4 : Math.PI - 0.4, '#3BB86A');
        }

        c.save();
        c.translate(cx - 110, cy - hh / 2 + 10);
        c.rotate(tilt);
        c.translate(110 - ww / 2, 0);
        c.fillStyle = '#6B3E1E';
        rr(c, 0, 8, ww, hh, 18);
        c.fill();
        c.fillStyle = '#B07A4A';
        rr(c, 0, 0, ww, hh, 18);
        c.fill();
        c.fillStyle = '#C9915A';

        for (let i = 0; i < 4; i++)
        {
            c.fillRect(8, 8 + i * 70, ww - 16, 54);
        }

        sceneInto(c, w, st, time, 22, 22, ww - 44, hh - 44, 0.9);
        c.strokeStyle = '#6B3E1E';
        c.lineWidth = 4;
        c.strokeRect(22, 22, ww - 44, hh - 44);
        c.fillStyle = '#5E3410';
        [ [ 12, 12 ], [ ww - 12, 12 ], [ 12, hh - 12 ], [ ww - 12, hh - 12 ] ].forEach(([ x, y ]) =>
        {
            c.beginPath();
            c.arc(x, y, 4, 0, TAU);
            c.fill();
        });
        c.restore();
        S.jungleKit.flower(c, cx + 130, cy + hh / 2 - 6, 7, '#FFB13B');
        S.jungleKit.flower(c, cx - 140, cy + hh / 2 + 10, 6);
    }

    function dirB (c, w, won, time)
    {
        const m = WM[w];
        stripes(c, m.bg[0], m.bg[1]);
        pill(c, PW / 2, 34, 136, 36, hexA(m.dark, 0.9), `Уровень ${m.level}`, 17, '#FFFFFF');
        itemFrame(c, w, won, time, PW / 2, 286);
        toyText(c, won ? m.win : m.lose, PW / 2, 86, 30);
        const dark = w === 'lava';
        const ink = dark ? '#FFF3DA' : INK;
        label(c, won ? m.winSub : m.loseSub, PW / 2, 470, 17, ink, '"Segoe UI",system-ui');

        if (won)
        {
            stars(c, PW / 2, 516, 22, 3, 58, time, 'rgba(255,255,255,.3)');
        }
        else
        {
            label(c, 'Угроза дошла до Лапкинса', PW / 2, 506, 15, hexA(ink, 0.75));
        }

        buttons(c, m, won, 592);
    }

    // ---------- В · Открытка ----------
    /* Итог — фото-открытка «Привет с острова!» на поверхности мира (пляжный песок, камень, карта, вязаный
       плед, листья, обшивка): снимок финального кадра, подпись от руки, почтовая марка мира со штемпелем.
       Проигрыш — «фото на память» с косой подписью и скотчем. */

    const surface = {
        water (c, time)
        {
            c.fillStyle = '#FFE2A8';
            c.fillRect(0, 0, PW, PH);
            const R = rng(2);

            for (let i = 0; i < 90; i++)
            {
                c.fillStyle = hexA('#D9A85A', 0.35);
                c.fillRect(R() * PW, R() * PH, 2, 2);
            }

            // Ракушки и звезда.
            c.fillStyle = '#FF8A7A';
            starShape(c, 44, 640, 18);
            c.fill();
            c.fillStyle = '#FFF3DA';
            c.beginPath();
            c.ellipse(316, 120, 16, 12, 0.4, 0, TAU);
            c.fill();
            c.fillStyle = 'rgba(34,184,224,.5)';
            c.fillRect(0, PH - 60, PW, 60);
        },
        lava (c)
        {
            c.fillStyle = '#2A1020';
            c.fillRect(0, 0, PW, PH);
            const R = rng(5);
            c.strokeStyle = 'rgba(255,138,42,.45)';
            c.lineWidth = 2;

            for (let i = 0; i < 12; i++)
            {
                const x = R() * PW, y = R() * PH;
                c.beginPath();
                c.moveTo(x, y);
                c.lineTo(x + 14 + R() * 10, y + 6 + R() * 10);
                c.lineTo(x + 20 + R() * 16, y + 22 + R() * 10);
                c.lineTo(x + 40 + R() * 20, y + 26 + R() * 14);
                c.stroke();
            }
        },
        sand (c)
        {
            c.fillStyle = '#F2DDB0';
            c.fillRect(0, 0, PW, PH);
            c.strokeStyle = 'rgba(150,100,50,.25)';
            c.lineWidth = 1.5;

            for (let y = 20; y < PH; y += 40)
            {
                c.beginPath();
                c.moveTo(0, y);
                c.lineTo(PW, y);
                c.stroke();
            }

            for (let x = 20; x < PW; x += 40)
            {
                c.beginPath();
                c.moveTo(x, 0);
                c.lineTo(x, PH);
                c.stroke();
            }

            // Пунктир маршрута и крестик.
            c.strokeStyle = '#C43A3A';
            c.lineWidth = 3;
            c.setLineDash([ 8, 8 ]);
            c.beginPath();
            c.moveTo(20, 700);
            c.quadraticCurveTo(160, 600, 320, 660);
            c.stroke();
            c.setLineDash([]);
        },
        snow (c)
        {
            c.fillStyle = '#5AA8E8';
            c.fillRect(0, 0, PW, PH);

            for (let y = 0; y < PH; y += 24)
            {
                for (let x = (y / 24) % 2 * 12; x < PW; x += 24)
                {
                    c.strokeStyle = 'rgba(255,255,255,.35)';
                    c.lineWidth = 3;
                    c.beginPath();
                    c.moveTo(x, y);
                    c.lineTo(x + 6, y + 8);
                    c.lineTo(x + 12, y);
                    c.stroke();
                }
            }
        },
        vines (c)
        {
            c.fillStyle = '#2E9A55';
            c.fillRect(0, 0, PW, PH);
            const R = rng(8);

            for (let i = 0; i < 26; i++)
            {
                S.jungleKit.leaf(c, R() * PW, R() * PH, 50 + R() * 40, R() * TAU, i % 2 ? '#3BB86A' : '#24804A', '#7FD48A');
            }
        },
        air (c, time)
        {
            c.fillStyle = '#5A4AA8';
            c.fillRect(0, 0, PW, PH);
            c.fillStyle = '#6E5EC0';

            for (let y = 0; y < PH; y += 92)
            {
                rr(c, 10, y + 8, PW - 20, 80, 10);
                c.fill();
            }

            c.fillStyle = '#C6B8F5';

            for (let y = 0; y < PH; y += 92)
            {
                for (let x = 22; x < PW; x += 36)
                {
                    c.beginPath();
                    c.arc(x, y + 16, 2.5, 0, TAU);
                    c.fill();
                }
            }
        }
    };

    function stamp (c, w, x, y, rot)
    {
        const m = WM[w];
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        const ww = 74, hh = 88;
        c.fillStyle = 'rgba(0,0,0,.2)';
        c.fillRect(-ww / 2 + 3, -hh / 2 + 4, ww, hh);
        c.fillStyle = '#FFFFFF';
        c.fillRect(-ww / 2 + 3, -hh / 2 + 3, ww - 6, hh - 6);

        // Зубчики: белые полукружья по краю.
        for (let i = 0; i <= 8; i++)
        {
            for (const py of [ -hh / 2 + 3, hh / 2 - 3 ])
            {
                c.beginPath();
                c.arc(-ww / 2 + 3 + i * (ww - 6) / 8, py, 3.4, 0, TAU);
                c.fill();
            }
        }

        for (let i = 0; i <= 10; i++)
        {
            for (const px of [ -ww / 2 + 3, ww / 2 - 3 ])
            {
                c.beginPath();
                c.arc(px, -hh / 2 + 3 + i * (hh - 6) / 10, 3.4, 0, TAU);
                c.fill();
            }
        }

        c.fillStyle = m.c;
        c.fillRect(-ww / 2 + 7, -hh / 2 + 7, ww - 14, hh - 30);
        // Значок мира — маленькая лапка.
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.ellipse(0, -6, 12, 10, 0, 0, TAU);
        c.fill();
        [ [ -11, -22 ], [ -4, -26 ], [ 4, -26 ], [ 11, -22 ] ].forEach(([ dx, dy ]) =>
        {
            c.beginPath();
            c.arc(dx, dy, 4.2, 0, TAU);
            c.fill();
        });
        label(c, m.stamp, 0, hh / 2 - 14, 10, INK);
        c.restore();
    }

    function postmark (c, x, y, col)
    {
        c.strokeStyle = col;
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(x, y, 30, 0, TAU);
        c.stroke();
        c.beginPath();
        c.arc(x, y, 22, 0, TAU);
        c.stroke();

        for (let i = 0; i < 4; i++)
        {
            c.beginPath();

            for (let k = 0; k <= 80; k += 4)
            {
                c.lineTo(x + 34 + k, y - 12 + i * 8 + Math.sin(k * 0.15) * 3);
            }

            c.stroke();
        }

        label(c, '15·12', x, y + 1, 11, col);
    }

    function tapePiece (c, x, y, rot)
    {
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        c.fillStyle = 'rgba(255,240,180,.8)';
        c.fillRect(-30, -11, 60, 22);
        c.restore();
    }

    function dirC (c, w, won, time)
    {
        const m = WM[w];
        surface[w](c, time);
        const dark = w === 'lava' || w === 'air' || w === 'vines' || w === 'snow';
        toyText(c, won ? 'Лапкинс спасён!' : 'Не успели…', PW / 2, 58, 32);
        pill(c, PW / 2, 104, 120, 30, hexA('#FFFFFF', 0.85), `Уровень ${m.level}`, 15);
        const rot = won ? -0.045 : 0.06;
        c.save();
        c.translate(PW / 2, 330);
        c.rotate(rot);
        c.fillStyle = 'rgba(0,0,0,.25)';
        c.fillRect(-138, -168, 280, 344);
        c.fillStyle = '#FFFDF6';
        c.fillRect(-140, -172, 280, 344);
        sceneInto(c, w, won ? 'win' : 'lose', time, -124, -156, 248, 250, 1.0);
        label(c, won ? m.hello : m.oops, 0, 132, 23, INK, HAND);

        if (!won)
        {
            label(c, 'ещё разок!', 64, 158, 15, '#C43A3A', HAND);
        }

        c.restore();
        tapePiece(c, PW / 2 - 120, 168, -0.6);
        tapePiece(c, PW / 2 + 122, 164, 0.6);
        stamp(c, w, PW - 62, 196, 0.12);
        postmark(c, PW - 40, 262, hexA(won ? '#0B2E33' : '#C43A3A', 0.6));

        if (won)
        {
            stars(c, PW / 2, 548, 22, 3, 58, time, 'rgba(255,255,255,.3)');
            pill(c, PW / 2, 590, 150, 30, 'rgba(255,253,246,.92)', 'Осталось 42 с', 15);
        }
        else
        {
            pill(c, PW / 2, 552, 300, 38, 'rgba(255,253,246,.92)', m.loseSub, 16);
        }

        buttons(c, m, won, 640);
    }

    // ---------- плашка «Собирай» ----------
    /* Поверх настоящего кадра игры (старая плашка уже убрана). 0 — как сейчас, 1 — фишка в таймере,
       2 — фишка на колбе, 3 — маленький значок (крупная плашка — только первые 2 с уровня). */

    const imgs = {};

    function img (src)
    {
        if (!imgs[src])
        {
            imgs[src] = new Image();
            imgs[src].src = src;
        }

        return imgs[src];
    }

    function drawChipVariant (c, lvl, variant)
    {
        const a = window.RES_ASSETS;
        const info = a.info[lvl];
        const shot = img(variant === 0 ? a.orig[lvl] : a.game[lvl]);
        const tile = img(a.tile[lvl]);

        if (!shot.complete || !tile.complete)
        {
            return false;
        }

        c.drawImage(shot, 0, 0, 390, 470);

        if (variant === 1)
        {
            // Таймер-плашка с фишкой цели слева.
            const x0 = 178, x1 = 304, y0 = 11, y1 = 59;
            c.fillStyle = '#D9C7A6';
            rr(c, x0, y0 + 4, x1 - x0, y1 - y0, 20);
            c.fill();
            c.fillStyle = '#FFF3DA';
            rr(c, x0, y0, x1 - x0, y1 - y0, 20);
            c.fill();
            c.drawImage(tile, x0 + 8, y0 + 8, 32, 32);
            c.fillStyle = 'rgba(11,46,51,.15)';
            c.fillRect(x0 + 46, y0 + 10, 2, 28);
            label(c, '1:41', x0 + 88, y0 + 25, 25, INK);
        }
        else if (variant === 2)
        {
            const t = info.tag;
            const w = 92, h = t.h + 4;
            const x = t.x + t.w - w + 2, y = t.y - 2;
            c.fillStyle = 'rgba(0,0,0,.25)';
            rr(c, x, y + 3, w, h, h / 2);
            c.fill();
            c.fillStyle = a.tagColor[lvl];
            rr(c, x, y, w, h, h / 2);
            c.fill();
            c.fillStyle = '#FFF3DA';
            c.beginPath();
            c.arc(x + h / 2, y + h / 2, h / 2 - 2, 0, TAU);
            c.fill();
            c.drawImage(tile, x + 4, y + 4, h - 8, h - 8);
            label(c, '42%', x + h + (w - h) / 2 - 2, y + h / 2 + 1, 15, '#FFF3DA');
        }
        else if (variant === 3)
        {
            const x = 22, y = 90, s = 42;
            c.fillStyle = 'rgba(11,46,51,.25)';
            rr(c, x, y + 3, s, s, 14);
            c.fill();
            c.fillStyle = 'rgba(255,243,218,.92)';
            rr(c, x, y, s, s, 14);
            c.fill();
            c.drawImage(tile, x + 6, y + 6, s - 12, s - 12);
        }

        return true;
    }

    window.RES = { PW, PH, WM, dirA, dirB, dirC, drawChipVariant };
})();
