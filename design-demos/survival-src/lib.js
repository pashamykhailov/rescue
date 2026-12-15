/* Общие помощники макетов сцен выживания. Комната 300×400, пол F, мишка — настоящий рисунок из игры (Bear). */
(function ()
{
    const TAU = Math.PI * 2;
    const W = 300, H = 400, F = 372;

    function rng (seed)
    {
        let s = seed >>> 0 || 1;

        return () => ((s = (s * 16807) % 2147483647) / 2147483647);
    }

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

    function hexA (hex, a)
    {
        const v = parseInt(hex.slice(1), 16);

        return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`;
    }

    function mix (a, b, u)
    {
        const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
        const ch = (sh) => Math.round(((A >> sh) & 255) + (((B >> sh) & 255) - ((A >> sh) & 255)) * u);

        return '#' + [ 16, 8, 0 ].map((sh) => ch(sh).toString(16).padStart(2, '0')).join('');
    }

    function lin (c, y0, y1, stops)
    {
        const g = c.createLinearGradient(0, y0, 0, y1);
        stops.forEach(([ o, col ]) => g.addColorStop(o, col));

        return g;
    }

    function rad (c, x, y, r0, r1, stops)
    {
        const g = c.createRadialGradient(x, y, r0, x, y, r1);
        stops.forEach(([ o, col ]) => g.addColorStop(o, col));

        return g;
    }

    function lerp (a, b, u)
    {
        return a + (b - a) * u;
    }

    function clamp (v, a = 0, b = 1)
    {
        return Math.max(a, Math.min(b, v));
    }

    /** Мишка: (x, y) — точка между ступнями, rot — наклон вокруг этой точки (или вокруг pivotY над ней). */
    function bear (c, outfit, state, x, y, s, o = {})
    {
        c.save();
        c.translate(x, y - (o.pivot || 0) * s);
        c.rotate(o.rot || 0);
        c.translate(0, (o.pivot || 0) * s);
        Bear.draw(c, outfit, state, 0, 0, s, o.closed);
        c.restore();
    }

    /** Точки мишки в комнате: голова, подбородок, грудь (единицы рисунка × s). */
    function bearPts (y, s)
    {
        return { head: y - 118 * s, chin: y - 67 * s, chest: y - 46 * s, knee: y - 14 * s, top: y - 176 * s };
    }

    /** Путь «поверхность f(x) и вниз до bottom». */
    function surfPath (c, f, bottom, x0 = -4, x1 = W + 4, step = 4)
    {
        c.beginPath();
        c.moveTo(x0, bottom);

        for (let x = x0; x <= x1; x += step)
        {
            c.lineTo(x, f(x));
        }

        c.lineTo(x1, bottom);
        c.closePath();
    }

    function strokeSurf (c, f, col, w, x0 = 0, x1 = W, step = 4)
    {
        c.beginPath();

        for (let x = x0; x <= x1; x += step)
        {
            x === x0 ? c.moveTo(x, f(x)) : c.lineTo(x, f(x));
        }

        c.strokeStyle = col;
        c.lineWidth = w;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.stroke();
    }

    function sparkle (c, x, y, r, col = '#FFFFFF', a = 1)
    {
        c.save();
        c.globalAlpha *= a;
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x, y - r);
        c.quadraticCurveTo(x, y, x + r, y);
        c.quadraticCurveTo(x, y, x, y + r);
        c.quadraticCurveTo(x, y, x - r, y);
        c.quadraticCurveTo(x, y, x, y - r);
        c.fill();
        c.restore();
    }

    function star (c, x, y, r, ri = r * 0.45, k = 5)
    {
        c.beginPath();

        for (let i = 0; i < k * 2; i++)
        {
            const a = -Math.PI / 2 + (i * Math.PI) / k;
            const rr2 = i % 2 ? ri : r;
            i ? c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2) : c.moveTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
        }

        c.closePath();
    }

    /** «Желе»: тёмная толщина, лицо, блик. shape строит путь. */
    function jelly (c, shape, face, dark, th = 4)
    {
        c.save();
        c.translate(0, th);
        shape();
        c.fillStyle = dark;
        c.fill();
        c.restore();
        shape();
        c.fillStyle = face;
        c.fill();
    }

    /** Капли пота у головы мишки (усталость, паника). */
    function sweat (c, x, headY, s, time, n = 2)
    {
        for (let i = 0; i < n; i++)
        {
            const u = (time * 0.9 + i * 0.5) % 1;
            const dx = (i ? 1 : -1) * 70 * s;
            const yy = headY - 30 * s + u * 40 * s;
            c.globalAlpha = 1 - u;
            c.fillStyle = '#9FE6FF';
            c.beginPath();
            c.moveTo(x + dx, yy - 7);
            c.quadraticCurveTo(x + dx + 5, yy + 2, x + dx, yy + 4);
            c.quadraticCurveTo(x + dx - 5, yy + 2, x + dx, yy - 7);
            c.fill();
            c.globalAlpha = 1;
        }
    }

    /** Подпись над мишкой (реплика). */
    function say (c, txt, x, y, col = '#0B2E33', bg = '#FFFFFF')
    {
        c.font = '900 13px "Segoe UI Black","Arial Black",system-ui,sans-serif';
        const w = c.measureText(txt).width + 18;
        rr(c, x - w / 2, y - 13, w, 26, 13);
        c.fillStyle = bg;
        c.fill();
        c.beginPath();
        c.moveTo(x - 6, y + 12);
        c.lineTo(x + 2, y + 20);
        c.lineTo(x + 6, y + 12);
        c.fill();
        c.fillStyle = col;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(txt, x, y + 1);
    }

    /** Рамка комнаты-коробки (как в игре): толстый скруглённый бортик. */
    function frame (c, face, dark)
    {
        c.save();
        c.lineJoin = 'round';
        c.strokeStyle = dark;
        c.lineWidth = 20;
        rr(c, 4, 6, W - 8, H - 8, 26);
        c.stroke();
        c.strokeStyle = face;
        c.lineWidth = 14;
        rr(c, 4, 3, W - 8, H - 8, 26);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.28)';
        c.lineWidth = 3;
        rr(c, 2, 0, W - 4, H - 6, 28);
        c.stroke();
        c.restore();
    }

    /** Отрезать всё, что за стенкой коробки. */
    function clipRoom (c)
    {
        rr(c, 10, 9, W - 20, H - 20, 20);
        c.clip();
    }

    /** Плашка «−N%» после сбора фишек. */
    function minus (c, x, y, a, txt = '−8%')
    {
        if (a <= 0)
        {
            return;
        }

        c.save();
        c.globalAlpha = Math.min(1, a * 1.6);
        c.font = '900 16px "Segoe UI Black","Arial Black",system-ui,sans-serif';
        const w = c.measureText(txt).width + 20;
        const yy = y - (1 - a) * 26;
        rr(c, x - w / 2, yy - 14, w, 28, 14);
        c.fillStyle = '#0B2E33';
        c.fill();
        c.fillStyle = '#3BDDB0';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(txt, x, yy + 1);
        c.restore();
    }

    /** Маленькая цифра угрозы в углу (в игре — огромная цифра на стене и колба). */
    function pct (c, t, col = '#0B2E33', bg = 'rgba(255,255,255,.85)')
    {
        const v = Math.round(t * 100) + '%';
        c.font = '900 15px "Segoe UI Black","Arial Black",system-ui,sans-serif';
        const w = c.measureText(v).width + 18;
        rr(c, W - 22 - w, 20, w, 26, 13);
        c.fillStyle = t >= 0.6 ? '#C42446' : bg;
        c.fill();
        c.fillStyle = t >= 0.6 ? '#FFFFFF' : col;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(v, W - 22 - w / 2, 34);
    }

    window.S = { TAU, W, H, F, rng, rr, hexA, mix, lin, rad, lerp, clamp, bear, bearPts, surfPath, strokeSurf, sparkle, star, jelly, sweat, say, frame, clipRoom, minus, pct };
})();
