// Дымовая проверка переходов между экранами: `npm run smoke`.
// Сам запускает дев-сервер (порт 5199), открывает игру в системном Chrome «как iPhone» (390×844, плотность ×3)
// и проходит все выходы из уровня, нажимая настоящие кнопки. Любая ошибка в браузере или зависший переход —
// проверка падает (код выхода 1). Запускать после КАЖДОЙ правки, а не только «самописной» (CLAUDE.md).
// Chrome ищется по стандартному пути Windows; другой путь — переменная CHROME_PATH.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const PORT = 5199;
const URL = `http://localhost:${PORT}/`;
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const failures = [];
const errors = [];

function startServer ()
{
    const server = spawn('npx', [ 'vite', '--config', 'vite/config.dev.mjs', '--port', String(PORT), '--strictPort' ], { shell: true, stdio: 'pipe' });

    return new Promise((resolve, reject) =>
    {
        const timer = setTimeout(() => reject(new Error('дев-сервер не запустился за 60 с')), 60000);
        server.stdout.on('data', (d) =>
        {
            if (String(d).includes(`${PORT}`))
            {
                clearTimeout(timer);
                resolve(server);
            }
        });
        server.on('exit', (code) => reject(new Error(`дев-сервер завершился (код ${code})`)));
    });
}

/** Закрыть дев-сервер (со всеми дочерними процессами) и дождаться этого — иначе порт останется занят. */
function stopServer (server)
{
    return new Promise((resolve) =>
    {
        if (process.platform === 'win32')
        {
            spawn('taskkill', [ '/pid', String(server.pid), '/T', '/F' ], { shell: true, stdio: 'ignore' }).on('exit', () => resolve());
        }
        else
        {
            server.once('exit', () => resolve());
            server.kill('SIGTERM');
        }
    });
}

async function main ()
{
    const server = await startServer();

    try
    {
        await run();
    }
    finally
    {
        await stopServer(server);
    }
}

async function run ()
{
    // На Windows — настоящая видеокарта: программное рисование при плотности ×3 даёт ~5 кадров/с,
    // и победная анимация не успевает доиграть. Без видеокарты (Linux/CI) — программный WebGL.
    const gpu = process.platform === 'win32' ? [ '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist' ] : [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ];
    const browser = await chromium.launch({ executablePath: CHROME, args: gpu });
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'ru-RU' })).newPage();

    page.on('pageerror', (e) => errors.push(`ошибка: ${e.message}`));
    page.on('console', (m) =>
    {
        if (m.type() === 'error' && !/GL Driver|GPU stall|GL_INVALID|Automatic fallback/.test(m.text()))
        {
            errors.push(`console.error: ${m.text()}`);
        }
    });

    const activeIs = (key, ms = 10000) => page.waitForFunction((k) => window.__game?.scene.isActive(k), key, { timeout: ms }).then(() => true, () => false);
    const scenes = () => page.evaluate(() => window.__game.scene.getScenes(true).map((s) => s.scene.key).join(', ') || '(нет)');

    /** Нажать кнопку по имени в активной сцене sceneKey — настоящим касанием по экрану. */
    const tap = async (sceneKey, name) =>
    {
        const p = await page.evaluate(({ sceneKey, name }) =>
        {
            const s = window.__game.scene.getScene(sceneKey);
            const all = [];
            const walk = (list) => list.forEach((o) => { all.push(o); if (o.list) walk(o.list); });
            walk(s.children.list);
            const o = all.find((x) => x.name === name);

            if (!o)
            {
                return null;
            }

            const m = o.getWorldTransformMatrix();
            const cam = s.cameras.main;
            const sc = s.scale.displayScale;
            const r = s.game.canvas.getBoundingClientRect();
            const z = window.__render.zoom();

            return { x: r.left + (m.tx - cam.scrollX) * z / sc.x, y: r.top + (m.ty - cam.scrollY) * z / sc.y };
        }, { sceneKey, name });

        if (!p)
        {
            throw new Error(`кнопка ${name} не найдена в ${sceneKey}`);
        }

        await page.mouse.click(p.x, p.y);
    };

    const startLevel = async (id) =>
    {
        await page.evaluate((id) =>
        {
            const g = window.__game;
            // Ссылка на прошлый уровень, иначе проверка «объявит победу» уже закрытому уровню.
            window.__level = undefined;
            g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key));
            g.scene.start('Level', { levelId: id });
        }, id);
        await activeIs('Level');
        // Ждём конца заставки: пока уровень не начался, победа/проигрыш не засчитываются.
        await page.waitForFunction(() => window.__level?.debugInfo?.().state === 'playing' && !window.__level.debugInfo().busy, null, { timeout: 20000 });
        await page.waitForTimeout(300);
    };

    const step = async (title, fn) =>
    {
        const before = errors.length;

        try
        {
            const ok = await fn();

            if (ok === false || errors.length > before)
            {
                failures.push(`${title}: ${ok === false ? `переход не случился (активны: ${await scenes()})` : errors.slice(before).join(' | ')}`);
            }
            else
            {
                console.log(`  ✓ ${title}`);
            }
        }
        catch (e)
        {
            failures.push(`${title}: ${e.message}`);
        }
    };

    // Обычные шаги идут без обучения (оно закрывает экран); само обучение проверяют последние шаги: sessionStorage.lesson.
    await page.addInitScript(() =>
    {
        if (!sessionStorage.getItem('lesson') && !localStorage.getItem('minty.settings'))
        {
            const tips = [ 'start', 'mode', 'hero', 'talents', 'shop', 'social', 'level', 'paw' ].map((id) => `tour:${id}`);
            localStorage.setItem('minty.settings', JSON.stringify({ version: 1, tips, stats: false }));
        }
    });

    await page.goto(URL);
    await step('загрузка → карта уровней', () => activeIs('Menu', 60000));

    await step('нижнее меню: все вкладки → снова «Мир»', async () =>
    {
        const screenIs = (id) => page.evaluate((id) =>
        {
            const s = window.__game.scene.getScene('Menu');

            return s.children.list.some((o) => o.name === `screen-${id}`);
        }, id);

        for (const id of [ 'shop', 'hero', 'talents', 'social' ])
        {
            await tap('Menu', `tab-${id}`);
            await page.waitForTimeout(400);

            if (!await screenIs(id))
            {
                return false;
            }
        }

        await tap('Menu', 'tab-world');
        await page.waitForTimeout(400);

        return page.evaluate(() => window.__game.scene.isActive('Menu')
            && !window.__game.scene.getScene('Menu').children.list.some((o) => String(o.name).startsWith('screen-')));
    });

    await step('покупки: талант, одежда, домик, игрушка → списались звёзды, мишка одет на карте и на уровне', async () =>
    {
        // Игрок, который прошёл 40 уровней на три звезды: 120 звёзд в кошельке.
        await page.evaluate(() =>
        {
            const completed = {};

            for (let i = 1; i <= 40; i++)
            {
                completed[i] = { stars: 3 };
            }

            localStorage.setItem('minty.progress', JSON.stringify({ version: 1, completed }));
        });
        await page.reload();
        await activeIs('Menu', 60000);
        await page.waitForTimeout(600);

        for (const name of [ 'tab-talents', 'talent-slow', 'tab-hero', 'slot-hat', 'wear-1', 'wear-action', 'hero-house', 'house-rug', 'tab-shop', 'good-snowman', 'shop-action', 'tab-world' ])
        {
            await tap('Menu', name);
            await page.waitForTimeout(450);
        }

        const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('minty.player') ?? '{}'));

        if (saved.talents?.slow !== 1 || saved.worn?.hat !== 'cowboy' || !saved.house?.includes('rug') || !saved.toys?.includes('snowman') || !(saved.spent > 0))
        {
            return false;
        }

        await activeIs('Menu');
        await page.waitForTimeout(600);
        await page.evaluate(() => { window.__level = undefined; });
        await tap('Menu', 'btn-play');

        return await activeIs('Level') && page.evaluate(() => window.__level.level.id === 41 && window.__game.textures.exists('hero-custom-calm'));
    });

    await step('вызов друга по ссылке → «Принять» → нужный уровень', async () =>
    {
        await page.goto(`${URL}?c=12-2`);
        await activeIs('Menu', 60000);
        await page.waitForTimeout(600);
        await page.evaluate(() => { window.__level = undefined; });
        await tap('Menu', 'social-action');
        const ok = await activeIs('Level') && await page.evaluate(() => window.__level.level.id === 12);
        // Дальше проверки идут как у нового игрока.
        await page.evaluate(() => localStorage.clear());
        await page.goto(URL);

        return ok && activeIs('Menu', 60000);
    });

    await step('после смены размера на вкладке «Персонаж» игра → «Меню» открывает «Мир»', async () =>
    {
        // Пересоздание карты из-за смены размера экрана, пока открыт гардероб (Phaser запоминает эти данные сцены).
        await page.evaluate(() => window.__game.scene.getScene('Menu').scene.restart({ tab: 'hero', resized: true }));
        await page.waitForTimeout(800);
        await startLevel(3);
        await page.evaluate(() => window.__level.setPaused(true));
        await page.waitForTimeout(400);
        await tap('Level', 'btn-menu');

        if (!await activeIs('Menu'))
        {
            return false;
        }

        await page.waitForTimeout(500);

        return page.evaluate(() => !window.__game.scene.getScene('Menu').children.list.some((o) => String(o.name).startsWith('screen-')));
    });

    await step('сложность: «Смело» → «Играть» → уровень идёт в этом режиме, выбор запомнился', async () =>
    {
        await page.evaluate(() => window.__level?.scene.start('Menu', {}));
        await activeIs('Menu');
        await page.waitForTimeout(600);
        await tap('Menu', 'mode-brave');
        await page.waitForTimeout(400);
        const saved = await page.evaluate(() => window.__settings.difficulty === 'brave' && (localStorage.getItem('minty.settings') ?? '').includes('brave'));
        await page.evaluate(() => { window.__level = undefined; });
        await tap('Menu', 'btn-play');

        if (!saved || !await activeIs('Level'))
        {
            return false;
        }

        // Уровень 1 в «Смело»: скорость угрозы × 1,6, в «Обычно» — × 1,4 (RUN_RULES.rise).
        const brave = await page.evaluate(() => window.__level.level.risePerSec);
        await page.evaluate(() => window.__settings.setDifficulty('normal'));
        await startLevel(1);
        const normal = await page.evaluate(() => window.__level.level.risePerSec);

        return Math.abs(brave / normal - 1.6 / 1.4) < 0.01;
    });

    await step('уровень: пауза → «Меню»', async () =>
    {
        await startLevel(12);
        await page.evaluate(() => window.__level.setPaused(true));
        await page.waitForTimeout(400);
        await tap('Level', 'btn-menu');

        return activeIs('Menu');
    });

    await step('уровень: тряска и сразу пауза → «Заново»', async () =>
    {
        await startLevel(5);
        await page.evaluate(() => { window.__level.view.shake(450, 0.026, 0.012); window.__level.setPaused(true); });
        await page.waitForTimeout(400);
        await tap('Level', 'btn-restart');
        await page.waitForTimeout(1500);

        return page.evaluate(() => window.__game.scene.isActive('Level') && window.__level.level.id === 5);
    });

    await step('5 перезапусков подряд', async () =>
    {
        for (let i = 0; i < 5; i++)
        {
            await page.evaluate(() => window.__level.scene.restart({ levelId: 5 }));
            await page.waitForTimeout(600);
        }

        return activeIs('Level');
    });

    await step('победа во время тряски → результат → «Меню»', async () =>
    {
        await startLevel(3);
        await page.evaluate(() => { window.__level.view.shake(450, 0.026, 0.012); window.__level.finish('won'); });

        if (!await activeIs('Result', 20000))
        {
            return false;
        }

        await page.waitForTimeout(2500);
        await tap('Result', 'btn-menu');

        return activeIs('Menu');
    });

    await step('проигрыш → результат → главная кнопка', async () =>
    {
        await startLevel(7);
        await page.evaluate(() => window.__level.finish('lost'));

        if (!await activeIs('Result', 20000))
        {
            return false;
        }

        await page.waitForTimeout(2000);
        await tap('Result', 'btn-primary');

        return activeIs('Level');
    });

    await step('уровень → карта напрямую', async () =>
    {
        await page.evaluate(() => window.__level.scene.start('Menu'));

        return activeIs('Menu');
    });

    // Новые миры (главы 3–6): угроза каждого мира рисуется без ошибок, выход в меню работает.
    for (const [ id, world ] of [ [ 11, 'пустыня' ], [ 16, 'мороз' ], [ 21, 'джунгли' ], [ 26, 'космос' ] ])
    {
        await step(`мир «${world}»: угроза растёт → пауза → «Меню»`, async () =>
        {
            await startLevel(id);
            await page.evaluate(() => { window.__level.threat.value = 0.75; });
            await page.waitForTimeout(900);
            await page.evaluate(() => window.__level.setPaused(true));
            await page.waitForTimeout(400);
            await tap('Level', 'btn-menu');

            return activeIs('Menu');
        });
    }

    // Лапка зарядилась: вспышка посреди экрана (угроза ждёт) → улетает наверх → пропадает; нажали лапку — исчезает сразу.
    await step('лапка готова: вспышка в центре → наверху → пропала; нажатие убирает её', async () =>
    {
        await startLevel(3);
        const charge = () => page.evaluate(() => { window.__level.graceMs = 0; window.__level.debugSetCharge(1); });
        await charge();
        await page.waitForFunction(() => window.__level.rescue.pawBurst.flying, null, { timeout: 5000 });
        const before = await page.evaluate(() => window.__level.threat.value);
        await page.waitForTimeout(700);

        if (await page.evaluate(() => window.__level.threat.value) !== before)
        {
            throw new Error('угроза растёт, пока вспышка посреди экрана');
        }

        await page.waitForFunction(() => window.__level.rescue.pawBurst.small.visible, null, { timeout: 10000 });
        await page.waitForFunction(() => !window.__level.rescue.pawBurst.small.visible, null, { timeout: 10000 });
        await startLevel(3);
        await charge();
        await page.waitForFunction(() => window.__level.rescue.pawBurst.flying && window.__level.rescue.superMeter.ready, null, { timeout: 5000 });
        await tap('Level', 'btn-super');
        await page.waitForTimeout(200);

        if (await page.evaluate(() => window.__level.rescue.pawBurst.flying || window.__level.superMode !== 'targeting'))
        {
            throw new Error('лапку нажали, а вспышка осталась или выбор цвета не начался');
        }

        await tap('Level', 'btn-super');
        await page.evaluate(() => window.__level.setPaused(true));
        await page.waitForTimeout(400);
        await tap('Level', 'btn-menu');

        return activeIs('Menu');
    });

    // Водопад: столбец течёт, сложившийся ряд собирается сам, картинка совпадает с полем.
    await step('водопад: столбец течёт, сложившиеся ряды собираются сами', async () =>
    {
        await startLevel(21);
        const rows = await page.evaluate(async () =>
        {
            const level = window.__level;
            const hook = level.onClearStep.bind(level);
            let rows = 0;
            level.onClearStep = (step, index) => { rows++; hook(step, index); };

            for (let i = 0; i < 900 && rows < 1; i++)
            {
                // Угроза держится на ступени водопада, ждать по 8 секунд не нужно.
                level.threat.value = 0.5;
                level.hazards.hazard.timer = 8;
                await new Promise((r) => setTimeout(r, 100));
            }

            level.hazards.hazard.timer = 0;

            return rows;
        });
        await page.waitForFunction(() => !window.__level.debugInfo().busy, null, { timeout: 10000 });
        // Фишки ещё пружинят после падения.
        await page.waitForTimeout(700);
        const wrong = await page.evaluate(() =>
        {
            const { board, view } = window.__level;
            const wrong = [];
            board.grid.forEach((tile, pos) =>
            {
                const s = view.sprites.get(tile.id);

                if (!s || Math.abs(s.x - view.cellX(pos.col)) > 2 || Math.abs(s.y - view.cellY(pos.row)) > 2 || s.texture.key !== view.textureOf(tile))
                {
                    wrong.push(`${pos.row}:${pos.col} ${s ? `${Math.round(s.x - view.cellX(pos.col))},${Math.round(s.y - view.cellY(pos.row))} ${s.texture.key} / ${view.textureOf(tile)}` : 'нет фишки'}`);
                }
            });

            return wrong;
        });

        if (rows < 1 || wrong.length > 0)
        {
            throw new Error(`рядов собрано ${rows}, не совпало с полем: ${wrong.join('; ') || '—'}`);
        }

        await page.evaluate(() => window.__level.setPaused(true));
        await page.waitForTimeout(400);
        await tap('Level', 'btn-menu');

        return activeIs('Menu');
    });

    // Плитки-сюрпризы: помощник каждого мира выходит без ошибок, из его сценки можно уйти в меню.
    for (const [ id, world ] of [ [ 3, 'вода' ], [ 8, 'лава' ], [ 13, 'пустыня' ], [ 18, 'мороз' ], [ 23, 'джунгли' ], [ 28, 'космос' ] ])
    {
        await step(`помощник мира «${world}»: угроза стоит → пауза → «Меню»`, async () =>
        {
            await startLevel(id);
            const before = await page.evaluate(() =>
            {
                window.__level.debugSurprise('helper');
                window.__level.debugCollect();

                // Вспышка с портретом — посреди экрана, помощник ещё не вышел.
                if (!window.__level.rescue.helperBurst.flying)
                {
                    throw new Error('нет вспышки с портретом помощника');
                }

                return window.__level.threat.value;
            });
            await page.waitForFunction(() => window.__level.rescue.bonus.age > 0.3, null, { timeout: 10000 });
            const after = await page.evaluate(() => window.__level.threat.value);
            await page.evaluate(() => window.__level.setPaused(true));
            await page.waitForTimeout(400);
            await tap('Level', 'btn-menu');

            return Math.abs(after - before) < 0.001 && await activeIs('Menu');
        });
    }

    await step('сюрпризы: липучку не сдвинуть, хулиган и радужная переживают настоящие ходы', async () =>
    {
        await startLevel(23);
        const stuck = await page.evaluate(async () =>
        {
            const l = window.__level;
            const at = l.debugSurprise('sticky');
            const id = l.surprises.prank.id;
            await l.handleSwap(at, { row: at.row + 1, col: at.col });
            const now = l.board.find(id);

            return now.row === at.row && now.col === at.col;
        });
        await page.evaluate(() => { window.__level.debugSurprise('bully'); window.__level.debugSurprise('rainbow'); });

        for (let i = 0; i < 5; i++)
        {
            await page.waitForFunction(() => !window.__level.debugInfo().busy, null, { timeout: 15000 });
            const whole = await page.evaluate(() =>
            {
                const l = window.__level;
                const ok = [ ...l.view.sprites.values() ].every((s) => s.texture.key !== '__MISSING');
                const m = l.debugInfo().hint;

                if (m)
                {
                    void l.handleSwap(m.a, m.b);
                }

                return ok;
            });

            if (!whole)
            {
                return false;
            }
        }

        return stuck;
    });

    /** Открыть игру с обучением: completed пройденных уровней, подсказок ещё не было. */
    const openLesson = async (completed) =>
    {
        await page.evaluate((n) =>
        {
            sessionStorage.setItem('lesson', '1');
            localStorage.clear();
            const done = Object.fromEntries(Array.from({ length: n }, (_, i) => [ i + 1, { stars: 3 } ]));
            localStorage.setItem('minty.progress', JSON.stringify({ version: 1, completed: done }));
        }, completed);
        await page.goto(URL);
        await activeIs('Menu', 60000);
        // Сначала вопрос о статистике, обучение — после ответа.
        await page.click('#consent-no', { timeout: 10000 });
    };
    const tourStep = (key, n) => page.waitForFunction(({ key, n }) =>
    {
        const t = window.__game.scene.getScene(key).tour;

        return n === null ? !t : t?.view.step === n && t.view.talk !== null;
    }, { key, n }, { timeout: 15000 }).then(() => page.waitForTimeout(350)).then(() => true, () => false);

    await step('статистика: вкладка, лапка, помощник и «Второй шанс» попадают в события', async () =>
    {
        // В дев-режиме события никуда не уходят — перехватываем их на входе.
        await page.evaluate(async () =>
        {
            const { analytics } = await import('/src/game/services.ts');
            window.__events = [];
            analytics.track = (event, props) => window.__events.push({ event, ...props });
            const g = window.__game;
            g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key));
            g.scene.start('Menu', {});
        });
        await activeIs('Menu');
        await page.waitForTimeout(600);
        await tap('Menu', 'tab-shop');
        await page.waitForTimeout(400);
        await startLevel(31);
        await page.evaluate(() =>
        {
            const L = window.__level;
            L.debugSurprise('helper');
            L.debugCollect();
            L.surprises.freezeLeft = 0;
            L.graceMs = 0;
            L.threat.raise(1, 1);
        });
        await page.waitForFunction(() => window.__level.usage.second_chance, null, { timeout: 5000 });
        // Лапке не хватает одного очка: настоящий ход её дозарядит, дальше — удар.
        await page.evaluate(() =>
        {
            const L = window.__level;
            L.threat.drop(0.5);
            L.debugSetCharge(1);
            L.meter.points -= 1;
        });

        for (let i = 0; i < 25 && !await page.evaluate(() => window.__level.usage.paw_charged > 0); i++)
        {
            await page.evaluate(() =>
            {
                const L = window.__level;
                const { hint } = L.debugInfo();
                L.threat.drop(0.5);
                L.threat.raise(0.5 - L.threat.level, 1);

                return L.handleSwap(hint.a, hint.b);
            });
            await page.waitForTimeout(100);
        }

        await page.evaluate(async () =>
        {
            const L = window.__level;
            L.threat.raise(0.8 - L.threat.level, 1);
            await L.strike((L.targetColor + 1) % L.level.colors);
            L.finish('lost');
        });
        const events = await page.evaluate(() => window.__events);
        const end = events.find((e) => e.event === 'level_lost' || e.event === 'level_won');
        const ok = events.some((e) => e.event === 'tab_opened' && e.tab === 'shop')
            && end?.second_chance === true && end.helper_used === 1 && end.paw_charged >= 1 && end.paw_used === 1;

        if (!ok)
        {
            throw new Error(JSON.stringify(events));
        }

        // Новый забег — счётчики с нуля.
        await startLevel(31);

        return page.evaluate(() => window.__level.usage.paw_used === 0 && window.__level.usage.second_chance === false);
    });

    const savedSettings = () => page.evaluate(() => JSON.parse(localStorage.getItem('minty.settings') ?? '{}'));

    await step('согласие: вопрос до обучения, «Назад» — не ответ, «Не сейчас» запоминается и больше не спрашиваем', async () =>
    {
        await page.evaluate(() => { sessionStorage.setItem('lesson', '1'); localStorage.clear(); });
        await page.goto(URL);
        await activeIs('Menu', 60000);
        await page.waitForSelector('#consent');
        await page.waitForTimeout(800);
        const held = await page.evaluate(() => window.__back() && !!document.getElementById('consent') && !window.__game.scene.getScene('Menu').tour);
        const unanswered = typeof (await savedSettings()).stats !== 'boolean';
        await page.click('#consent-no');
        const tour = await tourStep('Menu', 0);
        const no = (await savedSettings()).stats === false;
        await page.reload();
        await activeIs('Menu', 60000);
        await page.waitForTimeout(1200);

        return held && unanswered && tour && no && await page.locator('#consent').count() === 0;
    });

    await step('«Настройки»: шестерёнка → звук, музыка, вибрация, тряска → статистика вкл/выкл → украинский язык → «Назад» закрывает', async () =>
    {
        await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
        await page.goto(URL);
        await activeIs('Menu', 60000);
        await page.waitForTimeout(600);
        await tap('Menu', 'btn-about');
        // Каждая кнопка выключает свою настройку и включает обратно.
        let flips = true;

        for (const key of [ 'sfx', 'music', 'vibration', 'effects' ])
        {
            await page.click(`#set-${key}`);
            flips &&= (await savedSettings())[key] === false;
            await page.click(`#set-${key}`);
            flips &&= (await savedSettings())[key] === true;
        }

        await page.click('#stats-toggle');
        const on = (await savedSettings()).stats === true;
        await page.click('#stats-toggle');
        const off = (await savedSettings()).stats === false;
        await page.click('#lang-uk');
        await page.waitForFunction(() => document.documentElement.lang === 'uk' && window.__game?.scene.isActive('Menu'), null, { timeout: 60000 });
        await page.waitForTimeout(600);
        const kept = (await savedSettings()).lang === 'uk' && (await savedSettings()).stats === false;
        await tap('Menu', 'btn-about');
        const links = await page.evaluate(async () => Promise.all([ 'about-policy', 'about-terms' ].map(async (id) =>
            (await (await fetch(document.getElementById(id).href)).text()).includes('lang="uk"'))));
        const closed = await page.evaluate(() => window.__back() && !document.getElementById('about'));

        return flips && on && off && kept && links.every(Boolean) && closed;
    });

    await step('первый запуск: «Играть» → урок на уровне → угроза стоит, потом пошла', async () =>
    {
        await openLesson(0);

        if (!await tourStep('Menu', 0))
        {
            return false;
        }

        await page.evaluate(() => { window.__level = undefined; });
        // Мимо подсвеченной кнопки — ничего не открывается.
        await tap('Menu', 'tab-shop');
        await tap('Menu', 'btn-play');

        if (!await activeIs('Level') || !await tourStep('Level', 0))
        {
            return false;
        }

        const s = await page.evaluate(() =>
        {
            const l = window.__level;
            const d = l.debugInfo();
            const [ a, b ] = l.boardInput.only.map(d.cellToScreen);

            return { a, b, threat: d.threat, start: l.level.startThreat };
        });
        await page.mouse.move(s.a.x, s.a.y);
        await page.mouse.down();
        await page.mouse.move(s.b.x, s.b.y, { steps: 4 });
        await page.mouse.up();

        for (const n of [ 1, 2 ])
        {
            if (!await tourStep('Level', n))
            {
                return false;
            }

            await tap('Level', 'tour-next');
        }

        const before = await page.evaluate(() => window.__level.threat.level);
        await page.waitForTimeout(3500);

        return await tourStep('Level', null) && s.threat === s.start && await page.evaluate((v) => window.__level.threat.level > v && window.__level.boardInput.enabled, before);
    });

    await step('первая заряженная лапка: урок → выбор цвета → удар', async () =>
    {
        await page.evaluate(() => window.__level.debugSetCharge(1));

        if (!await tourStep('Level', 0))
        {
            return false;
        }

        await tap('Level', 'btn-super');
        await page.waitForTimeout(500);
        const p = await page.evaluate(() =>
        {
            const l = window.__level;
            const pos = l.board.cellsOfColor(l.targetColor)[0];

            return l.superMode === 'targeting' && l.debugInfo().cellToScreen(pos);
        });

        if (!p)
        {
            return false;
        }

        await page.mouse.click(p.x, p.y);

        return tourStep('Level', null);
    });

    await step('новинки: ведём в «Персонаж» → шапка надета; «Пропустить» оставляет наклейку «Новое»', async () =>
    {
        const badge = (id) => page.evaluate((id) => window.__game.scene.getScene('Menu').tabBar.badges.has(id), id);
        await openLesson(2);

        if (!await tourStep('Menu', 0) || !await badge('hero'))
        {
            return false;
        }

        await tap('Menu', 'tour-skip');
        const kept = await tourStep('Menu', null) && await badge('hero');

        for (const [ name, n ] of [ [ 'tab-hero', 1 ], [ 'wear-0', 2 ], [ 'wear-action', null ] ])
        {
            await tap('Menu', name);

            if (!await tourStep('Menu', n))
            {
                return false;
            }
        }

        const hat = await page.evaluate(() => JSON.parse(localStorage.getItem('minty.player') ?? '{}').worn?.hat);

        return kept && hat === 'tricorn' && !await badge('hero');
    });

    await step('«Назад» на телефоне: вкладка → карта, уровень → пауза → дальше, результат → карта', async () =>
    {
        await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
        await page.reload();
        await activeIs('Menu', 30000);
        await page.waitForTimeout(600);
        const back = () => page.evaluate(() => window.__back());
        const tab = () => page.evaluate(() => window.__game.scene.getScene('Menu').tab);

        await page.evaluate(() => window.__game.scene.getScene('Menu').tabBar.select('shop'));
        const fromTab = await tab() === 'shop' && await back() && await tab() === 'world' && !await back();

        await startLevel(2);
        const paused = () => page.evaluate(() => window.__level.paused);
        const inLevel = await back() && await paused() && await back() && !await paused();

        await page.evaluate(() => window.__level.finish('won'));
        await activeIs('Result', 15000);
        await page.waitForTimeout(600);

        return fromTab && inLevel && await back() && await activeIs('Menu');
    });

    await step('игра застыла после ошибки → плашка «Перезапустить» → снова карта', async () =>
    {
        const before = errors.length;
        await page.evaluate(() => { window.__game.scene.getScene('Menu').sys.sceneUpdate = () => { throw new Error('smoke crash'); }; });
        await page.waitForSelector('#crash-plate button', { timeout: 5000 });
        // Эту ошибку устроили мы сами.
        errors.length = before;
        await page.click('#crash-plate button');
        await page.waitForFunction(() => !document.getElementById('crash-plate'), null, { timeout: 10000 });

        return activeIs('Menu', 30000);
    });

    await browser.close();
}

main().then(() =>
{
    if (failures.length > 0)
    {
        console.error(`\nПРОВАЛ (${failures.length}):`);
        failures.forEach((f) => console.error(`  ✗ ${f}`));
        process.exit(1);
    }

    console.log('\nВсе переходы между экранами работают.');
    process.exit(0);
}, (e) =>
{
    console.error('Проверка не запустилась:', e.message);
    process.exit(1);
});
