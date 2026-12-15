// ===== В · Магазин: альбом наклеек =====
{
    const { p, say, pay } = phone('v', 'shop', '<b>Магазин.</b> Страница на каждый мир. Видно, чего не хватает и сколько стоит, ничего случайного. За полную страницу — золотая рамка мира на карте.');
    title(p, 'Наклейки', 84);
    const W = {
        water: [ 'Вода', [ 'duckPool', 'lighthouse', 'buoy', 'boat', 'starfish' ] ],
        snow: [ 'Мороз', [ 'snowman', 'pine', 'snowballs', 'lantern', 'bucket' ] ],
        air: [ 'Космос', [ 'rocket', 'planetToy', 'stars', 'lantern', 'truck' ] ]
    };
    const PR = [ 5, 10, 10, 15, 15, 25 ];
    const have = { water: [ 0, 1, 2, 4 ], snow: [ 0, 2 ], air: [ 0 ] };
    const page = el(p, 'abs', '', 'left:14px;right:14px;top:194px;height:476px;z-index:2');
    const foot = el(p, 'abs', '', 'left:100px;right:16px;top:690px;text-align:center;font-weight:800;font-size:17px;line-height:1.2');
    const tabs = Object.keys(W).map((w, i) =>
    {
        const b = el(p, '!abs', W[w][0], `left:${28 + i * 112}px;top:146px;width:106px;height:64px;border:3px solid #0B2E33;border-radius:18px 18px 0 0;font:900 17px/1 var(--heavy);padding-bottom:14px;background:${G.MAT[w].a}`);
        b.onclick = () => show(w);
        return [ w, b ];
    });
    const sheet = (w) => art(362, 476, (c) =>
    {
        c.fillStyle = '#0B2E33'; rr(c, 0, 5, 362, 470, 26); c.fill();
        c.save(); rr(c, 2, 2, 358, 462, 24); c.clip(); c.fillStyle = G.MAT[w].a; c.fillRect(0, 0, 362, 470); c.fillStyle = G.MAT[w].b;
        for (let y = 0; y < 3; y++) c.fillRect((y + 1) % 2 * 181, y * 155, 181, 155);
        c.restore(); c.strokeStyle = '#0B2E33'; c.lineWidth = 3; rr(c, 2, 2, 358, 462, 24); c.stroke();
    });
    function show (w, fresh)
    {
        tabs.forEach(([ q, b ]) => { b.style.top = q === w ? '142px' : '154px'; });
        page.innerHTML = ''; page.append(sheet(w));
        for (let i = 0; i < 6; i++)
        {
            const own = have[w].includes(i), sil = own ? null : G.MAT[w].seam;
            const b = el(page, '!abs', '', `left:${8 + i % 2 * 180}px;top:${8 + (i / 2 | 0) * 153}px;width:166px;height:142px`);
            const a = i === 5 ? helper(w, 130, 104, sil) : toy(W[w][1][i], 120, 104, sil);
            put(b, a, `left:${i === 5 ? 18 : 23}px;top:12px;opacity:${own ? 1 : .42}`);
            if (own)
            {
                a.style.filter = 'drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(0 3px 2px rgba(11,46,51,.45))';
                a.style.transform = `rotate(${[ -5, 4, 3, -4, 6, -3 ][i]}deg)`;
            }
            else el(b, 'abs', price(PR[i]), 'left:0;right:0;bottom:0;text-align:center');
            b.setAttribute('aria-label', own ? 'Наклейка приклеена' : 'Купить наклейку');
            if (fresh === i) b.classList.add('pop');
            b.onclick = () => { if (own) return say('Уже в альбоме'); if (pay(PR[i])) { have[w].push(i); show(w, i); say('Шлёп! Приклеили.'); } };
        }
        foot.textContent = have[w].length === 6 ? 'Страница собрана: золотая рамка ваша!' : `До золотой рамки: ${6 - have[w].length}`;
    }
    show('water');
}

// ===== В · Таланты: помощники =====
{
    const { p, say, pay } = phone('v', 'talents', '<b>Таланты.</b> Классическая прокачка: помощник каждого мира держит угрозу дольше. Понятно и затягивает, но игра и так лёгкая, поэтому угрозу придётся ускорять.', rays('#FFE7A8', '#FFD57A'));
    title(p, 'Помощники', 84);
    const H = [ [ 'water', 'Подлодка', 2 ], [ 'lava', 'Пёсик', 1 ], [ 'sand', 'Пылесос', 1 ], [ 'snow', 'Иглу', 0 ], [ 'vines', 'Вертолёт', 0 ], [ 'air', 'Пришелец', 0 ] ];
    H.forEach(([ w, n, lv ], i) =>
    {
        const b = el(p, '!card', '', `left:${14 + i % 2 * 186}px;top:${140 + (i / 2 | 0) * 193}px;width:176px;height:174px;border-radius:22px`);
        const bg = el(b, 'abs', '', `left:0;right:0;top:0;height:100px;border-radius:19px 19px 0 0;background:${G.MAT[w].b}`);
        put(bg, helper(w, 118, 88), 'left:26px;top:8px');
        const t = el(b, 'abs', '', 'left:0;right:0;top:105px');
        const pip = (k) => `<span style="width:20px;height:13px;border-radius:5px;border:2px solid #0B2E33;background:${k < lv ? '#3BDDB0' : '#fff'}"></span>`;
        const draw = () => t.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:0 12px"><span class="h" style="font-size:17px">${n}</span><b style="font-size:15px">${4 + lv} с</b></div><div style="display:flex;align-items:center;gap:5px;padding:7px 12px 0">${[ 0, 1, 2 ].map(pip).join('')}<span style="margin-left:auto">${lv < 3 ? price(10 * (lv + 1)) : '<b>Готов</b>'}</span></div>`;
        draw();
        b.onclick = () =>
        {
            if (lv === 3) return say(`${n}: уже самый сильный`);
            if (!pay(10 * (lv + 1))) return;
            lv++; draw(); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); say(`${n}: угроза стоит ${4 + lv} с`);
        };
    });
}

// ===== В · Общение: снимки =====
{
    const { p, say } = phone('v', 'social', '<b>Общение.</b> После победы в альбом ложится снимок. Можно добавить наклейку и отправить картинку кому угодно через «Поделиться».', rays('#FFD3E0', '#FFB9CD'));
    title(p, 'Снимки', 84);
    const PH = [ [ 'water', 'pirate', 'palm', 2 ], [ 'snow', 'skier', 'pine', 18 ], [ 'vines', 'ranger', 'flowerBush', 21 ], [ 'air', 'cadet', 'rocket', 26 ] ];
    const SKY = { water: [ '#8EDCFF', '#E2F8FF', '#FFE2A0' ], snow: [ '#8FB8EC', '#EAF6FF', '#FFFFFF' ], vines: [ '#A8E6C0', '#EAF8C8', '#79C75A' ], air: [ '#2B2068', '#7A5CD0', '#B9A2F2' ] };
    let cur = 0, deco = 'heart';
    const shot = (c, i, w, h) =>
    {
        const [ wd, o, it ] = PH[i], g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, SKY[wd][0]); g.addColorStop(1, SKY[wd][1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
        if (wd === 'air') { c.fillStyle = '#fff'; for (let k = 0; k < 30; k++) { c.beginPath(); c.arc(k * 67 % w, k * 41 % (h * .7), k % 3 * .6 + .7, 0, TAU); c.fill(); } }
        c.fillStyle = SKY[wd][2]; c.beginPath(); c.ellipse(w / 2, h * 1.06, w * .75, h * .3, 0, 0, TAU); c.fill();
        item(c, it, w * .19, h * .86, w / 130); bear(c, o, 'saved', w * .57, h * .95, w / 245); c.restore();
    };
    const ST = {
        heart: (c) => K.paint(c, K.heartPts(0, 0, 46, 43), M_.red, { th: 4 }),
        star: (c) => K.paint(c, K.starPts(0, 0, 27, 13, 0, 5), M_.gold, { th: 4, nogloss: true }),
        paw: (c) => { c.scale(.45, .45); G.drawPawStamp(c); }
    };
    const main = el(p, 'abs', '', 'left:45px;top:140px;width:300px;height:338px;background:#fff;border:3px solid #0B2E33;border-radius:10px;box-shadow:0 8px 0 rgba(11,46,51,.3);transform:rotate(-2deg)');
    const strip = el(p, 'abs', '', 'left:16px;top:510px;display:flex;gap:11px');
    const dk = el(p, 'abs', '', 'left:16px;top:618px;display:flex;gap:9px');
    const draw = () =>
    {
        main.innerHTML = '';
        put(main, art(270, 262, (c) => shot(c, cur, 270, 262)), 'left:12px;top:12px');
        put(main, art(80, 80, (c) => { c.translate(40, 42); ST[deco](c); }), 'right:0;top:0;transform:rotate(12deg)').classList.add('pop');
        el(main, 'h abs', `Спасён! Уровень ${PH[cur][3]}`, 'left:0;right:0;bottom:17px;text-align:center;font-size:20px');
        [ ...strip.children ].forEach((b, i) => b.style.transform = i === cur ? 'translateY(-7px)' : '');
        [ ...dk.children ].forEach((b) => b.style.background = b.dataset.k === deco ? '#fff' : 'rgba(255,255,255,.35)');
    };
    PH.forEach((_, i) =>
    {
        const b = el(strip, '!', '', 'width:81px;height:88px;background:#fff;border:3px solid #0B2E33;border-radius:8px;padding:4px;transition:.2s');
        b.setAttribute('aria-label', `Снимок ${i + 1}`); b.append(art(67, 74, (c) => shot(c, i, 67, 74))); b.onclick = () => { cur = i; draw(); };
    });
    Object.keys(ST).forEach((k) =>
    {
        const b = el(dk, '!', '', 'width:60px;height:58px;border-radius:18px;border:3px solid #0B2E33'); b.dataset.k = k; b.setAttribute('aria-label', 'Наклейка');
        b.append(art(54, 52, (c) => { c.translate(27, 26); c.scale(.8, .8); ST[k](c); })); b.onclick = () => { deco = k; draw(); };
    });
    el(p, '!jel go abs', 'Отправить', 'right:18px;top:620px;width:138px;height:48px;font-size:18px').onclick = () => say('Здесь откроется меню «Поделиться» телефона');
    draw();
}
