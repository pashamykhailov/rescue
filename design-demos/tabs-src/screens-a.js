// ===== А · Магазин: полки под навесом =====
{
    const { p, say, pay } = phone('a', 'shop', '<b>Магазин.</b> Только красота за звёзды: печати на карту, вид фишек, игрушки. На победу не влияет.');
    put(p, art(390, 112, (c) =>
    {
        for (let i = 0; i < 8; i++)
        {
            const x = i * 49 - 1;
            c.fillStyle = i % 2 ? '#FFF3DA' : '#FF5468';
            c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 49, 0); c.lineTo(x + 49, 78); c.arc(x + 24.5, 78, 24.5, 0, Math.PI); c.closePath(); c.fill();
            c.strokeStyle = '#0B2E33'; c.lineWidth = 3; c.stroke();
        }
    }), 'top:72px;left:0');
    title(p, 'Магазин', 89);
    const skin = (k) => (w, h) => art(w, h, (c) => [ [ 0, 27, 59 ], [ 1, 69, 59 ], [ 3, 48, 24 ] ].forEach(([ col, x, y ]) =>
    {
        tile(c, col, x, y, 45);
        c.save(); rr(c, x - 18, y - 19, 36, 34, 10); c.clip();
        c.fillStyle = 'rgba(255,255,255,.85)';
        if (k === 1) for (let i = 0; i < 34; i++) { const q = i * 2.4, d = 3.4 * Math.sqrt(i + 8); c.beginPath(); c.arc(x + Math.cos(q) * d, y - 2 + Math.sin(q) * d, i % 3 ? 1.2 : 1.8, 0, TAU); c.fill(); }
        if (k === 2) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.6; c.setLineDash([ 5, 3 ]); rr(c, x - 15, y - 17, 30, 29, 8); c.stroke(); c.globalAlpha = .28; c.fillStyle = '#fff'; c.fillRect(x - 20, y - 20, 40, 40); }
        c.restore();
    }));
    const seal = (hue) => (w, h) => { const a = art(w, h, (c) => { c.translate(w / 2, h / 2 + 8); c.scale(.56, .56); G.drawPawStamp(c); }); a.style.filter = `hue-rotate(${hue}deg)`; return a; };
    const T = (k) => (w, h) => toy(k, w, h);
    const rows = [
        [ 'Печати на карту', [ [ 'Мятная', 0, seal(0) ], [ 'Черничная', 15, seal(75) ], [ 'Малиновая', 15, seal(175) ] ] ],
        [ 'Вид фишек', [ [ 'Желе', 0, skin(0) ], [ 'Мармелад', 30, skin(1) ], [ 'Плюш', 30, skin(2) ] ] ],
        [ 'Игрушки на карту', [ [ 'Снеговик', 20, T('snowman') ], [ 'Ракета', 25, T('rocket') ], [ 'Маяк', 40, T('lighthouse') ] ] ]
    ];
    let cur;
    const buy = el(p, '!jel go abs', '', 'left:30px;right:30px;top:680px;height:46px;font-size:19px');
    rows.forEach(([ name, its ], r) =>
    {
        const y = 190 + r * 162;
        el(p, 'h abs', name, `left:22px;top:${y}px`);
        put(p, art(370, 30, (c) => jb(c, 4, 3, 362, 17, 8, M_.wood, 6)), `left:10px;top:${y + 112}px`);
        its.forEach(([ n, pr, draw ], i) =>
        {
            const b = el(p, '!abs', '', `left:${18 + i * 120}px;top:${y + 27}px;width:114px;height:122px;border-radius:20px;z-index:2`);
            const a = draw(96, 82); a.style.margin = '4px auto 0'; a.style.position = 'absolute'; a.style.left = '9px'; a.style.top = '0'; b.append(a);
            const tag = el(b, 'abs', pr ? price(pr) : OWN, 'left:0;right:0;top:94px;text-align:center');
            b.setAttribute('aria-label', n);
            const o = { n, pr, own: !pr };
            b.onclick = () =>
            {
                if (cur) cur.style.background = '';
                cur = b; b.style.background = 'rgba(255,255,255,.75)';
                buy.innerHTML = o.own ? `Взять: ${n}` : `${n} ${price(pr)}`;
                buy.onclick = () =>
                {
                    if (o.own) return say(`${n}: выбрано`);
                    if (!pay(pr)) return;
                    o.own = true; tag.innerHTML = OWN; b.classList.add('pop'); b.click(); say(`Куплено: ${n}`);
                };
            };
            if (n === 'Ракета') b.click();
        });
    });
}

// ===== А · Таланты: лапа с четырьмя приёмами =====
{
    const { p, say } = phone('a', 'talents', '<b>Таланты.</b> Каждый пальчик — другой супер-приём вместо молнии. Выбирается один: он не сильнее, а другой.', rays('#E4D6FF', '#CDB6FA'));
    title(p, 'Супер-лапка', 84);
    const TOE = [ [ 62, 272, -.4 ], [ 145, 208, -.1 ], [ 245, 208, .1 ], [ 328, 272, .4 ] ];
    put(p, art(390, 330, (c) =>
    {
        const V = mat('#A65CFF', '#C796FF', '#5B21B8');
        K.paint(c, K.ellPts(195, 224, 108, 84), V, { th: 10, nogloss: true });
        TOE.forEach(([ x, y, r ]) => K.paint(c, K.ellPts(x, y - 134, 46, 55, r), V, { th: 10, nogloss: true }));
    }), 'left:0;top:134px');
    const SK = [
        { n: 'Молния', d: 'Выбери цвет, и все такие фишки исчезнут.', hit: (g, i) => g[i] === 0 },
        { n: 'Волна', d: 'Смывает два нижних ряда, какие бы фишки там ни были.', hit: (g, i) => i >= 10 },
        { n: 'Стоп-холод', d: 'Угроза замирает на 8 секунд. Поле остаётся как было.', hit: () => false },
        { n: 'Радуга', d: 'Три случайные фишки станут радужными: подходят к любому цвету.', hit: (g, i) => [ 1, 8, 12 ].includes(i), lock: 30 }
    ];
    const icon = (t, s, dim) => art(s, s, (c) =>
    {
        c.scale(s / 60, s / 60); c.globalAlpha = dim ? .5 : 1; c.translate(30, 30);
        if (t === 0) K.paint(c, BOLT, M_.gold, { th: 3, nogloss: true });
        if (t === 1) K.paint(c, K.smooth([ [ -26, 20 ], [ -24, -2 ], [ -8, -22 ], [ 14, -20 ], [ 22, -6 ], [ 12, -4 ], [ 4, -8 ], [ 0, 4 ], [ 10, 12 ], [ 26, 12 ], [ 26, 22 ], [ 0, 24 ] ]), M_.blue, { th: 3, nogloss: true });
        if (t === 2) { c.lineCap = 'round'; for (const [ col, w ] of [ [ '#1A55C4', 9 ], [ '#E9F8FF', 5 ] ]) { c.strokeStyle = col; c.lineWidth = w; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -24); c.moveTo(-7, -20); c.lineTo(0, -13); c.lineTo(7, -20); c.stroke(); c.restore(); } } }
        if (t === 3) [ '#FF5468', '#FFC93A', '#5BCF3A', '#2F8CFF' ].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 6.2; c.beginPath(); c.arc(0, 14, 26 - i * 5.6, Math.PI, 0); c.stroke(); });
    });
    const card = el(p, 'card', '', 'left:16px;right:16px;top:472px;height:184px;padding:16px');
    const mid = el(p, 'abs', '', 'left:150px;top:312px;width:90px;height:90px');
    const go = el(p, '!jel go abs', '', 'left:60px;right:60px;top:682px;height:44px;font-size:18px');
    const g = [ 0, 1, 3, 2, 0, 2, 4, 0, 1, 3, 3, 0, 1, 4, 2, 1, 2, 4, 0, 3 ];
    let sel = 0, view = 0, tm;
    const btn = SK.map((s, i) =>
    {
        const [ x, y ] = TOE[i];
        const b = el(p, '!abs', '', `left:${x - 37}px;top:${y - 44}px;width:74px;height:88px;border-radius:37px`);
        b.setAttribute('aria-label', s.n);
        put(b, icon(i, 54, s.lock), 'left:10px;top:17px');
        if (s.lock) el(b, 'abs', `<span class="price" style="padding:5px 8px">ур. ${s.lock}</span>`, 'left:-6px;right:-6px;bottom:-9px');
        b.onclick = () => show(i);
        return b;
    });
    function show (i)
    {
        view = i; const s = SK[i];
        btn.forEach((b, j) => b.style.background = j === i ? 'rgba(255,255,255,.4)' : 'none');
        card.innerHTML = `<div style="width:150px"><div class="h">${s.n}</div><p style="font-size:15px;line-height:1.35;margin-top:7px;font-weight:600">${s.d}</p></div>`;
        const bd = el(card, 'abs', '', 'right:13px;top:13px;width:158px;height:146px;background:#0F4A50;border-radius:16px;border:3px solid #0B2E33;overflow:hidden');
        const cells = g.map((col, k) => put(bd, art(28, 28, (c) => tile(c, col, 14, 14, 29)), `left:${4 + k % 5 * 29}px;top:${10 + (k / 5 | 0) * 30}px;transition:.35s;border-radius:9px`));
        const ice = el(bd, 'abs', '8 с', 'inset:0;display:grid;place-items:center;background:rgba(160,220,255,.6);font:900 38px var(--heavy);opacity:0;transition:.4s');
        const tick = (on) =>
        {
            if (i === 2) { ice.style.opacity = on ? 1 : 0; return; }
            cells.forEach((a, k) =>
            {
                if (!s.hit(g, k)) return;
                if (i === 3) { a.style.zIndex = on ? 2 : 0; a.style.boxShadow = on ? '0 0 0 2px #fff,0 0 0 4px #FF5468,0 0 0 6px #FFC93A,0 0 0 8px #3BDDB0' : 'none'; return; }
                a.style.opacity = on ? .06 : 1; a.style.scale = on ? .5 : 1;
            });
        };
        clearInterval(tm); let on = true; setTimeout(() => view === i && tick(true), 350); tm = setInterval(() => tick(on = !on), 1500);
        go.className = 'jel abs ' + (s.lock ? 'off' : 'go');
        go.textContent = s.lock ? `После уровня ${s.lock}` : sel === i ? 'Выбрано' : 'Выбрать';
    }
    const centre = () => { mid.innerHTML = ''; mid.append(icon(sel, 90)); mid.classList.remove('pop'); void mid.offsetWidth; mid.classList.add('pop'); };
    centre(); show(0);
    go.onclick = () => { if (SK[view].lock) return say(`Откроется после уровня ${SK[view].lock}`); sel = view; centre(); show(view); };
}

// ===== А · Общение: вызов другу =====
{
    const { p, say } = phone('a', 'social', '<b>Общение.</b> Вызов уходит обычным меню «Поделиться». Друг открывает ссылку и играет такой же уровень. Аккаунт и сервер не нужны: всё нужное лежит в самой ссылке.', rays('#FFD9DD', '#FFBFC7'));
    title(p, 'Общение', 84);
    el(p, 'card', '<div class="h" style="text-align:center;font-size:24px">Вызов другу</div><div style="text-align:center;font-weight:600;margin-top:4px">Кто спокойнее спасёт Лапкинса?</div>', 'left:16px;right:16px;top:142px;height:350px;padding:14px');
    put(p, art(354, 178, (c) =>
    {
        jb(c, 12, 4, 158, 158, 22, M_.mint, 5); jb(c, 184, 4, 158, 158, 22, mat('#FFC2A3', '#FFE3D2', '#C9774E'), 5);
        c.save(); rr(c, 12, 4, 158, 157, 22); c.clip(); bear(c, 'pirate', 'saved', 91, 160, .72); c.restore();
    }), 'left:18px;top:216px;z-index:2');
    put(p, art(158, 157, (c) => { rr(c, 0, 0, 158, 157, 22); c.clip(); bear(c, 'cadet', 'calm', 79, 156, .72); }), 'left:202px;top:220px;z-index:2;filter:brightness(0);opacity:.25');
    el(p, 'abs', '?', 'left:202px;width:158px;top:262px;text-align:center;font:900 68px/1 var(--heavy);color:#fff;z-index:3;-webkit-text-stroke:7px var(--ink);paint-order:stroke fill');
    el(p, 'abs', `Вы ${STAR}${STAR}${STAR}`, 'left:30px;width:158px;top:389px;display:flex;justify-content:center;align-items:center;font-weight:800;z-index:3');
    el(p, 'abs', 'Друг ещё не играл', 'left:202px;width:158px;top:389px;text-align:center;font-weight:700;font-size:15px;z-index:3');
    el(p, '!jel go abs', 'Отправить уровень 23', 'left:40px;right:40px;top:424px;height:46px;font-size:18px;z-index:3').onclick = () => say('Здесь откроется меню «Поделиться» телефона');
    el(p, 'h abs', 'Открытки', 'left:22px;top:518px');
    [ [ 'Я в порядке!', 'pirate', 'saved', '#A8E6F5' ], [ 'Спасай!', 'firefighter', 'panic', '#FFC08A' ], [ 'Обнимаю!', 'ranger', 'saved', '#CDEFB0' ] ].forEach(([ t, o, st, col ], i) =>
    {
        const q = el(p, '!abs', '', `left:${16 + i * 122}px;top:550px;width:114px;height:170px;transform:rotate(${[ -2, 1, 3 ][i]}deg)`);
        q.append(art(114, 170, (c) =>
        {
            rr(c, 2, 2, 110, 164, 14); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#0B2E33'; c.lineWidth = 3; c.stroke();
            c.save(); rr(c, 9, 9, 96, 118, 9); c.clip(); c.fillStyle = col; c.fillRect(0, 0, 114, 130); bear(c, o, st, 57, 124, .5); c.restore();
        }));
        el(q, 'abs', t, 'left:0;right:0;top:135px;text-align:center;font-weight:800;font-size:14px');
        q.onclick = () => say(`Открытка «${t}» готова к отправке`);
    });
}
