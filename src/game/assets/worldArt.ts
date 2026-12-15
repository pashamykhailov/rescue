/**
 * Рисунки новых миров (пустыня, мороз, джунгли, космос — направление А «Яркий день»):
 * детали угроз (лист, цветок, градиент глубины). Canvas 2D, регистрируются в manifest.ts.
 */
type Ctx = CanvasRenderingContext2D;

/** Лист лианы: основание слева по центру, кончик справа. */
export const THREAT_LEAF = { width: 44, height: 24 } as const;

export function drawThreatLeaf (ctx: Ctx): void
{
    const len = THREAT_LEAF.width - 2;
    const cy = THREAT_LEAF.height / 2 - 1;
    // Тёмная подложка — толщина листа.
    ctx.fillStyle = '#2C8F22';
    ctx.beginPath();
    ctx.moveTo(1, cy + 2);
    ctx.quadraticCurveTo(len * 0.5, cy - len * 0.42 + 2, len, cy + 2);
    ctx.quadraticCurveTo(len * 0.5, cy + len * 0.42 + 2, 1, cy + 2);
    ctx.fill();
    ctx.fillStyle = '#5BCF3A';
    ctx.beginPath();
    ctx.moveTo(1, cy);
    ctx.quadraticCurveTo(len * 0.5, cy - len * 0.42, len, cy);
    ctx.quadraticCurveTo(len * 0.5, cy + len * 0.36, 1, cy);
    ctx.fill();
    // Светлая жилка.
    ctx.strokeStyle = 'rgba(255,255,255,.4)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, cy);
    ctx.lineTo(len - 5, cy);
    ctx.stroke();
}

/** Цветок джунглей: 5 круглых лепестков и кремовая серединка. */
export const THREAT_FLOWER = 30;
export const THREAT_FLOWER_COLORS = [ '#FF6A8A', '#FFC93A', '#FF8A3D' ] as const;

export function drawThreatFlower (ctx: Ctx, color: string): void
{
    const c = THREAT_FLOWER / 2;
    const r = 12;
    ctx.fillStyle = color;

    for (let i = 0; i < 5; i++)
    {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(c + Math.cos(a) * r * 0.62, c + Math.sin(a) * r * 0.62, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.arc(c, c, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.arc(c - 2, c - 2, 1.6, 0, Math.PI * 2);
    ctx.fill();
}

/** Белый градиент «прозрачно сверху → плотно снизу»: глубина песка/снега (цвет — tint). */
export function drawThreatShade (ctx: Ctx): void
{
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 64);
}

// ---------- стены комнат новых миров: окна, иллюминатор, лист монстеры ----------

const TAU = Math.PI * 2;

/** Окно комнаты (арка или иллюминатор) — размер текстуры. */
export const ROOM_WINDOW = { width: 184, height: 236 } as const;

function rr (c: Ctx, x: number, y: number, w: number, h: number, r: number): void
{
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
}

function sky (c: Ctx, x: number, y: number, w: number, h: number, top: string, bot: string): void
{
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
}

/** Арочное окно: вид (scene) внутри, рама, перекладины, подоконник. */
function archWindow (c: Ctx, frame: string, frameDark: string, scene: (x: number, y: number, w: number, h: number) => void): void
{
    const x = 12;
    const y = 10;
    const w = 160;
    const h = 204;
    const path = () =>
    {
        c.beginPath();
        c.moveTo(x, y + h);
        c.lineTo(x, y + w / 2);
        c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
        c.lineTo(x + w, y + h);
        c.closePath();
    };

    c.save();
    path();
    c.clip();
    scene(x, y, w, h);
    c.restore();
    path();
    c.strokeStyle = frameDark;
    c.lineWidth = 16;
    c.stroke();
    path();
    c.strokeStyle = frame;
    c.lineWidth = 10;
    c.stroke();
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(x + w / 2, y + 3);
    c.lineTo(x + w / 2, y + h);
    c.moveTo(x, y + h * 0.58);
    c.lineTo(x + w, y + h * 0.58);
    c.stroke();
    // Блик на стекле.
    c.strokeStyle = 'rgba(255,255,255,.45)';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x + 18, y + h * 0.5);
    c.lineTo(x + 34, y + h * 0.3);
    c.stroke();
    c.fillStyle = frameDark;
    rr(c, x - 12, y + h - 2, w + 24, 20, 7);
    c.fill();
    c.fillStyle = frame;
    rr(c, x - 12, y + h - 5, w + 24, 15, 7);
    c.fill();
}

function dune (c: Ctx, x: number, w: number, bottom: number, yy: number, amp: number, col: string, phase: number): void
{
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, bottom);

    for (let i = 0; i <= 20; i++)
    {
        const u = i / 20;
        c.lineTo(x + u * w, yy + Math.sin(u * 5 + phase) * amp);
    }

    c.lineTo(x + w, bottom);
    c.fill();
}

function cactus (c: Ctx, x: number, y: number, s: number, col: string, dark: string): void
{
    c.lineCap = 'round';

    for (const [ cc, lw ] of [ [ dark, 15 * s + 5 ], [ col, 15 * s ] ] as const)
    {
        c.strokeStyle = cc;
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, y - 64 * s);
        c.moveTo(x, y - 26 * s);
        c.lineTo(x - 17 * s, y - 26 * s);
        c.lineTo(x - 17 * s, y - 45 * s);
        c.moveTo(x, y - 38 * s);
        c.lineTo(x + 17 * s, y - 38 * s);
        c.lineTo(x + 17 * s, y - 57 * s);
        c.stroke();
    }
}

function pine (c: Ctx, x: number, y: number, s: number, col: string): void
{
    c.fillStyle = col;

    for (let i = 0; i < 3; i++)
    {
        c.beginPath();
        c.moveTo(x, y - (57 - i * 15) * s);
        c.lineTo(x + (15 + i * 6) * s, y - (27 - i * 13) * s);
        c.lineTo(x - (15 + i * 6) * s, y - (27 - i * 13) * s);
        c.fill();
    }
}

function planet (c: Ctx, x: number, y: number, r: number, col: string, dark: string, ring: string): void
{
    const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, dark);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.strokeStyle = ring;
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(x, y, r * 1.7, r * 0.45, -0.3, 0, TAU);
    c.stroke();
}

/** Пустыня: арочное окно, за ним барханы, солнце и кактус. */
export function drawSandWindow (c: Ctx): void
{
    archWindow(c, '#9A5A24', '#5E3410', (x, y, w, h) =>
    {
        sky(c, x, y, w, h, '#7FD3FF', '#FFE6B0');
        c.fillStyle = 'rgba(255,243,160,.45)';
        c.beginPath();
        c.arc(x + w * 0.7, y + 64, 34, 0, TAU);
        c.fill();
        c.fillStyle = '#FFF3A0';
        c.beginPath();
        c.arc(x + w * 0.7, y + 64, 22, 0, TAU);
        c.fill();
        dune(c, x, w, y + h, y + h * 0.66, 9, '#F2B95C', 0);
        dune(c, x, w, y + h, y + h * 0.8, 7, '#E09A3E', 2);
        cactus(c, x + 40, y + h * 0.84, 0.75, '#4CB86A', '#2C7A42');
    });
}

/** Мороз: окно с горами в снегу и ёлками. */
export function drawSnowWindow (c: Ctx): void
{
    archWindow(c, '#1F4E8C', '#0F2C56', (x, y, w, h) =>
    {
        sky(c, x, y, w, h, '#6FC0FF', '#E6F6FF');
        const base = y + h * 0.48;
        [ '#9FC8EC', '#C8E2F7' ].forEach((col, li) =>
        {
            const yy = base + li * 26;
            c.fillStyle = col;
            c.beginPath();
            c.moveTo(x, y + h);

            for (let i = 0; i <= 4; i++)
            {
                const px = x + (i / 4) * w + (li ? 22 : 0);
                c.lineTo(px - w / 8, yy + 48);
                c.lineTo(px, yy - 15 + (i % 2) * 26 - li * 4);
            }

            c.lineTo(x + w, y + h);
            c.fill();
        });
        // Снежные шапки на вершинах.
        c.fillStyle = '#FFFFFF';

        for (let i = 0; i <= 4; i++)
        {
            const px = x + (i / 4) * w;
            const py = base - 15 + (i % 2) * 26;
            c.beginPath();
            c.moveTo(px, py);
            c.lineTo(px - 17, py + 20);
            c.lineTo(px - 6, py + 15);
            c.lineTo(px + 4, py + 22);
            c.lineTo(px + 17, py + 18);
            c.closePath();
            c.fill();
        }

        c.fillRect(x, y + h * 0.82, w, h);
        pine(c, x + 34, y + h * 0.86, 0.8, '#2C8A5A');
        pine(c, x + 124, y + h * 0.9, 0.65, '#2C8A5A');
    });
}

/** Космос: круглый иллюминатор с заклёпками, за ним звёзды и планета. */
export function drawAirPorthole (c: Ctx): void
{
    const x = ROOM_WINDOW.width / 2;
    const y = ROOM_WINDOW.height / 2;
    const r = 74;
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.clip();
    sky(c, x - r, y - r, r * 2, r * 2, '#1B1650', '#3A2A8A');
    // Звёзды по зерну — одинаковые при каждом запуске.
    let s = 3;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

    for (let i = 0; i < 40; i++)
    {
        c.fillStyle = `rgba(255,255,255,${0.5 + rnd() * 0.5})`;
        c.beginPath();
        c.arc(x - r + rnd() * r * 2, y - r + rnd() * r * 2, 1 + rnd() * 2, 0, TAU);
        c.fill();
    }

    planet(c, x + 22, y + 20, 30, '#FFB070', '#E0603A', '#FFE0B0');
    c.restore();
    c.strokeStyle = '#4A5678';
    c.lineWidth = 22;
    c.beginPath();
    c.arc(x, y, r + 2, 0, TAU);
    c.stroke();
    c.strokeStyle = '#9AA8C8';
    c.lineWidth = 14;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();

    for (let i = 0; i < 8; i++)
    {
        const a = (i / 8) * TAU;
        c.fillStyle = '#4A5678';
        c.beginPath();
        c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 4, 0, TAU);
        c.fill();
    }

    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y, r - 16, Math.PI * 1.1, Math.PI * 1.4);
    c.stroke();
}

/** Резной лист монстеры (белый, красится tint-ом): веер лопастей от жилки. Черенок вниз. */
export const ROOM_MONSTERA = { width: 120, height: 130 } as const;

export function drawMonstera (c: Ctx): void
{
    c.save();
    c.translate(ROOM_MONSTERA.width / 2, 70);
    c.scale(2, 2);
    c.fillStyle = '#FFFFFF';

    for (let i = -4; i <= 4; i++)
    {
        c.save();
        c.translate(0, 4);
        c.rotate(i * 0.32);
        c.beginPath();
        c.ellipse(0, -18, 6.5, 19 - Math.abs(i) * 1.2, 0, 0, TAU);
        c.fill();
        c.restore();
    }

    c.beginPath();
    c.ellipse(0, 2, 11, 9, 0, 0, TAU);
    c.fill();
    c.fillRect(-1.5, 4, 3, 26);
    c.restore();
}
