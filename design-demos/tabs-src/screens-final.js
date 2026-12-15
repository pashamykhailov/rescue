// ===== Таланты, итог: «Команда» из Т1 + карточки 2×2 из Т2 (данные и помощники — в начале screens-talents.js) =====
function talentsFinal ()
{
    const api = phone('pick', 'talents', '<b>Таланты.</b> Сверху вся команда помощников с общими улучшениями, ниже четыре карточки: супер-лапка, угроза и радуга.', rays('#FFE7A8', '#FFD57A')), { p, say } = api;
    title(p, 'Таланты', 76);
    const c = el(p, 'card', '', 'left:12px;right:12px;top:124px;height:258px');
    const pic = el(c, 'abs', '', 'left:0;right:0;top:0;height:94px;border-radius:23px 23px 0 0;background:linear-gradient(#BFEBFF,#E6F8FF);overflow:hidden');
    [ [ 'vines', 4, 2, 70, 44 ], [ 'air', 296, 4, 62, 54 ], [ 'snow', 64, 28, 74, 60 ], [ 'sand', 232, 28, 76, 60 ], [ 'water', 128, 18, 104, 70 ], [ 'lava', 4, 46, 62, 46 ] ].forEach(([ w, x, y, a, b ]) => put(pic, helper(w, a, b), `left:${x}px;top:${y}px`));
    el(c, 'abs', '<div class="h">Помощник</div><div style="font-weight:600;font-size:15px;line-height:1.25">В каждом мире свой, а помогают одинаково</div>', 'left:14px;top:99px');
    row(c, 'long', 1, api, 'left:10px;right:10px;top:145px'); row(c, 'often', 0, api, 'left:10px;right:10px;top:200px');
    [ [ 'paw', 1 ], [ 'warm', 0 ], [ 'slow', 0 ], [ 'rain', 0 ] ].forEach(([ k, lv ], n) => gridCard(p, k, lv, api, 12 + n % 2 * 187, 400 + (n / 2 | 0) * 127));
    el(p, '!jel off abs', 'Второй шанс: с уровня 30', 'left:12px;right:86px;top:662px;height:44px;font-size:16px').onclick = () => say('Один раз за уровень спасает, когда угроза дошла до верха');
}

// ===== Персонаж: одежда и домик =====
const O = G.OUTFITS, RIG = K.RIG;
// Предмет: [ название, образ-источник, бонус (число), цена; 0 — уже есть ]
const WEAR = {
    hat: { label: 'Шапка', unit: (v) => `Старт<br>−${v}%`, text: (v) => `Уровень начинается с угрозой на ${v}% ниже`, items: [ [ 'Треуголка', 'pirate', 2, 0 ], [ 'Ковбойская', 'cowboy', 3, 15 ], [ 'Каска', 'firefighter', 4, 25 ], [ 'Колпак', 'wizard', 5, 40 ] ] },
    suit: { label: 'Костюм', unit: (v) => `Фишки<br>+${v}%`, text: (v) => `Нужные фишки сбивают угрозу на ${v}% сильнее`, items: [ [ 'Тельняшка', 'pirate', 3, 0 ], [ 'Смокинг', 'agent', 5, 20 ], [ 'Лыжный', 'skier', 7, 30 ], [ 'Геройский', 'superhero', 10, 45 ] ] },
    back: { label: 'Спина', unit: (v) => `Протечка<br>−${v}%`, text: (v) => `Протечка добавляет на ${v}% меньше угрозы`, items: [ [ 'Плащ', 'superhero', 20, 0 ], [ 'Доска', 'sandboarder', 30, 15 ], [ 'Баллоны', 'diver', 40, 25 ], [ 'Ранец', 'astronaut', 50, 35 ] ] },
    hand: { label: 'В лапу', unit: (v) => `Раздумье<br>+${v} с`, text: (v) => `Угроза ждёт, пока думаешь, раньше на ${v} с`, items: [ [ 'Компас', 'scout', '0,3', 0 ], [ 'Сачок', 'bugcatcher', '0,5', 15 ], [ 'Удочка', 'fisher', '0,7', 25 ], [ 'Клюшка', 'hockey', '1', 35 ] ] }
};
const SLOTS = Object.keys(WEAR);
const src = (slot, i) => i < 0 ? {} : O[WEAR[slot].items[i][1]];
const bind = (o, k) => o[k] ? { [k]: typeof o[k] === 'function' ? o[k].bind(o) : o[k] } : {};
const mix = (on) =>
{
    const h = src('hat', on.hat), s = src('suit', on.suit), b = src('back', on.back), w = src('hand', on.hand);
    return { ...bind(s, 'body'), ...bind(s, 'legs'), ...bind(s, 'sleeve'), ...bind(s, 'glove'), ...bind(s, 'deco'), ...bind(s, 'feet'), ...bind(s, 'front'), ...bind(b, 'back'), ...bind(h, 'head'), ...bind(h, 'leaf'), ...bind(w, 'propDraw') };
};
const dressed = (c, on, st, x, y, s) => { O.custom = mix(on); bear(c, 'custom', st, x, y, s); };
const wearIcon = (slot, i, w, h) => fitted(w, h, (c) =>
{
    const o = src(slot, i); c.scale(1.5, 1.5);
    if (slot === 'hat') { c.translate(0, 120); o.head(c, RIG, RIG.head.y, 'calm'); }
    if (slot === 'suit') { [ -1, 1 ].forEach((q) => K.paint(c, K.capPts(q * RIG.sh.x, RIG.sh.y, q * (RIG.sh.x + 18), RIG.sh.y + 24, RIG.armW / 2), o.sleeve ?? M_.mint, { th: 2 })); K.paint(c, K.bodyPts(), o.body); c.save(); c.clip(K.pathOf(K.bodyPts())); o.deco?.(c, RIG); c.restore(); o.front?.(c, RIG); }
    if (slot === 'back') o.back(c, RIG);
    if (slot === 'hand') o.propDraw(c, 0, 0, 'calm');
});

const roomArt = () => art(390, 844, (c) =>
{
    const g = c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#FFC98F'); g.addColorStop(1, '#FFE1B8'); c.fillStyle = g; c.fillRect(0, 0, 390, 844);
    c.fillStyle = 'rgba(255,255,255,.2)'; for (let x = 8; x < 390; x += 52) c.fillRect(x, 0, 25, 440);
    c.fillStyle = '#C9803F'; c.fillRect(0, 440, 390, 404); c.strokeStyle = 'rgba(105,55,18,.35)'; c.lineWidth = 3;
    for (let i = 0; i < 7; i++) { const y = 460 + i * i * 6 + i * 20; c.beginPath(); c.moveTo(0, y); c.lineTo(390, y); c.stroke(); }
    jb(c, -10, 430, 410, 15, 4, M_.cream, 4);
    jb(c, 20, 148, 132, 136, 24, M_.cream, 7); c.save(); rr(c, 32, 160, 108, 110, 14); c.clip();
    c.fillStyle = '#9FE4FF'; c.fillRect(30, 150, 130, 140); c.fillStyle = '#FFF6C4'; c.beginPath(); c.arc(120, 180, 12, 0, TAU); c.fill();
    c.fillStyle = '#2FB5E8'; c.fillRect(30, 236, 130, 50); item(c, 'boat', 80, 250, .65); c.restore(); jb(c, 82, 158, 8, 114, 3, M_.cream, 0);
});
const HOUSE = [
    [ 'Ковёр', 10, 54, 506, 282, 106, 1, (c) => { K.paint(c, K.ellPts(0, 0, 138, 46), M_.vio, { th: 6, nogloss: true }); K.paint(c, K.ellPts(0, 0, 106, 33), M_.cream, { th: 0, nogloss: true }); K.paint(c, K.ellPts(0, 0, 72, 21), M_.vio, { th: 0, nogloss: true }); } ],
    [ 'Огоньки', 10, 172, 140, 206, 56, 2, (c) => { K.tube(c, K.qPts([ -100, 0 ], [ 0, 52 ], [ 100, 0 ], 20), 4, mat('#14695A', '#3BDDB0', '#0B2E33')); for (let i = 0; i < 7; i++) { const t = (i + .5) / 7; K.paint(c, K.ellPts(-100 + 200 * t, 104 * t * (1 - t) + 11, 9, 12), [ M_.red, M_.gold, M_.mint, M_.blue ][i % 4], { th: 2 }); } } ],
    [ 'Полка', 15, 196, 200, 178, 84, 2, (c) => { jb(c, -84, 0, 168, 14, 6, M_.wood, 5); item(c, 'bucket', -58, 0, .62); item(c, 'planetToy', -6, 0, .72); jb(c, 36, -48, 14, 48, 3, M_.red, 0); jb(c, 51, -54, 15, 54, 3, M_.blue, 0); jb(c, 67, -42, 12, 42, 3, M_.green, 0); } ],
    [ 'Кресло', 25, 8, 318, 138, 150, 2, (c) => { jb(c, -58, -120, 116, 112, 34, M_.red, 7); jb(c, -44, -56, 88, 42, 16, mat('#FF8492', '#FFC5CC', '#C42446'), 5); jb(c, -72, -70, 32, 68, 15, M_.red, 7); jb(c, 40, -70, 32, 68, 15, M_.red, 7); } ],
    [ 'Лампа', 15, 308, 296, 74, 172, 2, (c) => { jb(c, -5, -120, 10, 120, 4, M_.gold, 0); K.paint(c, K.ellPts(0, 0, 32, 10), M_.gold); K.paint(c, [ [ -24, -170 ], [ 24, -170 ], [ 42, -112 ], [ -42, -112 ] ], M_.mint, { th: 5 }); } ],
    [ 'Пальма', 20, 294, 466, 88, 122, 5, (c) => item(c, 'palm', 0, 0, 2) ]
];

function heroScreen (modes, cap, start)
{
    const room = modes.includes('house');
    const { p, say, pay } = phone('pick', 'hero', cap, room ? roomArt() : rays());
    const on = { hat: 0, suit: 0, back: start?.back ?? 0, hand: 0 }, own = {}; SLOTS.forEach((s) => own[s] = [ 0 ]);
    if (start) { Object.assign(on, start); SLOTS.forEach((s) => own[s] = [ ...new Set([ 0, start[s] ]) ]); }
    const look = { ...on };
    const bought = new Set([ 0, 2, 3 ]);
    const houseL = el(p, 'abs', '', 'left:0;top:0;width:390px;z-index:1'), mid = el(p, 'abs', '', 'left:0;top:0;z-index:3;pointer-events:none'), ui = el(p, 'abs', '', 'left:0;top:0;width:390px;z-index:5');
    let mode = modes[0], slot = 'hat';

    const drawBear = () =>
    {
        mid.innerHTML = '';
        if (mode === 'wear' && !room) put(mid, art(230, 60, (c) => K.paint(c, K.ellPts(115, 26, 108, 22), M_.mint, { th: 9, nogloss: true })), 'left:80px;top:396px');
        const k = mode === 'wear' ? 1.12 : .95;
        put(mid, art(280, 330, (c) => dressed(c, look, 'saved', 140, 312, k)), `left:55px;top:${mode === 'wear' ? 110 : 248}px`).classList.add('pop');
    };
    const drawHouse = () =>
    {
        houseL.innerHTML = ''; if (!room) return;
        houseL.style.opacity = mode === 'wear' ? .35 : 1;
        p.querySelector('.bg canvas').style.filter = mode === 'wear' ? 'opacity(.5)' : '';
        HOUSE.forEach(([ n, pr, x, y, w, h, z, fn ], i) =>
        {
            const have = bought.has(i); if (!have && mode === 'wear') return;
            const b = el(houseL, '!abs', '', `left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${z}`); b.setAttribute('aria-label', n);
            const a = fitted(w, h, fn, have ? null : '#7A3F14'); a.style.opacity = have ? 1 : .26; b.append(a);
            if (!have) el(b, 'abs', price(pr), `left:0;right:0;top:${h / 2 - 12}px;text-align:center;animation:pulse 2s infinite`);
            b.onclick = () => { if (mode === 'wear') return; if (have) return say(n); if (pay(pr)) { bought.add(i); draw(); say(`${n} на месте!`); } };
        });
    };
    const drawWear = () =>
    {
        SLOTS.forEach((s, i) =>
        {
            const W = WEAR[s], cur = on[s], b = el(ui, '!abs', '', `left:${i < 2 ? 12 : 298}px;top:${140 + i % 2 * 142}px;width:80px;height:118px`); b.setAttribute('aria-label', W.label);
            el(b, 'abs', '', `left:3px;top:0;width:74px;height:74px;border-radius:20px;border:3px solid #0B2E33;background:${s === slot ? '#FFC93A' : '#FFF3DA'};box-shadow:0 4px 0 ${s === slot ? '#D4860E' : '#CDB184'},0 7px 0 #0B2E33`);
            if (cur >= 0) put(b, wearIcon(s, cur, 56, 54), 'left:12px;top:9px');
            el(b, 'abs', cur < 0 ? 'Пусто' : W.unit(W.items[cur][2]), 'left:0;width:80px;top:86px;text-align:center;font-weight:800;font-size:13px;line-height:1.15;background:rgba(255,250,236,.92);border-radius:10px;padding:2px 0');
            b.onclick = () => { Object.assign(look, on); slot = s; draw(); };
        });
        const W = WEAR[slot], v = look[slot], it = v >= 0 ? W.items[v] : null;
        const c = el(ui, 'card', it ? `<div class="h" style="font-size:20px">${it[0]}</div><div style="font-weight:600;font-size:15px;line-height:1.3;margin-top:3px">${W.text(it[2])}</div>` : `<div class="h" style="font-size:20px">${W.label}: пусто</div><div style="font-weight:600;font-size:15px;margin-top:3px">Выберите вещь</div>`, 'left:14px;top:464px;width:362px;height:256px;padding:13px 16px');
        W.items.forEach(([ n, , , pr ], i) =>
        {
            const has = own[slot].includes(i), b = el(c, '!abs', '', `left:${11 + i * 85}px;top:78px;width:79px;height:96px;border-radius:18px;border:3px solid ${i === v ? '#14876B' : 'transparent'};background:${i === v ? '#CFF8EA' : '#F6E4BF'}`); b.setAttribute('aria-label', n);
            put(b, wearIcon(slot, i, 58, 50), 'left:7px;top:4px');
            el(b, 'abs', has ? (on[slot] === i ? '<b style="font-size:13px">Надето</b>' : '<b style="font-size:13px">Есть</b>') : price(pr), 'left:-3px;right:-3px;bottom:6px;text-align:center');
            b.onclick = () => { look[slot] = i; draw(); };
        });
        const has = it && own[slot].includes(v), worn = it && on[slot] === v;
        const go = el(c, '!jel abs ' + (worn ? '' : 'go'), !it ? 'Выберите вещь' : worn ? 'Снять' : has ? 'Надеть' : `Купить ${price(it[3])}`, 'left:50px;right:50px;bottom:16px;height:44px;font-size:18px');
        go.onclick = () =>
        {
            if (!it) return;
            if (worn) { on[slot] = look[slot] = -1; return draw(); }
            if (!has) { if (!pay(it[3])) return; own[slot].push(v); say(`${it[0]}: куплено и надето`); }
            on[slot] = v; draw();
        };
    };
    const drawInfo = () =>
    {
        const n = bought.size, bonus = n >= 6 ? 2 : n >= 3 ? 1 : 0;
        el(ui, 'card', `<div style="display:flex;justify-content:space-between" class="h"><span>Уют ${n} из 6</span><span style="display:flex;align-items:center;gap:3px">+${bonus} ${STAR} за победу</span></div><div style="height:16px;border:3px solid #0B2E33;border-radius:9px;background:#fff;margin-top:9px;overflow:hidden"><div style="height:100%;width:${n / 6 * 100}%;background:#3BDDB0"></div></div><div style="font-weight:600;font-size:15px;margin-top:6px">${n >= 6 ? 'Комната готова, открылась следующая!' : `Ещё ${(n >= 3 ? 6 : 3) - n}, и будет +${bonus + 1} звезда за победу`.replace('+2 звезда', '+2 звезды')}</div>`, 'left:14px;width:362px;top:618px;height:100px;padding:12px 16px');
    };
    function draw ()
    {
        ui.innerHTML = '';
        if (modes.length === 2)
        {
            const sw = el(ui, 'abs', '', 'left:126px;top:14px;width:250px;height:48px;border:3px solid #0B2E33;border-radius:18px;background:#0F4A50;display:flex;padding:3px;gap:3px;z-index:9');
            [ [ 'wear', 'Персонаж' ], [ 'house', 'Домик' ] ].forEach(([ m, t ]) => { el(sw, '!', t, `flex:1;border-radius:12px;font:900 17px/1 var(--heavy);${m === mode ? 'background:linear-gradient(#FFFAEC,#FFF3DA);color:#0B2E33' : 'color:#fff'}`).onclick = () => { mode = m; Object.assign(look, on); draw(); }; });
        }
        else title(ui, mode === 'wear' ? 'Гардероб' : 'Домик', 78);
        drawHouse(); drawBear(); if (mode === 'wear') drawWear(); else drawInfo();
    }
    draw();
}
heroScreen([ 'wear', 'house' ], '<b>Персонаж.</b> Сверху переключатель «Персонаж» и «Домик»: в первом одеваем мишку, во втором обставляем дом.', { hat: 3, suit: 1, back: 0, hand: 0 });
talentsFinal();
