# Смоук-тесты для соло-проекта веб-игры (Phaser 4 + Vite + Vercel): практики, CI, цена/польза

Контекст: один владелец (не профи-программист, работает с ИИ-ассистентом), игра Phaser 4 + Vite, деплой на Vercel из публичного GitHub-репозитория, позже — обёртка Capacitor. Уже есть юнит-тесты Vitest на чистую логику (`src/core`).

## 1. Что такое смоук-тест и что он должен покрывать в игре

### Takeaway
Смоук-тест — короткий набор проверок «билд вообще живой и главное работает», а не полный E2E. Все авторитетные источники советуют держать высокоуровневых (браузерных) тестов минимум и покрывать ими только ключевые пути пользователя; детали — юнит-тестами (которые в проекте уже есть).

### Cited Findings
- Смоук-тест (он же build verification test / confidence testing) — проверка после сборки, что критичные функции работают; если он падает, дальнейшее тестирование останавливается; прохождение не означает отсутствия багов — [Wikipedia: Smoke testing](https://wikipedia.com/wiki/Build_verification_test); [TechTarget](https://www.techtarget.com/searchsoftwarequality/definition/smoke-testing)
- Определение ISTQB (цитируется Tricentis): набор тестов, покрывающий основную функциональность системы, чтобы понять, работает ли она, до начала планового тестирования; типичные примеры — «приложение открывается, ключевые страницы грузятся» — [Tricentis](https://www.tricentis.com/learn/smoke-testing)
- Мартин Фаулер: E2E-тесты дают «наибольшую уверенность», но «требуют много поддержки и работают медленно»; «из-за высокой стоимости поддержки число end-to-end тестов надо сократить до абсолютного минимума»; покрывать «пользовательские пути, определяющие ключевую ценность продукта»; «всё сверх этого скорее принесёт больше боли, чем пользы»; краевые случаи уже покрыты нижними уровнями — «нет нужды повторять их наверху» — [Fowler, The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)
- Google Testing Blog (2015, «Just Say No to More End-to-End Tests»): пирамида с основной массой юнит-тестов (часто цитируемое соотношение 70/20/10 — юнит/интеграция/E2E); E2E лучше имитируют пользователя, но это преимущество «быстро перевешивается» медленной обратной связью, флаки и трудностью локализации поломки — [Google Testing Blog](https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html) (примечание: в выгруженном тексте сам абзац с 70/20/10 не попал, цифра взята из цитат в комментариях)
- Kent C. Dodds, «Write tests. Not too many. Mostly integration.»: «тестовый кубок» — основание из статических проверок (TypeScript/ESLint), основная масса — интеграционные, сверху немного E2E; чем выше слой, тем выше «коэффициент уверенности», но и цена; гонка за 100% покрытия даёт убывающую отдачу (порог ~70% автор сам называет условным) — [Kent C. Dodds](https://kentcdodds.com/blog/write-tests)

### Inferences
- Для этой игры у «статического основания» уже есть `tsc` (в `npm run build`) и юнит-тесты Vitest — это самые дешёвые слои. Смоук-тест — тонкая верхушка: 1–3 браузерных сценария.
- Разумный состав смоука для Phaser-игры (вывод из определений выше, а не из конкретного источника): (1) страница открывается, Phaser стартует, canvas создан; (2) Boot → Preload → карта уровней доходит до готового состояния; (3) вход в уровень 1, сцена Level активна; (4) одна гарантированная ходка/свап или прямой вызов `finish('won')` через дев-хук → сцена Result; (5) возврат на карту; (6) на всём пути нет `pageerror` и `console.error`. Не проверять пиксели/визуал и баланс.
- Проверку «нет ошибок в консоли» в Playwright делают через события `page.on('pageerror')` и `page.on('console')` (у Page также есть методы `pageErrors()`/`consoleMessages()`, возвращающие до 200 последних записей) — [Playwright Page API](https://playwright.dev/docs/api/class-page)

### Gaps
- Не нашёл авторитетного источника, специально про смоук-тесты HTML5/Phaser-игр (состав сценариев выше — вывод).
- Полный текст абзаца Google 2015 про 70/20/10 не прочитан напрямую.

## 2. Причины флаки (нестабильности) и как их избежать

### Takeaway
Главные причины — тайминги, анимации, общий state и окружение браузера. Лечится ожиданием состояния (а не фиксированных пауз), изоляцией тестов, ограниченными ретраями с трейсами и — для WebGL-игры — явной настройкой рендера в headless Chromium.

### Cited Findings
- Google: около 1,5% всех прогонов тестов дают «флаки»-результат; почти 16% тестов имеют некоторую нестабильность (флаки = и проход, и падение на одном и том же коде) — [Google Testing Blog, 2016, Flaky Tests at Google](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html) (цифры подтверждены через сниппеты и вторичные источники, напр. [arXiv 2212.00908](https://arxiv.org/pdf/2212.00908.pdf); сам текст статьи в выгрузке не открылся)
- Google: перезапуски применяются только к тестам, помеченным как флаки, или по запросу; флаки встречаются везде, «вероятно с перекосом в сторону UI-тестов» (не количественно) — [Google Testing Blog, комментарии авторов](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html)
- Google (2017): более крупные тесты (больше бинарник/ресурсы) флакуют чаще; когда стабильный тест становился флаки из-за изменения кода, в 1/6 случаев причиной был реальный баг в продакшен-коде — [Where do our flaky tests come from?](https://testing.googleblog.com/2017/04/where-do-our-flaky-tests-come-from.html) (данные из ответов автора в комментариях)
- Фаулер: E2E «печально известны флаки», часто ложноположительные; причины — «особенности браузеров, тайминги, анимации, неожиданные всплывающие диалоги» — [Fowler](https://martinfowler.com/articles/practical-test-pyramid.html)
- Playwright best practices: использовать web-first assertions (`await expect(locator).toBeVisible()`) — они ждут, пока условие станет истинным; ручная проверка `expect(await locator.isVisible()).toBe(true)` «не будет ждать ни секунды»; у локаторов авто-ожидание и проверки actionability; тесты полностью изолированы (своё хранилище, cookies); внешние зависимости мокать; для разборов падений на CI — trace viewer, трейс писать на первом ретрае (не на всех тестах — дорого) — [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- Playwright retries: падающий тест перезапускается в новом worker-процессе и свежем браузере; итог делится на passed / flaky («упал в первый раз, прошёл при ретрае») / failed — [Playwright Retries](https://playwright.dev/docs/test-retries)
- WebGL в headless Chromium: по умолчанию headless Chrome не использует GPU, WebGL идёт программно («Software only, hardware acceleration unavailable», рендерер SwiftShader) — [Chrome for Developers](https://developer.chrome.com/blog/supercharge-web-ai-testing?hl=en)
- Chromium убирает автоматический откат WebGL на SwiftShader: предупреждения с Chrome 130, удаление на десктопе ориентировочно в Chrome 137 — создание WebGL-контекста будет падать; сценарий «тесты на headless/без GPU» остаётся поддержанным через флаг `--enable-unsafe-swiftshader` — [blink-dev: Intent to Remove SwiftShader Fallback](https://groups.google.com/a/chromium.org/g/blink-dev/c/yhFguWS_3pM)
- Firefox headless не поддерживает WebGL — [Mozilla bug 1375585](https://bugzilla.mozilla.org/show_bug.cgi?id=1375585)

### Inferences
- Для игры на canvas у Playwright нет DOM-локаторов внутри поля — ждать надо **состояния игры** через дев-хук: напр. `await page.waitForFunction(() => window.__game?.scene.isActive('Level'))` или `expect.poll(...)`, а не `waitForTimeout(3000)`. Анимации (падения, каскады, слоумо, штамп печати) — главный источник флаки; лучше, чтобы хук давал признак «поле в покое».
- Детерминизм: случайность поля и генератора уровней должна задаваться сидом в тестовом режиме (у проекта `generateLevel` уже детерминирован; заполнение поля — проверить).
- Запускать только Chromium (Firefox headless без WebGL); в CI передавать `--enable-unsafe-swiftshader` в `launchOptions.args`, либо как запасной вариант — Phaser `type: AUTO` упадёт на Canvas-рендер (это поведение Phaser не проверено в этом исследовании).
- Ретраи: 1–2 ретрая только в CI; если тест стал «flaky» — разбирать по трейсу, а не множить ретраи.

### Gaps
- Точная версия Chrome, где SwiftShader-фоллбек реально удалён, и поведение текущего Chromium из Playwright (headless shell vs new headless) — не проверено на декабрь 2026.
- Не проверено, падает ли Phaser 4 при `AUTO` на Canvas-рендерер при отсутствии WebGL.

## 3. Как держать тестовые хуки (window.__game) вне продакшена

### Takeaway
Vite статически подставляет `import.meta.env.DEV`/`PROD` на этапе сборки, и код внутри `if (import.meta.env.DEV)` вырезается из прод-бандла. Но смоук против прод-сборки тогда хуков не увидит — нужен отдельный «тестовый» режим сборки или смоук против dev/preview.

### Cited Findings
- Vite: константы `import.meta.env.*` «статически заменяются при сборке, чтобы tree-shaking работал»; код внутри `if (import.meta.env.DEV)` «будет удалён (tree-shaken) в прод-сборках» — [Vite: Env Variables and Modes](https://vite.dev/guide/env-and-mode)
- Vite: переменные с префиксом `VITE_` попадают в клиентский код; не класть туда секреты (API-ключи, пароли) — для секретов нужен бэкенд/serverless — [Vite: Env Variables and Modes](https://vite.dev/guide/env-and-mode)
- Playwright: трейсы, HTML-отчёты и консольные логи могут содержать чувствительные данные — загружать только в доверенные хранилища артефактов — [Playwright CI intro](https://playwright.dev/docs/ci-intro)

### Inferences
- Варианты: (а) хуки только под `import.meta.env.DEV` (как сейчас), смоук гоняется против `vite` dev-сервера или против сборки в отдельном режиме, напр. `vite build --mode test` + проверка `import.meta.env.MODE === 'test'` (или `VITE_E2E=1`); (б) прод-сборка проверяется отдельно «чёрным ящиком» (загрузилась, нет ошибок, canvas есть). Комбинация (а)+(б) — оптимум.
- Безопасность: хуки в игре без бэкенда не дают доступа к чужим данным, худшее — читер может открыть уровни/поставить себе звёзды в своём localStorage. Это низкий риск сейчас, но при появлении покупок/рекламных наград (Capacitor + RevenueCat) любые хуки, меняющие прогресс или валюту, в прод попадать не должны. Простая страховка — в CI после `npm run build` грепнуть `dist/` на `__game`/`__level` и падать, если найдено.
- Публичный репозиторий: в workflow не нужны секреты для смоука против локальной сборки; не загружать трейсы с личными данными.

### Gaps
- Не найдено источников с инцидентами безопасности именно из-за дебаг-глобалов в браузерных играх.

## 4. Playwright в GitHub Actions и блокировка деплоя на Vercel; стоимость

### Takeaway
Для публичного репозитория GitHub Actions на стандартных раннерах бесплатны. Простейшая схема — workflow на push/PR: `npm ci` → тесты Vitest → build → Playwright (только Chromium). Заблокировать выкладку на прод при падении можно через Vercel Deployment Checks (импорт результатов GitHub Actions) — прод-деплой собирается, но не назначается на домен, пока проверки не зелёные.

### Cited Findings
- Официальный workflow Playwright: `ubuntu-latest`, `actions/checkout@v6`, `actions/setup-node@v6` (node lts/*), `npm ci`, `npx playwright install --with-deps`, `npx playwright test`, загрузка `playwright-report/` через `actions/upload-artifact@v5` (`if: ${{ !cancelled() }}`, хранение 30 дней); вместо таймаута на job советуют `globalTimeout` в конфиге, чтобы отчёт всё равно сформировался — [Playwright: Setting up CI](https://playwright.dev/docs/ci-intro)
- Playwright best practices: гонять тесты на каждый коммит/PR, на Linux (дешевле), ставить только нужные браузеры: `npx playwright install chromium --with-deps` — [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- `webServer` в `playwright.config.ts` сам поднимает сервер (`command`, `url`, `reuseExistingServer: !process.env.CI`, `timeout`, по умолчанию 60 с) — [Playwright: Web server](https://playwright.dev/docs/test-webserver)
- GitHub: стандартные GitHub-hosted раннеры бесплатны в публичных репозиториях; для приватных на GitHub Free — включено $12 вычислений в месяц (Linux 2-core — $0.006/мин, т.е. ~2000 мин — оценка; Windows $0.010, macOS $0.062) — [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- Vercel Deployment Checks: «Vercel будет удерживать каждый прод-деплой, пока все обязательные проверки не пройдут, прежде чем назначить его на ваши прод-домены»; источники проверок — Vercel CI, нативные (lint/typecheck по скриптам `package.json`), **GitHub Checks** (импорт статусов коммита/результатов GitHub Actions), интеграции Marketplace; обход — кнопка Force Promote; требование — проект связан через Vercel for GitHub и включён автоматический alias продакшена; имена job'ов — идентификаторы проверок (переименовал job — обнови настройку), не использовать одинаковые имена job'ов в разных workflow — [Vercel: Deployment Checks](https://vercel.com/docs/deployment-checks) (обновлено 2026-08-11)
- Vercel CI (новый продукт): умеет ждать деплой коммита и гонять Playwright против его URL (`VERCEL_DEPLOYMENT_URLS`), работает с Deployment Protection; но гайд рассчитан на монорепо с Turborepo (`turbo.json`, тег `ci:oidc:deployments`), платный по своей тарификации — [Vercel: Running E2E tests in Vercel CI](https://vercel.com/docs/ci/guides/end-to-end-tests)
- Для тестов против самого деплоя через GitHub Actions Vercel поддерживает `repository_dispatch`-событие `vercel.deployment.ready` и экшен `vercel/repository-dispatch/actions/status@v1` для статуса — [Vercel: Deployment Checks](https://vercel.com/docs/deployment-checks)
- GitHub required status checks: изменения в защищённую ветку требуют статуса `successful`/`skipped`/`neutral`; по умолчанию админы могут обходить правила, если не включено «Do not allow bypassing» — [GitHub: About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

### Inferences
- Для этого проекта (пуш прямо в `main`, без PR) branch protection мало что даёт — пользователь админ и пушит напрямую. Практичнее Vercel Deployment Checks с GitHub-проверкой: пуш → Vercel собирает → ждёт зелёный GitHub Actions job (тесты + build + смоук против локального `vite preview`) → только тогда выкладывает на домен. Альтернатива без настроек Vercel — просто запускать `npm run smoke` локально перед пушем (ИИ-ассистент может делать это сам по правилу в CLAUDE.md).
- Время: `npm ci` + установка Chromium с зависимостями + сборка + 1–3 сценария — по опыту порядка 2–4 минут на прогон (оценка, не из источника). Кэширование браузеров Playwright сокращает время.
- Стоимость для публичного репо — 0; если репо станет приватным — ~$12/мес включённых вычислений обычно хватает соло-проекту.

### Gaps
- На каких тарифах Vercel (Hobby/Pro) доступны Deployment Checks — на странице документации не указано; проверить в дашборде проекта.
- Точное время прогона Playwright в GitHub Actions для подобного проекта — источника нет.
- Ведёт ли себя Vercel Deployment Checks корректно при прямых пушах в `main` без PR — в доках явно описан именно этот поток (push/merge → prod build → checks), но на практике не проверено.

## 5. Цена/польза автотестов для маленьких команд и соло-разработчиков

### Takeaway
Сильных количественных данных именно по соло-разработчикам не нашлось. Консенсус экспертов: высокоуровневые тесты дорогие в поддержке и флакуют, поэтому их должно быть очень мало и только на критический путь; наибольшая отдача — от дешёвых слоёв (типы, юнит-тесты) плюс одного-двух смоук-сценариев.

### Cited Findings
- «Чем выше уровень — тем меньше тестов»; E2E — минимум, только ключевые пути — [Fowler](https://martinfowler.com/articles/practical-test-pyramid.html)
- Тесты должны давать уверенность, а не становиться обузой; убывающая отдача от погони за покрытием; маленьким переиспользуемым библиотекам 100% покрытие оправдано, т.к. поломка бьёт по многим — [Kent C. Dodds](https://kentcdodds.com/blog/write-tests)
- Флаки-тесты — системная проблема даже у Google (16% тестов) — значит, каждый лишний E2E-тест несёт налог на поддержку — [Google Testing Blog 2016](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html)
- Но флаки иногда указывают на реальный баг (1/6 случаев у одной команды Google) — игнорировать их нельзя — [Google Testing Blog 2017](https://testing.googleblog.com/2017/04/where-do-our-flaky-tests-come-from.html)

### Inferences
- Для соло-владельца с ИИ-ассистентом смоук особенно полезен: ИИ правит много файлов сразу, и «чёрный экран после загрузки» или исключение в сцене — ровно тот класс поломок, который юнит-тесты `src/core` не ловят, а `tsc` пропускает (ошибки рантайма Phaser, порядок загрузки текстур, сцены).
- Рекомендованный объём: 1 файл, 1–3 теста, < 1 минуты выполнения локально; не тестировать визуал, звук, баланс; если тест начинает флакать чаще раза в месяц — чинить ожидание или удалять.

### Gaps
- Не найдено исследований/опросов с цифрами ROI автотестов для инди/соло-разработчиков игр.

## 6. Глобальные обработчики ошибок, экран восстановления и сервисы ошибок (Sentry)

### Takeaway
Ловить ошибки в проде нужно двумя слушателями — `error` и `unhandledrejection` — и показывать игроку «Что-то пошло не так — перезапустить» вместо чёрного экрана. Sentry бесплатно даёт 5 000 ошибок и 1 пользователя, но собирает IP по умолчанию — для детской казуалки и сторов это надо учитывать в политике приватности.

### Cited Findings
- `unhandledrejection` срабатывает на глобальном объекте, когда отклонённый Promise не имеет обработчика; полезен «для отладки и запасной обработки неожиданных ситуаций»; событие отменяемое (`preventDefault()` убирает вывод в консоль); отклонения из кросс-доменных скриптов не ловятся — [MDN: unhandledrejection](https://developer.mozilla.org/en-US/docs/Web/API/Window/unhandledrejection_event)
- Событие `error` на window ловит необработанные синхронные ошибки, но не отклонённые промисы — нужен отдельный слушатель (общеизвестно; на странице MDN unhandledrejection это прямо не расписано) — [MDN: unhandledrejection](https://developer.mozilla.org/en-US/docs/Web/API/Window/unhandledrejection_event)
- Sentry Developer (бесплатно): 5k ошибок, 1 пользователь, 50 записей сессий (replays), хранение 30 дней — [Sentry Pricing](https://sentry.io/pricing/)
- Sentry JS SDK автоматически сообщает об ошибках и неперехваченных исключениях после `Sentry.init()`; для читаемых стеков — загрузка source maps (`npx @sentry/wizard@latest -i sourcemaps`); по умолчанию SDK собирает данные пользователя вроде IP, настраивается опцией `dataCollection`; значения под чувствительными ключами маскируются — [Sentry JavaScript docs](https://docs.sentry.io/platforms/javascript/)

### Inferences
- Обработчики `error`/`unhandledrejection` ставить в `main.ts` до создания Phaser.Game; в них — показать простой DOM-оверлей (не через Phaser, т.к. он может быть сломан) с кнопкой «Перезапустить» (`location.reload()`), прогресс в localStorage не трогать. Этот же оверлей — удобная цель для смоука: тест падает, если оверлей появился.
- Sentry — опционально и позже: для проекта без бэкенда и с будущими сторами это ещё один обработчик персональных данных (IP) → нужно упомянуть в политике приватности и App Privacy/Data safety; выключить сбор IP. Пока игра на Vercel для тестов — достаточно своего оверлея + смоука.
- В Capacitor-обёртке (позже) у Sentry есть отдельный SDK — не исследовано.

### Gaps
- Не проверено, как Sentry ведёт себя с Phaser (ошибки внутри requestAnimationFrame-цикла ловятся глобальными обработчиками — предположение).
- Бесплатные альтернативы Sentry (напр., собственный эндпойнт) не изучались.
