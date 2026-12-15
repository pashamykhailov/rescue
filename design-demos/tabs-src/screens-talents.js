// ===== Таланты, круг 3: один «Помощник» вместо шести одинаковых карточек =====
const num = (v) => String(v).replace('.', ',');
// v — значения по уровням 0..4; f — как написать число игроку.
const TAL = {
    long: { n: 'Помогает дольше', v: [ 4, 4.5, 5, 5.5, 6 ], f: (v) => `${num(v)} с`, d: 'Столько секунд помощник держит угрозу на месте.' },
    often: { n: 'Бонусы чаще', v: [ 23, 22, 21, 20, 19 ], f: (v) => `раз в ${v} с`, d: 'В среднем через столько прилетает следующий бонус.' },
    paw: { n: 'Быстрее заряд', v: [ 45, 43, 41, 39, 36 ], f: (v) => `${v} очк.`, d: 'Столько очков нужно собрать, чтобы ударить молнией.' },
    warm: { n: 'Заряд на старте', v: [ 0, 5, 10, 15, 20 ], f: (v) => `${v}%`, d: 'Лапка начинает уровень уже немного заряженной.' },
    slow: { n: 'Угроза медленнее', v: [ 0, 2.5, 5, 7.5, 10 ], f: (v) => v ? `−${num(v)}%` : '0%', d: 'Вода, лава и всё остальное прибывает медленнее.' },
    rain: { n: 'Радуга заряжает', v: [ 0, 5, 10, 15, 20 ], f: (v) => v ? `+${v}%` : '0%', d: 'Собрал радужную фишку, и лапка сразу получает заряд.' }
};
const COST = [ 10, 15, 25, 35 ];
const WORLDS = [ 'water', 'lava', 'sand', 'snow', 'vines', 'air' ];
const STR = { water: 'Подлодка', lava: 'Пёсик', sand: 'Пылесос', snow: 'Иглу', vines: 'Вертолёт', air: 'Пришелец' };
const pipRow = (lv) => `<span style="display:inline-flex;gap:3px">${[ 0, 1, 2, 3 ].map((k) => `<span style="width:13px;height:10px;border-radius:4px;border:2px solid #0B2E33;background:${k < lv ? '#3BDDB0' : '#fff'}"></span>`).join('')}</span>`;
const now = (t, lv) => lv < 4 ? `${t.f(t.v[lv])} <span style="color:#14695A">→ ${t.f(t.v[lv + 1])}</span>` : t.f(t.v[4]);
const pop = (b) => { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };
const TICON = {
    paw: (c) => { K.paint(c, K.ellPts(0, 0, 45, 45), M_.gold, { th: 6 }); G.drawPaw(c, 0, 2, .62, {}); },
    warm: (c) => { jb(c, -42, -22, 78, 46, 14, M_.mint, 6); jb(c, 36, -8, 9, 18, 4, M_.mint, 2); c.scale(.8, .8); K.paint(c, BOLT, M_.gold, { th: 3, nogloss: true }); },
    slow: (c) => { K.paint(c, K.smooth([ [ 0, -44 ], [ 20, -14 ], [ 33, 12 ], [ 22, 36 ], [ 0, 43 ], [ -22, 36 ], [ -33, 12 ], [ -20, -14 ] ]), M_.blue, { th: 5 }); jb(c, -15, 8, 30, 9, 4, M_.cream, 0); },
    rain: (c) => G.bonus.drawGem(c, 40, .6)
};
const tIcon = (k, s) => art(s, s, (c) => { c.translate(s / 2, s / 2); c.scale(s / 104, s / 104); TICON[k](c); });
// Улучшение: общая память уровня и покупка.
const talent = (key, lv, api, redraw) => ({ key, t: TAL[key], get lv () { return lv; }, up () { if (lv === 4) return api.say('Уже самое сильное'); if (!api.pay(COST[lv])) return; lv++; api.say(`${TAL[key].n}: ${TAL[key].f(TAL[key].v[lv])}`); redraw?.(); } });
const costTag = (lv) => lv < 4 ? price(COST[lv]) : '<b style="font-size:14px">Готово</b>';
// Строка «название · было → станет · цена».
const row = (p, key, lv, api, css) =>
{
    const b = el(p, '!abs', '', `height:50px;border-radius:15px;background:#FBE7BE;text-align:left;${css}`);
    const draw = () => b.innerHTML = `<div class="abs" style="left:12px;top:6px;font-weight:800;font-size:15px;line-height:1.2;white-space:nowrap">${TAL[key].n}</div><div class="abs" style="left:12px;top:25px;font-weight:700;font-size:14px;line-height:1.2;white-space:nowrap">${now(TAL[key], T.lv)}</div><div class="abs" style="right:10px;top:5px">${costTag(T.lv)}</div><div class="abs" style="right:10px;bottom:4px;line-height:1">${pipRow(T.lv)}</div>`;
    const T = talent(key, lv, api, () => { draw(); pop(b); });
    b.setAttribute('aria-label', TAL[key].n); draw(); b.onclick = () => T.up();
    return b;
};
// Карточка таланта 2×2.
function gridCard (p, k, lv, api, x, y)
{
    const b = el(p, '!card', '', `left:${x}px;top:${y}px;width:179px;height:112px;border-radius:20px;text-align:left`); b.setAttribute('aria-label', TAL[k].n);
    const body = el(b, 'abs', '', 'inset:0'); put(b, tIcon(k, 44), 'left:8px;top:33px');
    const draw = () => body.innerHTML = `<div class="abs" style="left:10px;right:4px;top:7px;font:900 15px/1.2 var(--heavy);white-space:nowrap">${TAL[k].n}</div><div class="abs" style="left:58px;top:32px;font-weight:800;font-size:15px;line-height:1.3">${now(TAL[k], T.lv).replace(' <span', '<br><span')}</div><div class="abs" style="left:10px;bottom:9px;line-height:1">${pipRow(T.lv)}</div><div class="abs" style="right:9px;bottom:7px">${costTag(T.lv)}</div>`;
    const T = talent(k, lv, api, () => { draw(); pop(b); }); draw(); b.onclick = () => T.up();
}
// Помощник, который сам меняет костюм по мирам.
const changer = (box, w, h, onWorld) =>
{
    const pics = WORLDS.map((k) => put(box, helper(k, w, h), 'left:0;top:0;transition:opacity .25s,scale .25s'));
    let i = -1;
    const go = (n) => { i = n; pics.forEach((a, k) => { a.style.opacity = k === i ? 1 : 0; a.style.scale = k === i ? 1 : .7; }); onWorld?.(i); };
    go(0); setInterval(() => go((i + 1) % 6), 1500);
    return go;
};

// ----- Т1 · Команда -----
{
    const api = phone('tal', 'talents', '<b>Т1. Команда.</b> Все шестеро на одном снимке и прямо написано, что польза одна. Ниже всё остальное простым списком.', rays('#FFE7A8', '#FFD57A')), { p, say } = api;
    title(p, 'Таланты', 76);
    const c = el(p, 'card', '', 'left:12px;right:12px;top:124px;height:258px');
    const pic = el(c, 'abs', '', 'left:0;right:0;top:0;height:94px;border-radius:23px 23px 0 0;background:linear-gradient(#BFEBFF,#E6F8FF);overflow:hidden');
    [ [ 'vines', 4, 2, 70, 44 ], [ 'air', 296, 4, 62, 54 ], [ 'snow', 64, 28, 74, 60 ], [ 'sand', 232, 28, 76, 60 ], [ 'water', 128, 18, 104, 70 ], [ 'lava', 4, 46, 62, 46 ] ].forEach(([ w, x, y, a, b ]) => put(pic, helper(w, a, b), `left:${x}px;top:${y}px`));
    el(c, 'abs', '<div class="h">Помощник</div><div style="font-weight:600;font-size:15px;line-height:1.25">В каждом мире свой, а помогают одинаково</div>', 'left:14px;top:99px');
    row(c, 'long', 1, api, 'left:10px;right:10px;top:145px'); row(c, 'often', 0, api, 'left:10px;right:10px;top:200px');
    const s = el(p, 'card', '', 'left:12px;right:12px;top:398px;height:122px');
    put(s, tIcon('paw', 76), 'left:8px;top:6px'); el(s, 'abs', 'Супер-<br>лапка', 'left:4px;width:84px;top:82px;text-align:center;font-weight:800;font-size:14px;line-height:1.05');
    row(s, 'paw', 1, api, 'left:94px;right:10px;top:8px'); row(s, 'warm', 0, api, 'left:94px;right:10px;top:62px');
    const q = el(p, 'card', '', 'left:12px;right:12px;top:536px;height:122px');
    put(q, tIcon('slow', 50), 'left:22px;top:7px'); put(q, tIcon('rain', 50), 'left:22px;top:62px');
    row(q, 'slow', 0, api, 'left:94px;right:10px;top:8px'); row(q, 'rain', 0, api, 'left:94px;right:10px;top:62px');
    el(p, '!jel off abs', 'Второй шанс: с уровня 30', 'left:12px;right:86px;top:676px;height:42px;font-size:16px').onclick = () => say('Один раз за уровень спасает, когда угроза дошла до верха');
}

// ----- Т2 · Один помощник, шесть костюмов -----
{
    const api = phone('tal', 'talents', '<b>Т2. Шесть костюмов.</b> Помощник один и сам переодевается из мира в мир, а цифры под ним не меняются. Сразу понятно, что улучшаешь всех.', rays('#FFE7A8', '#FFD57A')), { p } = api;
    title(p, 'Таланты', 76);
    const c = el(p, 'card', '', 'left:12px;right:12px;top:124px;height:334px');
    const sky = el(c, 'abs', '', 'left:0;right:0;top:0;height:146px;border-radius:23px 23px 0 0;transition:background .3s');
    const box = el(sky, 'abs', '', 'left:98px;top:14px;width:164px;height:124px');
    el(c, 'abs', 'Помощник', 'left:14px;top:154px').classList.add('h');
    el(c, 'abs', 'Улучшаются все сразу', 'right:14px;top:155px;font-weight:700;font-size:15px');
    const dots = WORLDS.map((w, i) => { const b = el(c, '!abs', '', `left:${11 + i * 57}px;top:180px;width:50px;height:34px;border-radius:12px;border:2.5px solid #0B2E33;background:${G.MAT[w].b};overflow:hidden`); b.setAttribute('aria-label', STR[w]); put(b, helper(w, 38, 26), 'left:3px;top:2px'); b.onclick = () => go(i); return b; });
    const go = changer(box, 164, 124, (i) => { sky.style.background = G.MAT[WORLDS[i]].b; dots.forEach((b, k) => b.style.boxShadow = k === i ? '0 0 0 3px #3BDDB0' : 'none'); });
    row(c, 'long', 1, api, 'left:10px;right:10px;top:222px'); row(c, 'often', 0, api, 'left:10px;right:10px;top:276px');
    [ [ 'paw', 1 ], [ 'warm', 0 ], [ 'slow', 0 ], [ 'rain', 0 ] ].forEach(([ k, lv ], i) =>
    {
        gridCard(p, k, lv, api, 12 + i % 2 * 187, 476 + (i / 2 | 0) * 127);
    });
}

// ----- Т3 · Лапа талантов -----
{
    const api = phone('tal', 'talents', '<b>Т3. Лапа талантов.</b> В подушечке помощник, на пальчиках четыре остальных таланта. Красивее всего, но виден только один талант за раз.', rays('#FFE7A8', '#FFD57A')), { p } = api;
    title(p, 'Таланты', 76);
    const TOE = [ [ 62, 262, -.4, 'paw', 1 ], [ 145, 198, -.1, 'warm', 0 ], [ 245, 198, .1, 'slow', 0 ], [ 328, 262, .4, 'rain', 0 ] ];
    put(p, art(390, 330, (c) => { const V = mat('#3BDDB0', '#A8F3DC', '#14876B'); K.paint(c, K.ellPts(195, 224, 112, 86), V, { th: 10, nogloss: true }); TOE.forEach(([ x, y, r ]) => K.paint(c, K.ellPts(x, y - 124, 46, 55, r), V, { th: 10, nogloss: true })); }), 'left:0;top:124px');
    const L = {}; let cur = 'help';
    const card = el(p, 'card', '', 'left:12px;right:12px;top:460px;height:252px;padding:14px 16px');
    const mark = {};
    const pad = el(p, '!abs', '', 'left:113px;top:280px;width:164px;height:136px;border-radius:70px'); pad.setAttribute('aria-label', 'Помощник'); mark.help = pad;
    changer(el(pad, 'abs', '', 'left:20px;top:16px;width:124px;height:96px'), 124, 96);
    TOE.forEach(([ x, y, , k, lv ]) => { L[k] = talent(k, lv, api, () => { show(k); pop(b); }); const b = el(p, '!abs', '', `left:${x - 37}px;top:${y - 44}px;width:74px;height:88px;border-radius:37px`); b.setAttribute('aria-label', TAL[k].n); put(b, tIcon(k, 56), 'left:9px;top:16px'); b.onclick = () => show(k); mark[k] = b; });
    const help = el(card, 'abs', '<div class="h" style="font-size:22px">Помощник</div><div style="font-weight:600;font-size:15px;line-height:1.35;margin-top:4px">В каждом мире свой, а помогают одинаково. Улучшаются все сразу.</div>', 'left:16px;right:16px;top:14px');
    const rows = [ row(card, 'long', 1, api, 'left:10px;right:10px;top:104px'), row(card, 'often', 0, api, 'left:10px;right:10px;top:162px') ];
    const one = el(card, 'abs', '', 'left:16px;right:16px;top:14px;bottom:14px');
    function show (k)
    {
        cur = k; Object.entries(mark).forEach(([ q, b ]) => b.style.background = q === k ? 'rgba(255,255,255,.5)' : 'none');
        const h = k === 'help'; [ help, ...rows ].forEach((e) => e.style.display = h ? '' : 'none'); one.style.display = h ? 'none' : ''; if (h) return;
        const T = L[k]; one.innerHTML = `<div class="h" style="font-size:22px">${T.t.n}</div><div style="font-weight:600;font-size:15px;line-height:1.35;margin-top:4px">${T.t.d}</div><div class="h" style="font-size:25px;text-align:center;margin-top:16px">${now(T.t, T.lv)}</div><div style="text-align:center;margin-top:6px">${pipRow(T.lv)}</div>`;
        el(one, '!jel go abs', T.lv < 4 ? `Улучшить ${price(COST[T.lv])}` : 'Готово', 'left:34px;right:34px;bottom:6px;height:44px;font-size:18px').onclick = () => T.up();
    }
    pad.onclick = () => show('help'); show('help');
}
