// Иконки Android-приложения из печати-лапки (тот же рисунок, что значок вкладки в index.html).
// Запуск: node scripts/android-icons.mjs [папка для иконки магазина 512×512].
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const RES = 'android/app/src/main/res';
const BG = '#0F4A50';
/** Плотность экрана → сколько пикселей в одном dp. */
const DENSITY = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const icon = /rel="icon"[^>]*href="([^"]+)"/.exec(readFileSync('index.html', 'utf8'))?.[1];

if (!icon)
{
    throw new Error('в index.html нет значка');
}

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage();

/** size — сторона картинки, share — какую её долю занимает печать, round — скругление фона (null — без фона). */
async function draw (path, size, share, round)
{
    const bg = round === null ? '' : `background:${BG};border-radius:${round};`;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;${bg}"><img style="width:${share * 100}%" src="${icon}"></div>`);
    await page.waitForFunction(() => document.images[0].complete && document.images[0].naturalWidth > 0);
    await page.screenshot({ path, omitBackground: true });
}

for (const [ name, k ] of Object.entries(DENSITY))
{
    // Система показывает только середину слоя (круг 66 из 108) — печать целиком внутри неё.
    await draw(`${RES}/mipmap-${name}/ic_launcher_foreground.png`, 108 * k, 0.56, null);
    await draw(`${RES}/mipmap-${name}/ic_launcher.png`, 48 * k, 0.86, '22%');
    await draw(`${RES}/mipmap-${name}/ic_launcher_round.png`, 48 * k, 0.82, '50%');
}

const store = process.argv[2];

if (store)
{
    mkdirSync(store, { recursive: true });
    await draw(`${store}/icon-512.png`, 512, 0.84, '0');
}

await browser.close();
