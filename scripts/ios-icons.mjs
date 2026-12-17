// Иконка и экран запуска для iPhone из печати-лапки (тот же рисунок, что значок вкладки в index.html).
// Запуск: node scripts/ios-icons.mjs
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ASSETS = 'ios/App/App/Assets.xcassets';
const BG = '#0F4A50';

const icon = /rel="icon"[^>]*href="([^"]+)"/.exec(readFileSync('index.html', 'utf8'))?.[1];

if (!icon)
{
    throw new Error('в index.html нет значка');
}

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage();

/** size — сторона картинки, share — какую её долю занимает печать. Углы iPhone скругляет сам. */
async function draw (path, size, share)
{
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0;background:${BG};width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center"><img style="width:${share * 100}%" src="${icon}"></body>`);
    await page.waitForFunction(() => document.images[0].complete && document.images[0].naturalWidth > 0);
    const png = await page.screenshot({ path });

    // Apple не принимает иконку с прозрачностью: вид цвета в файле должен быть 2 (RGB), а не 6 (RGBA).
    if (png[25] !== 2)
    {
        throw new Error(`${path}: в картинке есть прозрачность`);
    }
}

await draw(`${ASSETS}/AppIcon.appiconset/AppIcon-512@2x.png`, 1024, 0.84);
await draw(`${ASSETS}/Splash.imageset/splash.png`, 2732, 0.14);
await browser.close();
