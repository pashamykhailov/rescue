import type Phaser from 'phaser';
import type { Poly } from './SceneThreatRenderer';
import { rand } from './SceneThreatRenderer';

/** Цвета густой лавы (от поверхности вглубь) и корки. */
export const LAVA = {
    rim: 0xfff1b0,
    top: 0xffb13b,
    mid: 0xff7a22,
    deep: 0xd6421e,
    bottom: 0x7a1830,
    crust: 0x5a1426,
    seam: 0xffe27a,
    ember: 0xffc24a
} as const;

/** Пузыри-купола: положение, период, размер (детерминированно). */
export interface LavaDomes
{
    readonly x: Float32Array;
    readonly period: Float32Array;
    readonly phase: Float32Array;
    readonly r: Float32Array;
}

export function makeDomes (n: number, x0: number, x1: number, seed: number): LavaDomes
{
    const r = rand(seed);
    const d = { x: new Float32Array(n), period: new Float32Array(n), phase: new Float32Array(n), r: new Float32Array(n) };

    for (let i = 0; i < n; i++)
    {
        d.x[i] = x0 + 20 + r() * (x1 - x0 - 40);
        d.period[i] = 1.6 + r() * 1.4;
        d.phase[i] = r() * 5;
        d.r[i] = 10 + r() * 12;
    }

    return d;
}

/**
 * Бурлящая лава с поверхностью на высоте level между x0 и x1: слои цвета вглубь, светящаяся кромка,
 * плывущая корка с раскалёнными швами, купола-пузыри (вздуваются и лопаются кольцом с каплями), угольки.
 */
export function drawLava (g: Phaser.GameObjects.Graphics, poly: Poly, domes: LavaDomes, level: number,
    x0: number, x1: number, bottom: number, time: number): void
{
    const n = domes.x.length;
    const f = (x: number): number =>
    {
        let y = level + Math.sin(x * 0.03 + time * 0.9) * 3.5 + Math.sin(x * 0.08 - time * 1.4) * 1.8;

        for (let i = 0; i < n; i++)
        {
            const u = ((time + domes.phase[i]) / domes.period[i]) % 1;

            if (u < 0.8)
            {
                const k = u / 0.8;
                const rr = domes.r[i] * (0.4 + k);
                const dx = x - domes.x[i];

                if (Math.abs(dx) < rr)
                {
                    y -= Math.sqrt(rr * rr - dx * dx) * 0.75 * k;
                }
            }
        }

        return y;
    };

    // Слои: сверху светлее, вглубь — темнее (вместо градиента).
    g.fillStyle(LAVA.top, 1);
    poly.surface(f, x0, x1, bottom, 6).fill(g);
    g.fillStyle(LAVA.mid, 1);
    poly.surface((x) => level + 10 + Math.sin(x * 0.04 + time) * 3, x0, x1, bottom, 12).fill(g);
    g.fillStyle(LAVA.deep, 1);
    poly.surface((x) => level + 34 + Math.sin(x * 0.03 - time * 0.7) * 5, x0, x1, bottom, 12).fill(g);
    g.fillStyle(LAVA.bottom, 1);
    poly.surface((x) => level + 70 + Math.sin(x * 0.025 + time * 0.5) * 6, x0, x1, bottom, 16).fill(g);

    // Корка: тёмные плиты с раскалёнными швами плывут по поверхности.
    const r = rand(23);
    const span = x1 - x0 + 120;

    for (let i = 0; i < Math.max(3, Math.round((x1 - x0) / 90)); i++)
    {
        const x = x0 - 60 + ((r() * span + time * (8 + r() * 10)) % span);
        const y = level + 10 + r() * 14;
        const w = 30 + r() * 26;
        const h = 8 + r() * 4;

        if (x + w < x0 || x > x1 || y + h > bottom)
        {
            continue;
        }

        g.fillStyle(LAVA.seam, 0.75);
        g.fillRoundedRect(x - 1.5, y - 1.5, w + 3, h + 3, (h + 3) / 2);
        g.fillStyle(LAVA.crust, 0.6);
        g.fillRoundedRect(x, y, w, h, h / 2);
    }

    // Светящаяся кромка.
    g.lineStyle(4, LAVA.rim, 1);
    poly.line((x) => f(x) + 1, x0, x1, 6).stroke(g);

    // Купола: блик пока растёт; лопнул — кольцо и капли.
    for (let i = 0; i < n; i++)
    {
        const x = domes.x[i];

        if (x < x0 || x > x1)
        {
            continue;
        }

        const u = ((time + domes.phase[i]) / domes.period[i]) % 1;

        if (u >= 0.8)
        {
            const k = (u - 0.8) / 0.2;
            g.lineStyle(3, LAVA.seam, 1 - k);
            g.strokeEllipse(x, level, domes.r[i] * 2 * (1 + k * 1.5), domes.r[i] * 0.7 * (1 + k));

            for (let j = 0; j < 5; j++)
            {
                const a = -Math.PI * (0.15 + 0.7 * (j / 4));
                const dist = k * 34;
                g.fillStyle(LAVA.top, 1 - k);
                g.fillCircle(x + Math.cos(a) * dist, level + Math.sin(a) * dist + k * k * 28, 3);
            }
        }
        else
        {
            const k = u / 0.8;
            g.fillStyle(0xffffff, 0.5 * k);
            g.fillCircle(x - domes.r[i] * 0.3 * k, level - domes.r[i] * 0.55 * k, 2.4 * k + 0.6);
        }
    }

    // Угольки над лавой.
    const re = rand(31);

    for (let i = 0; i < Math.round((x1 - x0) / 50); i++)
    {
        const x = x0 + re() * (x1 - x0);
        const u = (time * (0.25 + re() * 0.3) + re()) % 1;
        g.fillStyle(LAVA.ember, 1 - u);
        g.fillCircle(x + Math.sin(u * 6 + i) * 6, level - u * 90, 2.2 * (1 - u) + 0.7);
    }
}
