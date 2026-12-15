// ===== Б · Магазин: комната =====
{
    const room = art(390, 844, (c) =>
    {
        const g = c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#FFC98F'); g.addColorStop(1, '#FFE1B8'); c.fillStyle = g; c.fillRect(0, 0, 390, 844);
        c.fillStyle = 'rgba(255,255,255,.2)'; for (let x = 8; x < 390; x += 52) c.fillRect(x, 0, 25, 540);
        c.fillStyle = '#C9803F'; c.fillRect(0, 540, 390, 304);
        c.strokeStyle = 'rgba(105,55,18,.35)'; c.lineWidth = 3;
        for (let i = 0; i < 6; i++) { const y = 560 + i * i * 6 + i * 20; c.beginPath(); c.moveTo(0, y); c.lineTo(390, y); c.stroke(); }
        jb(c, -10, 530, 410, 15, 4, M_.cream, 4);
        // Окно на остров.
        jb(c, 20, 172, 144, 150, 24, M_.cream, 7);
        c.save(); rr(c, 32, 184, 120, 124, 14); c.clip();
        c.fillStyle = '#9FE4FF'; c.fillRect(30, 180, 130, 140); c.fillStyle = '#FFF6C4'; c.beginPath(); c.arc(128, 208, 14, 0, TAU); c.fill();
        c.fillStyle = '#2FB5E8'; c.fillRect(30, 266, 130, 50); item(c, 'boat', 84, 280, .75); c.restore();
        jb(c, 88, 182, 8, 128, 3, M_.cream, 0);
    });
    const { p, say, pay } = phone('b', 'shop', '<b>Магазин.</b> Вещи стоят прямо в комнате. Бледный силуэт показывает, что сюда встанет: нажал — купил. Когда комната готова, откроется следующая.', room);
    const head = el(p, 'card', '<div class="h" style="font-size:20px">Домик Лапкинса</div><div class="s" style="margin-top:3px;font-size:15px"></div>', 'left:14px;top:74px;width:214px;height:66px;padding:8px 14px;z-index:6;border-radius:20px');
    const things = [
        [ 'Ковёр', 10, 54, 604, 282, 110, 1, (c) => { K.paint(c, K.ellPts(0, 0, 138, 46), M_.vio, { th: 6, nogloss: true }); K.paint(c, K.ellPts(0, 0, 106, 33), M_.cream, { th: 0, nogloss: true }); K.paint(c, K.ellPts(0, 0, 72, 21), M_.vio, { th: 0, nogloss: true }); } ],
        [ 'Огоньки', 10, 176, 150, 206, 60, 2, (c) => { K.tube(c, K.qPts([ -100, 0 ], [ 0, 52 ], [ 100, 0 ], 20), 4, mat('#14695A', '#3BDDB0', '#0B2E33')); for (let i = 0; i < 7; i++) { const t = (i + .5) / 7; K.paint(c, K.ellPts(-100 + 200 * t, 104 * t * (1 - t) + 11, 9, 12), [ M_.red, M_.gold, M_.mint, M_.blue ][i % 4], { th: 2 }); } } ],
        [ 'Полка', 15, 196, 234, 178, 100, 2, (c) => { jb(c, -84, 0, 168, 14, 6, M_.wood, 5); item(c, 'bucket', -58, 0, .62); item(c, 'planetToy', -6, 0, .72); jb(c, 36, -48, 14, 48, 3, M_.red, 0); jb(c, 51, -54, 15, 54, 3, M_.blue, 0); jb(c, 67, -42, 12, 42, 3, M_.green, 0); } ],
        [ 'Кресло', 25, 10, 408, 148, 160, 2, (c) => { jb(c, -58, -120, 116, 112, 34, M_.red, 7); jb(c, -44, -56, 88, 42, 16, mat('#FF8492', '#FFC5CC', '#C42446'), 5); jb(c, -72, -70, 32, 68, 15, M_.red, 7); jb(c, 40, -70, 32, 68, 15, M_.red, 7); } ],
        [ 'Лампа', 15, 306, 372, 78, 190, 2, (c) => { jb(c, -5, -120, 10, 120, 4, M_.gold, 0); K.paint(c, K.ellPts(0, 0, 32, 10), M_.gold); K.paint(c, [ [ -24, -170 ], [ 24, -170 ], [ 42, -112 ], [ -42, -112 ] ], M_.mint, { th: 5 }); } ],
        [ 'Пальма', 20, 292, 566, 90, 128, 5, (c) => item(c, 'palm', 0, 0, 2) ]
    ];
    let own = 0;
    const upd = () => head.lastChild.textContent = own === 6 ? 'Комната готова!' : `Уют: ${own} из 6`;
    things.forEach(([ n, pr, x, y, w, h, z, fn ], i) =>
    {
        const b = el(p, '!abs', '', `left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${z}`);
        b.setAttribute('aria-label', n);
        let have = false;
        const draw = () =>
        {
            b.innerHTML = '';
            const a = fitted(w, h, fn, have ? null : '#7A3F14'); a.style.opacity = have ? 1 : .26; b.append(a);
            if (!have) el(b, 'abs', price(pr), `left:0;right:0;top:${h / 2 - 12}px;text-align:center;animation:pulse 2s infinite`);
        };
        const set = () => { have = true; own++; draw(); upd(); };
        draw(); if (i === 0 || i === 2) set();
        b.onclick = () => { if (have) return say(n); if (pay(pr)) { set(); b.classList.add('pop'); say(`${n} на месте!`); } };
    });
    put(p, art(190, 226, (c) => bear(c, 'pirate', 'saved', 95, 210, .98)), 'left:122px;top:440px;z-index:4;pointer-events:none');
}

// ===== Б · Таланты: школа спасателей =====
{
    const { p } = phone('b', 'talents', '<b>Таланты.</b> Значки за умение, а не за покупку. Силы не дают, поэтому игра остаётся честной. Часть значков можно заслужить только в режиме «Смело».', rays('#CBEBB0', '#A9DA8C'));
    title(p, 'Школа спасателей', 88, 31);
    put(p, art(150, 160, (c) => bear(c, 'scout', 'saved', 75, 152, .74)), 'left:6px;top:130px');
    const det = el(p, 'card', '', 'left:156px;right:16px;top:150px;height:122px;padding:13px 14px;border-radius:22px');
    put(p, art(366, 434, (c) =>
    {
        K.paint(c, K.rrPts(5, 5, 356, 412, 28), mat('#2E8B57', '#57B67F', '#14532F'), { th: 8, nogloss: true });
        c.strokeStyle = '#FFE7A0'; c.lineWidth = 2.5; c.setLineDash([ 9, 7 ]); rr(c, 16, 16, 334, 388, 20); c.stroke();
    }), 'left:12px;top:300px');
    const B = [
        [ 'Спокойная лапа', 'Пройти 10 уровней на три звезды', 10, 10, 'blue', (c) => G.drawPaw(c, 0, 2, .46, {}) ],
        [ 'Громовержец', '20 раз применить молнию', 20, 20, 'gold', (c) => { c.scale(.85, .85); K.paint(c, BOLT, M_.vio, { th: 2, nogloss: true }); } ],
        [ 'Друг акулы', 'Закончить главу «Вода»', 5, 5, 'mint', (c) => K.paint(c, K.smooth([ [ -22, 16 ], [ -10, -6 ], [ 10, -24 ], [ 9, -2 ], [ 20, 16 ], [ 0, 18 ] ]), M_.blue, { th: 2, nogloss: true }) ],
        [ 'Каскад', 'Собрать цепочку из пяти шагов', 3, 5, 'red', (c) => [ 0, 1, 3 ].forEach((q, i) => tile(c, q, -14 + i * 14, 13 - i * 13, 26)) ],
        [ 'Храбрец', '15 побед в режиме «Смело»', 4, 15, 'vio', (c) => K.paint(c, K.heartPts(0, 2, 42, 40), M_.red, { th: 3 }) ],
        [ 'Миротворец', 'Прогнать 10 хулиганов', 2, 10, 'green', (c) => K.paint(c, K.starPts(0, 1, 25, 12, 0, 5), M_.gold, { th: 3, nogloss: true }) ]
    ];
    let on;
    B.forEach(([ n, d, v, m, M, f ], i) =>
    {
        const done = v >= m;
        const b = el(p, '!abs', '', `left:${24 + i % 3 * 116}px;top:${336 + (i / 3 | 0) * 182}px;width:110px;height:176px;color:#fff`);
        const a = put(b, art(96, 100, (c) =>
        {
            c.translate(48, 48); K.paint(c, K.starPts(0, 0, 45, 40, 0, 14), done ? M_[M] : M_.grey, { th: 5, nogloss: true });
            c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.setLineDash([ 4, 4 ]); c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.stroke(); c.setLineDash([]);
            c.globalAlpha = done ? 1 : .6; f(c);
        }), 'left:7px;top:0;transition:.2s');
        el(b, 'abs', n, 'left:0;right:0;top:106px;font-weight:800;font-size:14px;line-height:1.15;text-align:center');
        if (!done) el(b, 'abs', `<div style="height:100%;width:${v / m * 100}%;background:#FFC93A;border-radius:6px"></div>`, 'left:14px;right:14px;top:146px;height:11px;border-radius:6px;background:#0B3A20');
        b.onclick = () =>
        {
            if (on) on.style.scale = 1;
            on = a; a.style.scale = 1.12;
            det.innerHTML = `<div class="h">${n}</div><p style="margin-top:5px;font-size:15px;line-height:1.3;font-weight:600">${d}</p><p style="margin-top:5px;font-weight:800;color:${done ? '#14695A' : '#8A4B00'}">${done ? 'Получен!' : `${v} из ${m}`}</p>`;
        };
        if (i === 4) b.click();
    });
}

// ===== Б · Общение: почта =====
{
    const { p, say } = phone('b', 'social', '<b>Общение.</b> После каждой главы приходит письмо от её героев. Работает сразу, даже если друзей в игре нет. Живому другу можно послать открытку.', rays('#CFE9FF', '#A9D5F8'));
    title(p, 'Почта', 88);
    put(p, art(124, 152, (c) =>
    {
        jb(c, 52, 70, 17, 78, 4, M_.wood, 4); K.paint(c, K.rrPts(8, 22, 106, 66, 30), M_.red, { th: 8 });
        jb(c, 26, 52, 52, 9, 4, mat('#7C1230', '#7C1230', '#5A0A20'), 0); jb(c, 98, 2, 7, 44, 3, M_.gold, 0); jb(c, 98, 2, 21, 17, 4, M_.gold, 3);
    }), 'left:20px;top:140px');
    el(p, 'card', '<div class="h">Вам письмо!</div><p style="font-weight:600;line-height:1.3;margin-top:5px">Пришло после главы «Космос»</p>', 'left:156px;right:18px;top:160px;height:96px;padding:13px 14px;border-radius:22px');
    const L = [
        [ 'Пришелец', 'air', 'Бип! Спасибо, что заклеил окно. Мой носок нашёлся на Сатурне. Прилетай на чай!', 1 ],
        [ 'Вертолётчик', 'vines', 'Видел, как ты летел над ущельем. Красиво! Лиану я починил, проверь при случае.' ],
        [ 'Хозяйка иглу', 'snow', 'Костёр ещё тёплый. Я оставила тебе шарф, он на ёлке.' ],
        [ 'Пёсик', 'lava', 'Гав. Гав-гав! Вулкан потушил, за палочкой сбегал. Когда играть?' ]
    ];
    L.forEach(([ n, w, t, nw ], i) =>
    {
        const b = el(p, '!card', '', `left:18px;right:18px;top:${304 + i * 90}px;height:74px;border-radius:20px;text-align:left;z-index:2`);
        const st = el(b, 'abs', '', `left:10px;top:6px;width:56px;height:56px;border-radius:12px;background:${G.MAT[w].b};overflow:hidden;border:2px dashed #7A93A0`);
        put(st, helper(w, 46, 46), 'left:3px;top:3px');
        el(b, 'h abs', n, 'left:80px;top:11px');
        el(b, 'abs', t, 'left:80px;right:14px;top:36px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px;font-weight:500');
        if (nw) el(b, 'abs', 'Новое', 'right:12px;top:10px;background:#C42446;color:#fff;border-radius:10px;padding:2px 9px;font-weight:800;font-size:13px');
        b.onclick = () =>
        {
            const o = el(p, 'abs', '', 'inset:0;background:rgba(11,46,51,.72);z-index:15');
            const k = el(o, 'card pop', `<div style="height:190px"></div><div class="h" style="font-size:24px">${n} пишет</div><p style="font-size:18px;line-height:1.45;margin-top:10px">${t}</p>`, 'left:24px;right:24px;top:140px;height:470px;padding:22px');
            put(k, helper(w, 200, 170), 'left:68px;top:18px');
            el(k, '!jel go abs', 'Ответить обнимашкой', 'left:24px;right:24px;bottom:24px;height:54px').onclick = () => { o.remove(); say('Обнимашка отправлена!'); };
            o.onclick = (e) => { if (e.target === o) o.remove(); };
        };
    });
    el(p, '!jel go abs', 'Открытка другу', 'left:50px;right:80px;top:680px;height:46px;font-size:18px').onclick = () => say('Здесь откроется меню «Поделиться» телефона');
}
