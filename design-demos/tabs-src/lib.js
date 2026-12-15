// Помощники макета: холсты с рисунками игры и общая оболочка телефона.
const K = G.kit, TAU = Math.PI * 2, DPR = 2;
const STAR = '<svg class="star" viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.2 4.9 1.4 7.1L12 17.8 5.8 21.400l1.400-7.100L2 9.400l7-.8z"/></svg>';
const PAL = [ '#FF5468', '#2F8CFF', '#5BCF3A', '#FFC93A', '#A65CFF' ];
const art = (w, h, fn) =>
{
    const c = document.createElement('canvas');
    c.width = w * DPR; c.height = h * DPR; c.style.width = w + 'px'; c.style.height = h + 'px';
    const x = c.getContext('2d'); x.scale(DPR, DPR); fn(x);
    return c;
};
// Класс с «!» впереди — кнопка.
const el = (p, cls, html = '', css = '') =>
{
    const e = document.createElement(cls.startsWith('!') ? 'button' : 'div');
    e.className = cls.replace('!', ''); e.innerHTML = html; e.style.cssText = css; p.append(e);
    return e;
};
const put = (p, canvas, css) => { canvas.style.cssText += 'position:absolute;' + css; p.append(canvas); return canvas; };
const bear = (c, o, st, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); G.drawHeroFigure(c, o, st); c.restore(); };
const stampBear = (c, x, y, s) => bear(c, 'diver', 'calm', x, y, s);
const item = (c, kind, x, y, s) => G.drawItem(c, { kind, x, y, s, flip: 1 });
const tile = (c, col, x, y, s) => { c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 128, s / 128); G.drawTile(c, col); c.restore(); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const jb = (c, x, y, w, h, r, M, th = 5) => K.paint(c, K.rrPts(x, y, w, h, r), M, { th, nogloss: h < 24 || w < 24 });
const mat = (b, l, d) => ({ b, l, d });
const M_ = {
    wood: mat('#E9A45B', '#FFD3A0', '#9C5E24'), cream: mat('#FFF3DA', '#FFFFFF', '#CDB184'), mint: mat('#3BDDB0', '#A8F3DC', '#14876B'),
    red: mat('#FF5468', '#FFB0BA', '#C42446'), blue: mat('#2F8CFF', '#A5CEFF', '#1A55C4'), gold: mat('#FFC93A', '#FFF0B0', '#D4860E'),
    vio: mat('#A65CFF', '#DCBBFF', '#6A2ED0'), green: mat('#5BCF3A', '#B5F58F', '#2C8F22'), grey: mat('#C9D2C8', '#E8EDE6', '#8F9C90')
};
const BOLT = [ [ 5, -26 ], [ -17, 5 ], [ -2, 5 ], [ -7, 26 ], [ 17, -7 ], [ 2, -7 ] ];
const HELP = {
    water: (c) => G.bonus.drawSub(c, 1, stampBear), lava: (c) => G.bonus.drawDog(c, 1, 0), sand: (c) => G.bonus.drawVacuum(c, 1, -72, 4, 0),
    snow: (c) => G.bonus.drawIgloo(c, 1, stampBear), vines: (c) => G.bonus.drawHeli(c, 1), air: (c) => G.bonus.drawAlien(c, 1)
};
// Вписывает рисунок в холст по его настоящим краям: рисуем крупно, меряем, уменьшаем. sil — залить силуэтом.
const fitted = (w, h, fn, sil) =>
{
    const N = 640, t = document.createElement('canvas'); t.width = t.height = N;
    const x = t.getContext('2d', { willReadFrequently: true }); x.translate(N / 2, N * 0.62); fn(x);
    const d = x.getImageData(0, 0, N, N).data; let a = N, b = N, e = 0, f = 0;
    for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) if (d[(j * N + i) * 4 + 3] > 40) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; }
    const bw = e - a + 2, bh = f - b + 2, k = Math.min(w / bw, h / bh);
    if (sil) { x.resetTransform(); x.globalCompositeOperation = 'source-in'; x.fillStyle = sil; x.fillRect(0, 0, N, N); }
    return art(w, h, (c) => c.drawImage(t, a, b, bw, bh, (w - bw * k) / 2, h - bh * k, bw * k, bh * k));
};
const toy = (kind, w, h, sil) => fitted(w, h, (c) => item(c, kind, 0, 0, 2), sil);
const helper = (world, w, h, sil) => fitted(w, h, (c) => HELP[world](c), sil);
const title = (p, t, y, size = 37) =>
{
    let i = 0;
    el(p, 'ttl', [ ...t ].map((ch) => ch === ' ' ? '&nbsp;' : `<span style="--c:${PAL[i++ % 5]};transform:rotate(${i % 2 ? -4 : 3}deg)">${ch}</span>`).join(''), `top:${y}px;font-size:${size}px`);
};
const rays = (a = '#C4F3E3', b = '#9EE8D2') => art(390, 844, (c) =>
{
    c.fillStyle = a; c.fillRect(0, 0, 390, 844); c.fillStyle = b; c.fillRect(0, 560, 390, 284);
    c.translate(195, 420); c.fillStyle = 'rgba(255,255,255,.36)';
    for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 720, q - .085, q + .085); c.fill(); }
});
const price = (n) => `<span class="price">${STAR}${n}</span>`;
const OWN = '<span class="price" style="background:#14695A;padding-left:9px">Есть</span>';
const LABEL = { shop: 'Магазин', hero: 'Персонаж', talents: 'Таланты', social: 'Общение' };
const TAB_X = [ 50, 121, 195, 269, 340 ];

function phone (sec, tab, cap, bg)
{
    const f = document.createElement('figure'); document.querySelector(`#${sec} .board`).append(f);
    const p = el(f, 'ph'); el(p, 'bg').append(bg ?? rays());
    let money = 75;
    const top = el(p, 'top', `<div class="jel">${STAR}<b>75</b></div>`);
    const bar = el(p, 'bar');
    G.TAB_IDS.forEach((id, i) =>
    {
        const on = id === tab, s = on ? 84 : 56;
        put(bar, art(s, s, (c) => { c.scale(s / 150, s / 150); G.drawTabTile(c, id, 'diver'); }), `left:${TAB_X[i] - s / 2}px;top:${on ? -32 : 10}px`);
    });
    bar.insertAdjacentHTML('beforeend', `<i style="left:${TAB_X[G.TAB_IDS.indexOf(tab)]}px">${LABEL[tab]}</i>`);
    const toast = el(p, 'toast'); let tm;
    const fc = document.createElement('figcaption'); fc.innerHTML = cap; f.append(fc);
    const say = (t) => { toast.textContent = t; toast.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => toast.classList.remove('on'), 1900); };
    const pay = (n) =>
    {
        if (money < n) { say(`Не хватает звёзд: нужно ещё ${n - money}`); return false; }
        money -= n; top.querySelector('b').textContent = money; return true;
    };
    return { p, say, pay };
}
