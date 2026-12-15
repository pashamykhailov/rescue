/* Нижнее меню (5 вкладок) — три направления. Телефон 390×844, всё рисуется Canvas 2D; мишка — настоящий рисунок из игры (Bear). */
(function ()
{
    const TAU = Math.PI * 2;
    const PW = 390, PH = 844;
    /** Высота полосы меню (с полосой «домой» 20 px). */
    const BAR = 92;
    const INK = '#0B2E33', CREAM = '#FFF3DA', CREAM_D = '#E2C79C', MINT = '#3BDDB0', MINT_D = '#1BA584';
    const TILE = {
        red: [ '#FF5468', '#C42446', '#FF9AA8' ],
        blue: [ '#2F8CFF', '#1A55C4', '#8CC0FF' ],
        green: [ '#5BCF3A', '#2C8F22', '#A8EE88' ],
        yellow: [ '#FFC93A', '#D4860E', '#FFE7A0' ],
        purple: [ '#A65CFF', '#6A2ED0', '#D4AAFF' ],
        mint: [ MINT, MINT_D, '#9EF3DA' ]
    };
    const FONT = '"Segoe UI Black","Arial Black",system-ui,sans-serif';

    /** Вкладки слева направо (как просил пользователь). */
    const TABS = [
        { id: 'shop', name: 'Магазин', tile: 'yellow' },
        { id: 'hero', name: 'Персонаж', tile: 'mint' },
        { id: 'world', name: 'Мир', tile: 'blue' },
        { id: 'talents', name: 'Таланты', tile: 'purple' },
        { id: 'social', name: 'Общение', tile: 'red' }
    ];

    /** Мир, в котором сейчас игрок (кадр карты — глава 6, космос). */
    const WORLD = { frame: '#3B2F86', frameD: '#241B5E', frameL: '#6556C2', glow: '#B9A8FF', mat: '#E7DEFF' };

    const OUTFITS = [
        [ 'diver', 'pirate', 'astronaut', 'agent', 'superhero' ],
        [ 'firefighter', 'wizard', 'detective', 'rockstar', 'ninja' ],
        [ 'explorer', 'cowboy', 'racer', 'sandboarder', 'tourist' ],
        [ 'skier', 'polar', 'hockey', 'snowman', 'fisher' ],
        [ 'ranger', 'botanist', 'pilot', 'scout', 'bugcatcher' ],
        [ 'cadet', 'alien', 'robot', 'captain', 'mechanic' ]
    ];
    const WORLD_NAMES = [ 'Вода', 'Лава', 'Пустыня', 'Мороз', 'Джунгли', 'Космос' ];
    /** Открыто образов: пройдено 25 уровней → 26 образов. */
    const UNLOCKED = 26;

    // ---------- общие помощники ----------

    function rr (c, x, y, w, h, r)
    {
        r = Math.min(r, w / 2, h / 2);
        c.beginPath();
        c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r);
        c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r);
        c.arcTo(x, y, x + w, y, r);
        c.closePath();
    }

    function star (c, x, y, r, ri = r * 0.45)
    {
        c.beginPath();

        for (let i = 0; i < 10; i++)
        {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const k = i % 2 ? ri : r;
            c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
        }

        c.closePath();
    }

    function text (c, t, x, y, size, col, opt = {})
    {
        c.save();
        c.font = `900 ${size}px ${opt.font || FONT}`;
        c.textAlign = opt.align || 'center';
        c.textBaseline = 'middle';

        if (opt.stroke)
        {
            c.lineJoin = 'round';
            c.lineWidth = opt.strokeW || size * 0.22;
            c.strokeStyle = opt.stroke;
            c.strokeText(t, x, y);
        }

        c.fillStyle = col;
        c.fillText(t, x, y);
        c.restore();
    }

    /** Желейная плашка: контур, толщина, лицо, блик (как кнопки игры). */
    function jellyBox (c, x, y, w, h, r, face, dark, th = 5, outline = 3)
    {
        rr(c, x - outline, y - outline, w + outline * 2, h + th + outline * 2, r + outline);
        c.fillStyle = INK;
        c.fill();
        rr(c, x, y + th, w, h, r);
        c.fillStyle = dark;
        c.fill();
        rr(c, x, y, w, h, r);
        c.fillStyle = face;
        c.fill();
        c.save();
        rr(c, x, y, w, h, r);
        c.clip();
        c.fillStyle = 'rgba(255,255,255,.3)';
        rr(c, x + r * 0.5, y + 4, w - r, Math.max(5, h * 0.18), h * 0.09);
        c.fill();
        c.restore();
    }

    /** Буквы-игрушки: каждая буква своего цвета с контуром (как заголовки игры). */
    function toyText (c, t, x, y, size)
    {
        const cols = [ TILE.red, TILE.blue, TILE.green, TILE.yellow, TILE.purple ];
        c.save();
        c.font = `900 ${size}px ${FONT}`;
        c.textBaseline = 'middle';
        const widths = [ ...t ].map((ch) => c.measureText(ch).width);
        const gap = size * 0.04;
        let cx = x - (widths.reduce((a, b) => a + b, 0) + gap * (t.length - 1)) / 2;
        let k = 0;

        [ ...t ].forEach((ch, i) =>
        {
            if (ch !== ' ')
            {
                const col = cols[k++ % cols.length];
                c.lineJoin = 'round';
                c.lineWidth = size * 0.26;
                c.strokeStyle = INK;
                c.strokeText(ch, cx, y + size * 0.08);
                c.fillStyle = col[1];
                c.fillText(ch, cx, y + size * 0.08);
                c.fillStyle = col[0];
                c.fillText(ch, cx, y);
            }

            cx += widths[i] + gap;
        });
        c.restore();
    }

    function glow (c, x, y, r, col, a = 0.7)
    {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, col.replace('A', a));
        g.addColorStop(1, col.replace('A', 0));
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
    }

    // ---------- значки вкладок (свои, не из референса) ----------

    /** Сумка-корзинка с печатью-лапкой и звездой. */
    function iconShop (c, s)
    {
        c.save();
        c.scale(s, s);
        c.lineJoin = 'round';
        // ручка
        c.lineWidth = 6;
        c.strokeStyle = INK;
        c.beginPath();
        c.arc(0, -8, 11, Math.PI, 0);
        c.stroke();
        c.lineWidth = 3;
        c.strokeStyle = MINT_D;
        c.beginPath();
        c.arc(0, -8, 11, Math.PI, 0);
        c.stroke();
        // сумка
        c.beginPath();
        c.moveTo(-19, -9);
        c.lineTo(19, -9);
        c.lineTo(16, 20);
        c.quadraticCurveTo(0, 24, -16, 20);
        c.closePath();
        c.fillStyle = INK;
        c.lineWidth = 6;
        c.stroke();
        c.fillStyle = TILE.yellow[0];
        c.fill();
        c.fillStyle = TILE.yellow[1];
        c.beginPath();
        c.moveTo(-17, 13);
        c.lineTo(17, 13);
        c.lineTo(16, 20);
        c.quadraticCurveTo(0, 24, -16, 20);
        c.closePath();
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.45)';
        rr(c, -15, -6, 30, 4, 2);
        c.fill();
        // звезда
        star(c, 0, 4, 8.5);
        c.fillStyle = CREAM;
        c.fill();
        c.lineWidth = 2.5;
        c.strokeStyle = INK;
        c.stroke();
        c.restore();
    }

    /** Голова Лапкинса (настоящий рисунок, обрезан кругом). */
    function iconHero (c, s, outfit = 'cadet')
    {
        c.save();
        c.scale(s, s);
        c.beginPath();
        c.arc(0, 2, 24, 0, TAU);
        c.fillStyle = '#CFF7EA';
        c.fill();
        c.save();
        c.clip();
        Bear.draw(c, outfit, 'saved', 0, 60, 0.42);
        c.restore();
        c.lineWidth = 3.5;
        c.strokeStyle = INK;
        c.stroke();
        c.restore();
    }

    /** Мир: кусочек коврика-карты с мятной дорожкой, узлом и флажком. */
    function iconWorld (c, s)
    {
        c.save();
        c.scale(s, s);
        c.rotate(-0.12);
        rr(c, -21, -19, 42, 40, 9);
        c.fillStyle = INK;
        c.lineWidth = 6;
        c.stroke();
        c.fillStyle = '#FFD7B0';
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.45)';
        c.beginPath();
        c.arc(-21, 0, 5, -Math.PI / 2, Math.PI / 2);
        c.fill();
        c.lineCap = 'round';
        c.strokeStyle = MINT_D;
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(-14, 18);
        c.bezierCurveTo(-18, 2, 14, 6, 8, -12);
        c.stroke();
        c.strokeStyle = MINT;
        c.lineWidth = 6;
        c.stroke();
        c.fillStyle = '#FF9A2E';
        c.strokeStyle = INK;
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(-8, 8, 5.5, 0, TAU);
        c.fill();
        c.stroke();
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(8, -12);
        c.lineTo(8, -27);
        c.stroke();
        c.fillStyle = TILE.red[0];
        c.beginPath();
        c.moveTo(8, -27);
        c.lineTo(20, -23);
        c.lineTo(8, -19);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
    }

    /** Таланты: лапка с молнией (супер-приём «Лапка-батарейка»). */
    function iconTalents (c, s)
    {
        c.save();
        c.scale(s, s);
        const pad = (x, y, rx, ry) =>
        {
            c.beginPath();
            c.ellipse(x, y, rx, ry, 0, 0, TAU);
        };
        const pads = [ [ -14, -10, 6, 7.5 ], [ -5, -18, 6, 7.5 ], [ 6, -18, 6, 7.5 ], [ 15, -10, 6, 7.5 ] ];
        c.lineWidth = 6;
        c.strokeStyle = INK;
        pads.forEach((p) => { pad(...p); c.stroke(); });
        pad(0, 6, 15, 13);
        c.stroke();
        c.fillStyle = TILE.purple[0];
        pads.forEach((p) => { pad(...p); c.fill(); });
        pad(0, 6, 15, 13);
        c.fill();
        // молния
        c.beginPath();
        c.moveTo(3, -4);
        c.lineTo(-7, 9);
        c.lineTo(0, 9);
        c.lineTo(-3, 19);
        c.lineTo(8, 4);
        c.lineTo(1, 4);
        c.closePath();
        c.fillStyle = '#FFE27A';
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = INK;
        c.stroke();
        c.restore();
    }

    /** Общение: два мишки-кружка и сердечко в облачке. */
    function iconSocial (c, s)
    {
        c.save();
        c.scale(s, s);
        const head = (x, y, r, col) =>
        {
            c.lineWidth = 5;
            c.strokeStyle = INK;
            [ -1, 1 ].forEach((k) => { c.beginPath(); c.arc(x + k * r * 0.72, y - r * 0.72, r * 0.36, 0, TAU); c.stroke(); c.fillStyle = col; c.fill(); });
            c.beginPath();
            c.arc(x, y, r, 0, TAU);
            c.stroke();
            c.fillStyle = col;
            c.fill();
            c.fillStyle = INK;
            c.beginPath();
            c.arc(x - r * 0.35, y - r * 0.05, r * 0.11, 0, TAU);
            c.arc(x + r * 0.35, y - r * 0.05, r * 0.11, 0, TAU);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,.6)';
            c.beginPath();
            c.ellipse(x, y + r * 0.35, r * 0.38, r * 0.26, 0, 0, TAU);
            c.fill();
        };
        head(9, 8, 12, '#FFB08A');
        head(-8, 4, 14, MINT);
        // облачко с сердцем
        rr(c, 6, -27, 22, 17, 8);
        c.fillStyle = CREAM;
        c.fill();
        c.lineWidth = 2.5;
        c.strokeStyle = INK;
        c.stroke();
        c.fillStyle = TILE.red[0];
        c.beginPath();
        c.moveTo(17, -13);
        c.bezierCurveTo(9, -18, 11, -25, 17, -21);
        c.bezierCurveTo(23, -25, 25, -18, 17, -13);
        c.fill();
        c.restore();
    }

    const ICONS = { shop: iconShop, hero: iconHero, world: iconWorld, talents: iconTalents, social: iconSocial };

    function icon (c, id, x, y, s)
    {
        c.save();
        c.translate(x, y);
        ICONS[id](c, s);
        c.restore();
    }

    // ---------- фон экранов ----------

    function img (src)
    {
        img.cache = img.cache || {};

        if (!img.cache[src])
        {
            const i = new Image();
            i.src = src;
            img.cache[src] = i;
        }

        return img.cache[src];
    }

    /** Звёзды игрока сверху слева (как на карте). */
    function starsPill (c)
    {
        jellyBox(c, 16, 16, 82, 40, 16, CREAM, CREAM_D, 5, 2.5);
        star(c, 38, 36, 12);
        c.fillStyle = '#FFC93A';
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = '#C07A10';
        c.stroke();
        text(c, '75', 72, 37, 22, INK);
    }

    /** Кадр карты из игры (высота PH − BAR + 4: «Играть» над меню). */
    function mapShot (c)
    {
        const m = img(window.TAB_ASSETS.mapSpace);

        if (!m.complete)
        {
            return false;
        }

        c.drawImage(m, 0, 0, PW, (PW / m.width) * m.height);

        return true;
    }

    // ---------- экран «Персонаж» (гардероб образов) ----------

    function wardrobe (c, look)
    {
        const top = 72;
        // Пьедестал и крупный мишка
        look.stage(c, top);
        Bear.draw(c, 'cadet', 'saved', PW / 2, top + 222, 1.02);
        look.namePill(c, top + 250, 'Звёздный кадет');
        // Сетка образов: строка = мир
        const gx = 18, gw = PW - 36, cols = 5;
        const cw = gw / cols;
        let y = top + 300;

        for (let row = 0; row < 6; row++)
        {
            text(c, WORLD_NAMES[row], gx + 4, y + 6, 13, look.label, { align: 'left' });

            for (let i = 0; i < cols; i++)
            {
                const n = row * 5 + i;
                const x = gx + i * cw + cw / 2;
                look.cell(c, x, y + 48, cw - 8, n < UNLOCKED, OUTFITS[row][i] === 'cadet');

                if (n < UNLOCKED)
                {
                    c.save();
                    c.beginPath();
                    rr(c, x - (cw - 8) / 2 + 3, y + 18, cw - 14, 58, 10);
                    c.clip();
                    Bear.draw(c, OUTFITS[row][i], 'calm', x, y + 104, 0.4);
                    c.restore();
                }
                else
                {
                    look.lock(c, x, y + 48);
                }
            }

            y += 96;

            if (y > PH - BAR - 60)
            {
                break;
            }
        }
    }

    // ---------- заглушки «скоро» ----------

    const SOON = {
        shop: { title: 'Магазин', line: 'Скоро здесь появятся наряды', line2: 'и помощники для Лапкинса' },
        talents: { title: 'Таланты', line: 'Прокачивай супер-лапку:', line2: 'откроется на уровне 30' },
        social: { title: 'Общение', line: 'Друзья и команды —', line2: 'совсем скоро!' }
    };

    // ---------- А · Желейная полка ----------

    const A = {
        name: 'А · Желейная полка',
        bar (c, active)
        {
            const top = PH - BAR;
            // Лоток: кремовая желейная полка с контуром и толщиной.
            c.save();
            c.shadowColor = 'rgba(11,46,51,.25)';
            c.shadowBlur = 14;
            c.shadowOffsetY = -2;
            rr(c, -4, top - 3, PW + 8, BAR + 20, 30);
            c.fillStyle = INK;
            c.fill();
            c.restore();
            rr(c, -2, top, PW + 4, BAR + 20, 28);
            c.fillStyle = CREAM;
            c.fill();
            c.fillStyle = 'rgba(255,255,255,.7)';
            rr(c, 30, top + 5, PW - 60, 5, 3);
            c.fill();
            const cw = PW / 5;

            TABS.forEach((t, i) =>
            {
                const x = cw * i + cw / 2;

                if (i === active)
                {
                    return;
                }

                const col = TILE[t.tile];
                jellyBox(c, x - 22, top + 14, 44, 42, 14, col[0], col[1], 4, 2.5);
                icon(c, t.id, x, top + 35, 0.78);
            });

            // Активная — большой желейный кубик выпрыгивает над полкой, свечение и подпись.
            const t = TABS[active];
            const x = cw * active + cw / 2;
            const col = TILE[t.tile];
            glow(c, x, top + 4, 66, 'rgba(255,255,255,A)', 0.9);
            jellyBox(c, x - 34, top - 30, 68, 64, 20, col[0], col[1], 6, 3);
            icon(c, t.id, x, top + 2, 1.18);
            c.save();
            c.font = `900 15px ${FONT}`;
            const w = c.measureText(t.name).width + 20;
            c.restore();
            jellyBox(c, x - w / 2, top + 47, w, 24, 12, INK, '#06191C', 3, 0);
            text(c, t.name, x, top + 59, 15, CREAM);
            // Искорки
            [ [ -40, -26, 4 ], [ 38, -20, 3 ], [ 30, -38, 2.5 ] ].forEach(([ dx, dy, r ]) =>
            {
                star(c, x + dx, top + dy, r * 1.6, r * 0.6);
                c.fillStyle = '#FFFFFF';
                c.fill();
            });
        },
        stage (c, top, plain = false)
        {
            const g = c.createLinearGradient(0, 0, 0, PH);
            g.addColorStop(0, '#CFF7EA');
            g.addColorStop(1, '#9EE8D2');
            c.fillStyle = g;
            c.fillRect(0, 0, PW, PH);
            // лучи
            c.save();
            c.translate(PW / 2, top + 140);
            c.fillStyle = 'rgba(255,255,255,.35)';

            for (let i = 0; i < 14; i++)
            {
                c.rotate(TAU / 14);
                c.beginPath();
                c.moveTo(0, 0);
                c.lineTo(-30, -400);
                c.lineTo(30, -400);
                c.closePath();
                c.fill();
            }

            c.restore();

            if (plain)
            {
                return;
            }

            // пьедестал — желейная шайба
            c.fillStyle = INK;
            c.beginPath();
            c.ellipse(PW / 2, top + 232, 96, 26, 0, 0, TAU);
            c.fill();
            c.fillStyle = MINT_D;
            c.beginPath();
            c.ellipse(PW / 2, top + 230, 93, 23, 0, 0, TAU);
            c.fill();
            c.fillStyle = MINT;
            c.beginPath();
            c.ellipse(PW / 2, top + 222, 93, 20, 0, 0, TAU);
            c.fill();
            toyText(c, 'Лапкинс', PW / 2, top - 8, 34);
        },
        namePill (c, y, t)
        {
            c.save();
            c.font = `900 16px ${FONT}`;
            const w = c.measureText(t).width + 30;
            c.restore();
            jellyBox(c, PW / 2 - w / 2, y, w, 30, 15, CREAM, CREAM_D, 4, 2.5);
            text(c, t, PW / 2, y + 16, 16, INK);
        },
        label: INK,
        cell (c, x, y, w, open, current)
        {
            jellyBox(c, x - w / 2, y - 30, w, 60, 14, open ? CREAM : '#BFE9DC', open ? CREAM_D : '#8CCDB9', 4, current ? 3.5 : 2);

            if (current)
            {
                c.lineWidth = 3;
                c.strokeStyle = MINT_D;
                rr(c, x - w / 2 + 3, y - 27, w - 6, 54, 11);
                c.stroke();
            }
        },
        lock (c, x, y)
        {
            lockIcon(c, x, y, INK, 'rgba(11,46,51,.35)');
        },
        soon (c, id)
        {
            A.stage(c, 260, true);
            const cx = PW / 2, cy = 330;
            jellyBox(c, 36, 150, PW - 72, 380, 34, CREAM, CREAM_D, 8, 3);
            toyText(c, SOON[id].title, cx, 196, 38);
            glow(c, cx, cy, 90, 'rgba(255,255,255,A)', 0.9);
            const col = TILE[TABS.find((t) => t.id === id).tile];
            jellyBox(c, cx - 56, cy - 56, 112, 108, 30, col[0], col[1], 8, 3);
            icon(c, id, cx, cy - 2, 2);
            text(c, SOON[id].line, cx, 440, 17, INK);
            text(c, SOON[id].line2, cx, 466, 17, INK);
            jellyBox(c, cx - 70, 494, 140, 30, 15, INK, '#06191C', 0, 0);
            text(c, 'Скоро', cx, 509, 16, CREAM);
        }
    };

    function lockIcon (c, x, y, col, bg)
    {
        c.fillStyle = bg;
        c.beginPath();
        c.arc(x, y, 17, 0, TAU);
        c.fill();
        c.lineWidth = 3.5;
        c.strokeStyle = col;
        c.beginPath();
        c.arc(x, y - 3, 6, Math.PI, 0);
        c.stroke();
        c.fillStyle = col;
        rr(c, x - 9, y - 3, 18, 13, 3);
        c.fill();
    }

    // ---------- Б · Игрушечный ящик ----------

    const B = {
        name: 'Б · Игрушечный ящик',
        bar (c, active)
        {
            const top = PH - BAR;
            const cw = PW / 5;
            // Ящик цвета мира: кромка, толщина, ячейки.
            c.fillStyle = INK;
            c.fillRect(0, top - 4, PW, BAR + 4);
            c.fillStyle = WORLD.frameD;
            c.fillRect(0, top + 4, PW, BAR);
            c.fillStyle = WORLD.frame;
            c.fillRect(0, top, PW, BAR - 26);
            c.fillStyle = WORLD.frameL;
            c.fillRect(0, top, PW, 4);

            TABS.forEach((t, i) =>
            {
                const x = cw * i + cw / 2;
                const on = i === active;
                // ячейка
                rr(c, x - cw / 2 + 5, top + 10, cw - 10, 50, 14);
                c.fillStyle = on ? '#FFE9B8' : 'rgba(0,0,0,.28)';
                c.fill();

                if (on)
                {
                    const g = c.createLinearGradient(0, top + 10, 0, top + 60);
                    g.addColorStop(0, '#FFF6DE');
                    g.addColorStop(1, '#FFC96B');
                    rr(c, x - cw / 2 + 5, top + 10, cw - 10, 50, 14);
                    c.fillStyle = g;
                    c.fill();
                }

                c.fillStyle = 'rgba(0,0,0,.25)';
                rr(c, x - cw / 2 + 5, top + 10, cw - 10, 6, 3);
                c.fill();

                if (!on)
                {
                    icon(c, t.id, x, top + 36, 0.72);
                }
            });

            // Активная игрушка «вылезает» из ячейки: луч света, крупнее, подпись.
            const t = TABS[active];
            const x = cw * active + cw / 2;
            c.save();
            const beam = c.createLinearGradient(0, top - 70, 0, top + 20);
            beam.addColorStop(0, 'rgba(255,233,184,0)');
            beam.addColorStop(1, 'rgba(255,233,184,.55)');
            c.fillStyle = beam;
            c.beginPath();
            c.moveTo(x - 30, top + 14);
            c.lineTo(x + 30, top + 14);
            c.lineTo(x + 52, top - 70);
            c.lineTo(x - 52, top - 70);
            c.closePath();
            c.fill();
            c.restore();
            c.fillStyle = 'rgba(11,46,51,.25)';
            c.beginPath();
            c.ellipse(x, top + 50, 24, 6, 0, 0, TAU);
            c.fill();
            icon(c, t.id, x, top + 14, 1.25);
            text(c, t.name, x, top + 72, 14, CREAM, { stroke: INK, strokeW: 4 });
        },
        stage (c, top, plain = false)
        {
            // Комната-коробка цвета мира со светом сверху.
            c.fillStyle = WORLD.mat;
            c.fillRect(0, 0, PW, PH);
            c.fillStyle = 'rgba(255,255,255,.45)';

            for (let x = 14; x < PW; x += 56)
            {
                c.fillRect(x, 0, 26, PH);
            }

            const g = c.createRadialGradient(PW / 2, top + 150, 10, PW / 2, top + 150, 200);
            g.addColorStop(0, 'rgba(255,246,222,.95)');
            g.addColorStop(1, 'rgba(255,246,222,0)');
            c.fillStyle = g;
            c.fillRect(0, 0, PW, top + 400);

            if (plain)
            {
                return;
            }

            // полка-подставка
            c.fillStyle = INK;
            rr(c, 70, top + 222, PW - 140, 26, 8);
            c.fill();
            c.fillStyle = WORLD.frameD;
            rr(c, 72, top + 226, PW - 144, 20, 6);
            c.fill();
            c.fillStyle = WORLD.frame;
            rr(c, 72, top + 222, PW - 144, 14, 6);
            c.fill();
            text(c, 'Лапкинс', PW / 2, top - 6, 30, CREAM, { stroke: INK, strokeW: 7 });
        },
        namePill (c, y, t)
        {
            c.save();
            c.font = `900 15px ${FONT}`;
            const w = c.measureText(t).width + 28;
            c.restore();
            rr(c, PW / 2 - w / 2, y, w, 28, 14);
            c.fillStyle = WORLD.frame;
            c.fill();
            c.lineWidth = 2.5;
            c.strokeStyle = INK;
            c.stroke();
            text(c, t, PW / 2, y + 14, 15, CREAM);
        },
        label: WORLD.frameD,
        cell (c, x, y, w, open, current)
        {
            rr(c, x - w / 2, y - 30, w, 62, 12);
            c.fillStyle = INK;
            c.fill();
            rr(c, x - w / 2 + 2.5, y - 27.5, w - 5, 57, 10);
            c.fillStyle = open ? (current ? '#FFE9B8' : '#FFFFFF') : WORLD.frameD;
            c.fill();
            c.fillStyle = 'rgba(0,0,0,.12)';
            rr(c, x - w / 2 + 2.5, y - 27.5, w - 5, 6, 3);
            c.fill();
        },
        lock (c, x, y)
        {
            lockIcon(c, x, y, WORLD.glow, 'rgba(255,255,255,.08)');
        },
        soon (c, id)
        {
            B.stage(c, 180, true);
            const cx = PW / 2;
            text(c, SOON[id].title, cx, 120, 34, CREAM, { stroke: INK, strokeW: 7 });
            // большая ячейка ящика с игрушкой и лучом
            c.fillStyle = INK;
            rr(c, cx - 104, 220, 208, 200, 30);
            c.fill();
            c.fillStyle = WORLD.frame;
            rr(c, cx - 100, 224, 200, 192, 27);
            c.fill();
            const g = c.createLinearGradient(0, 240, 0, 400);
            g.addColorStop(0, '#FFF6DE');
            g.addColorStop(1, '#FFC96B');
            c.fillStyle = g;
            rr(c, cx - 82, 242, 164, 158, 20);
            c.fill();
            icon(c, id, cx, 318, 2.3);
            text(c, SOON[id].line, cx, 470, 17, WORLD.frameD);
            text(c, SOON[id].line2, cx, 496, 17, WORLD.frameD);
            rr(c, cx - 64, 520, 128, 30, 15);
            c.fillStyle = WORLD.frame;
            c.fill();
            text(c, 'Скоро', cx, 535, 16, CREAM);
        }
    };

    // ---------- В · Лапки-печати ----------

    function stampRing (c, x, y, r, face, ring)
    {
        // Фестончатый край печати (как знак-лапка игры).
        c.beginPath();
        const n = 22;

        for (let i = 0; i <= n * 2; i++)
        {
            const a = (i / (n * 2)) * TAU;
            const k = i % 2 ? r : r * 0.9;
            c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
        }

        c.closePath();
        c.fillStyle = INK;
        c.lineJoin = 'round';
        c.lineWidth = 5;
        c.stroke();
        c.fillStyle = ring;
        c.fill();
        c.beginPath();
        c.arc(x, y, r * 0.74, 0, TAU);
        c.fillStyle = face;
        c.fill();
        c.lineWidth = 2.5;
        c.strokeStyle = 'rgba(11,46,51,.35)';
        c.setLineDash([ 3, 4 ]);
        c.beginPath();
        c.arc(x, y, r * 0.82, 0, TAU);
        c.stroke();
        c.setLineDash([]);
    }

    function curvedText (c, t, x, y, r, size, col)
    {
        c.save();
        c.font = `900 ${size}px ${FONT}`;
        c.fillStyle = col;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const total = [ ...t ].reduce((a, ch) => a + c.measureText(ch).width, 0) + (t.length - 1) * 1;
        let a = Math.PI / 2 + total / r / 2;

        for (const ch of t)
        {
            const w = c.measureText(ch).width;
            a -= w / 2 / r;
            c.save();
            c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r);
            c.rotate(a - Math.PI / 2);
            c.fillText(ch, 0, 0);
            c.restore();
            a -= (w / 2 + 1) / r;
        }

        c.restore();
    }

    const C = {
        name: 'В · Лапки-печати',
        bar (c, active)
        {
            const top = PH - BAR;
            const cw = PW / 5;
            const ax = cw * active + cw / 2;
            // Мятная лента-волна с выемкой под активную печать.
            const wave = (dy) =>
            {
                c.beginPath();
                c.moveTo(-4, PH + 10);
                c.lineTo(-4, top + 12 + dy);

                for (let x = 0; x <= PW + 4; x += 4)
                {
                    const dip = Math.exp(-((x - ax) ** 2) / (2 * 34 ** 2)) * 10;
                    c.lineTo(x, top + 12 + dy + Math.sin(x / 22) * 3 - dip);
                }

                c.lineTo(PW + 4, PH + 10);
                c.closePath();
            };
            wave(-4);
            c.fillStyle = INK;
            c.fill();
            wave(4);
            c.fillStyle = MINT_D;
            c.fill();
            wave(0);
            c.fillStyle = MINT;
            c.fill();
            c.fillStyle = MINT_D;
            c.fillRect(0, top + 66, PW, BAR);

            TABS.forEach((t, i) =>
            {
                if (i === active)
                {
                    return;
                }

                const x = cw * i + cw / 2;
                c.beginPath();
                c.arc(x, top + 44, 24, 0, TAU);
                c.fillStyle = INK;
                c.fill();
                c.beginPath();
                c.arc(x, top + 42, 21, 0, TAU);
                c.fillStyle = CREAM;
                c.fill();
                icon(c, t.id, x, top + 42, 0.7);
            });

            // Активная — большая печать над лентой, подпись по дуге снизу.
            const t = TABS[active];
            glow(c, ax, top + 6, 70, 'rgba(255,255,255,A)', 0.75);
            stampRing(c, ax, top + 10, 44, CREAM, TILE[t.tile][0]);
            icon(c, t.id, ax, top + 6, 1.1);
            curvedText(c, t.name.toUpperCase(), ax, top + 10, 37, 9.5, INK);
        },
        stage (c, top, plain = false)
        {
            // Персиковый коврик-пазл (как карта у воды).
            c.fillStyle = '#FFE1C2';
            c.fillRect(0, 0, PW, PH);
            c.strokeStyle = 'rgba(214,150,100,.35)';
            c.lineWidth = 2;

            for (let y = 0; y < PH; y += 97)
            {
                for (let x = 0; x < PW; x += 97)
                {
                    c.strokeRect(x, y, 97, 97);
                    c.beginPath();
                    c.arc(x + 48, y, 9, 0, Math.PI);
                    c.stroke();
                }
            }

            if (plain)
            {
                return;
            }

            stampRing(c, PW / 2, top + 140, 120, '#FFF8EC', MINT);
            text(c, 'Лапкинс', PW / 2, top - 6, 30, INK);
        },
        namePill (c, y, t)
        {
            c.save();
            c.font = `900 15px ${FONT}`;
            const w = c.measureText(t).width + 28;
            c.restore();
            rr(c, PW / 2 - w / 2, y, w, 28, 14);
            c.fillStyle = INK;
            c.fill();
            text(c, t, PW / 2, y + 14, 15, CREAM);
        },
        label: '#9A5A2E',
        cell (c, x, y, w, open, current)
        {
            stampRing(c, x, y + 2, w / 2 + 1, open ? '#FFF8EC' : '#F3CFAE', current ? MINT : open ? '#FFC93A' : '#E8B48C');
        },
        lock (c, x, y)
        {
            lockIcon(c, x, y + 2, '#9A5A2E', 'rgba(255,255,255,0)');
        },
        soon (c, id)
        {
            C.stage(c, 0, true);
            const cx = PW / 2;
            text(c, SOON[id].title, cx, 112, 34, INK);
            const col = TILE[TABS.find((t) => t.id === id).tile][0];
            glow(c, cx, 320, 150, 'rgba(255,255,255,A)', 0.8);
            stampRing(c, cx, 320, 116, CREAM, col);
            icon(c, id, cx, 312, 2.3);
            curvedText(c, 'СКОРО • СКОРО • СКОРО', cx, 320, 98, 12, INK);
            text(c, SOON[id].line, cx, 486, 17, INK);
            text(c, SOON[id].line2, cx, 512, 17, INK);
        }
    };

    // ---------- телефон ----------

    /** Один экран: dir — направление, tab — индекс активной вкладки. */
    function phone (c, dir, tab)
    {
        c.clearRect(0, 0, PW, PH);
        const id = TABS[tab].id;

        if (id === 'world')
        {
            if (!mapShot(c))
            {
                return false;
            }
        }
        else if (id === 'hero')
        {
            wardrobe(c, dir);
            starsPill(c);
        }
        else
        {
            dir.soon(c, id);
            starsPill(c);
        }

        dir.bar(c, tab);
        // полоса «домой»
        c.fillStyle = 'rgba(11,46,51,.55)';
        rr(c, PW / 2 - 67, PH - 9, 134, 5, 3);
        c.fill();

        return true;
    }

    window.TABBAR = { PW, PH, TABS, DIRS: { A, B, C }, phone };
})();
