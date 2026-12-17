# Инструменты ИИ-проверки UI/UX для экранов мобильной игры (Claude Code, скриншоты, HTML-макеты)

> Заметки исследователя, 2026-12-16. Ограничение среды: в этой облачной сессии WebFetch не открывал внешние сайты (vibehackers.io, cdn.jsdelivr.net, attentioninsight.com — «host not allowed»), а `gh api` не пускал к чужим репозиториям. Поэтому всё ниже опирается на поисковые выдержки (WebSearch) и на локально установленный скил huashu-design. README репозиториев целиком не прочитаны — числа звёзд/правил и команды установки стоит перепроверить перед установкой.

## Какие скилы / плагины / MCP-серверы Claude Code существуют для UI/UX-критики, дизайн-ревью и проверки доступности? Какие надёжны и поддерживаются?

### Takeaway
Самый «официальный» вариант — плагин `design` от Anthropic (репозиторий anthropics/knowledge-work-plugins) со скилами `design-critique` (принимает скриншот) и `accessibility-review` (WCAG 2.1 AA, мишени касания 44×44). Для «снять скриншот → разобрать» хорошо подходят Playwright (уже есть в среде) или Playwright MCP плюс зрение Claude. Уже установленный в проекте huashu-design умеет ревью с оценкой по шкале. Остальное — сторонние скилы разного качества; ui-ux-pro-max — справочник для создания дизайна, а не инструмент ревью.

### Cited Findings
**Официальное (Anthropic):**
- Плагин `design` в anthropics/knowledge-work-plugins содержит `design-critique` (структурный разбор: удобство, иерархия, единообразие; вход — ссылка Figma, скриншот или описание; есть раздел доступности: контраст, мишени касания, читаемость) и `accessibility-review` (аудит по WCAG 2.1 AA, мишени касания от 44×44 CSS px, находки делятся на critical/major/minor) — [Tessl: design-critique](https://tessl.io/registry/skills/github/anthropics/knowledge-work-plugins/design-critique); [Tessl: accessibility-review](https://tessl.io/registry/skills/github/anthropics/knowledge-work-plugins/accessibility-review); [mcpservers.org](https://mcpservers.org/agent-skills/anthropic/design-critique)
- Установка: `/plugin marketplace add anthropics/knowledge-work-plugins`, затем `/plugin install design@knowledge-work-plugins`. Названия команд в разных каталогах разные (/critique и /accessibility против /design-critique и /accessibility-review), то есть зависят от версии — [agenticskills.io](https://agenticskills.io/skills/anthropic-design); [Tessl](https://tessl.io/registry/skills/github/anthropics/knowledge-work-plugins)
- Сторонний реестр Tessl: accessibility-review прошёл 10 из 11 проверок (предупреждение про неизвестный ключ frontmatter); у design-critique тестовые сценарии не прогонялись и есть рекомендательная пометка по безопасности — [Tessl: accessibility-review](https://tessl.io/registry/skills/github/anthropics/knowledge-work-plugins/accessibility-review); [Tessl: design-critique](https://tessl.io/registry/skills/github/anthropics/knowledge-work-plugins/design-critique)
- Статья UX Planet пишет, что для скриншотов Claude обычно включает этот скил и выдаёт отчёт: общее впечатление, удобство, визуальная иерархия, доступность (статья платная, видна только выдержка) — [UX Planet](https://uxplanet.org/design-critique-with-claude-code-7628e74f95a1)

**Уже установлен в проекте:**
- huashu-design (MIT, `/home/user/rescue/.claude/skills/huashu-design`): в маршрутах SKILL.md «评审、打分 / хорошо ли выглядит» ведут в `references/critique-guide.md` (221 строка) — оценка 1–10 по пунктам: концепция (больший вес; если концепция ≤5, итог не выше 6.0), соответствие стилю, визуальная иерархия (например, заголовок крупнее текста хотя бы в 2,5 раза, проверка прищуром), качество исполнения и т. д. — локальный файл `.claude/skills/huashu-design/references/critique-guide.md` (прочитан в этой сессии)

**Сторонние скилы (проверены только по описаниям в каталогах):**
- `design-critique` (ArnavPuri/designskills): разбирает веб-страницу, HTML/React, скриншот или кадр Figma по повторяемому порядку: снимок через Playwright, автоматические проверки доступности и стиля, оценка. `npx skills add ArnavPuri/designskills --skill "design-critique" -g -a claude-code -y` — [vibehackers.io](https://vibehackers.io/claude-code/skills/design-critique) (страница видна только в поиске)
- `design-review` (julianoczkowski/designer-skills): разбор по дизайн-брифу и коду; нужны скриншоты запущенного приложения. `npx skills add julianoczkowski/designer-skills --skill design-review --agent claude-code` — [claudemarketplaces.com](https://claudemarketplaces.com/skills/julianoczkowski/designer-skills/design-review); [claudepluginhub](https://claudepluginhub.com/skills/julianoczkowski-designer-skills/design-review)
- `design-review-loop`: цикл «скриншот Playwright → разбор → правка» по критериям качества — [claudskills.com](https://claudskills.com/skills/design-review-loop/)
- `ui-design-review` (madappgang): шаблоны запросов для разбора скриншотов через Gemini (сравнение с макетом) — нужен ключ Gemini, данные уходят в Google — [playbooks.com](https://playbooks.com/skills/madappgang/claude-code/ui-design-review)
- `ui-design-review` (ravidorr) — есть в Smithery, подробностей нет — [Smithery](https://smithery.ai/skills/ravidorr/ui-design-review)

**ui-ux-pro-max (nextlevelbuilder/ui-ux-pro-max-skill, MIT, в основном Python):**
- Это база для поиска стилей, палитр, пар шрифтов, типов графиков и UX-правил под разные стеки, работает через Python-скрипт поиска; включается при работе над UI. Установка: `claude plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill && claude plugin install ui-ux-pro-max@ui-ux-pro-max-skill` или `npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max` — [GitHub](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill); [Smithery](https://smithery.ai/skills/nextlevelbuilder/ui-ux-pro-max)
- Популярность в источниках расходится: 10 922 звезды против 127 450 — [ecosyste.ms](https://awesome.ecosyste.ms/projects/github.com%2Fnextlevelbuilder%2Fui-ux-pro-max-skill); [поисковая выдержка, источник неясен] — числу верить нельзя.

**Playwright MCP (Microsoft):**
- `--mobile` эмулирует обычный телефон (Pixel 10 в Chromium, iPhone 17 в WebKit), `--device` и `--viewport-size` задают устройство или размер — [playwright.dev](https://playwright.dev/mcp/configuration/options)
- Скриншот (`browser_take_screenshot`) — только чтобы смотреть; действовать по нему нельзя, для действий нужен `browser_snapshot`. Microsoft советует ИИ-агентам для программирования вариант CLI+SKILLS вместо MCP — [README playwright-mcp](https://github.com/mcp/microsoft/playwright-mcp)
- Эмуляция в браузере не доказывает, как страница выглядит на настоящем телефоне — [macmyths](https://macmyths.com/how-to-set-screenshot-size-in-playwright-mcp/)

**Attention Insight MCP:** у Attention Insight есть страница «Attention Insight MCP» (тепловые карты внимания из чата) — [attentioninsight.com/technology](https://attentioninsight.com/technology/) (страница видна только в поиске, подробности не проверены)

### Inferences
- Для этого проекта первый практичный шаг — плагин `design` от Anthropic (бесплатный, официальный, принимает скриншоты) плюс уже установленный huashu-design. Готовый скрипт `scripts/smoke.mjs` с Playwright даёт скриншоты «как на iPhone», поэтому отдельный MCP не обязателен.
- Ни один найденный скил не заточен под игры: все проверяют сайты и приложения (формы, навигация, WCAG). Ощущения от игры (читаемость поля, соразмерность HUD, сочность) они разберут только в общих словах. Набор вопросов про игру придётся задавать вручную (например, лапка-шкала слишком крупная?).
- Сторонние скилы — это текстовые инструкции разного качества; перед установкой прочитать SKILL.md (некоторые запускают скрипты).

### Gaps
- Не удалось прочитать README и SKILL.md (сеть закрыта): неизвестны дата последних обновлений, число звёзд и точный порядок работы designskills/designer-skills.
- Нет независимых сравнений этих скилов между собой.
- Не найдено ни одного скила/MCP, созданного именно для UX-разбора мобильных игр.

## Сервисы ИИ-критики по скриншоту (Uizard, Attention Insight, VisualEyes, Expoze, Neurons Predict, Baymard UX-Ray, плагины Figma): цена, бесплатный уровень, польза для игровых экранов

### Takeaway
Сервисы делятся на «предсказатели внимания» (тепловая карта, куда посмотрят первым: Attention Insight, Expoze, Neurons) и «проверку по правилам» (Baymard UX-Ray — только интернет-магазины). Для экрана игры полезны только тепловые карты, и то как быстрый взгляд со стороны: «замечают ли цель и лапку-шкалу». Бесплатно попробовать дёшево только в Expoze (5 изображений). Все требуют загружать скриншоты на чужой сервер.

### Cited Findings
- **Attention Insight**: начальный тариф Solo ~$23 в месяц (1 место, 20 кредитов, водяной знак); бесплатного тарифа нет, пробный период 14 дней (по данным каталогов; цифры в каталогах расходятся от $23 до $375 в месяц) — [Capterra](https://www.capterra.com/p/184334/Attention-Insight/); [SaaSworthy](https://www.saasworthy.com/product/attention-insight/pricing); [AlternativeTo](https://alternativeto.net/software/attention-insight/about)
- Attention Insight заявляет точность тепловых карт 92,5% против настоящего отслеживания взгляда (по исследованию MIT) и до 96% — это заявления самой компании — [поисковая выдержка по сайту attentioninsight.com](https://attentioninsight.com/technology/)
- **Expoze**: бесплатный тариф Freemium (5 изображений, плагин, 200 МБ), платный Core — $29 в месяц (проверено в октябре 2026) — [ToolRadar](https://toolradar.com/tools/expoze/pricing)
- **Neurons Predict**: TrustRadius — от $5 000 в год, бесплатной версии нет, есть пробная; Capterra/Software Advice — «от €1» и есть бесплатная версия; противоречие не разрешено — [TrustRadius](https://www.trustradius.com/products/neurons-predict/pricing); [Capterra](https://www.capterra.com/p/233868/Predict/)
- **Baymard UX-Ray**: сделан для интернет-магазинов; ИИ только узнаёт элементы, оценку дают заранее написанные правила по исследованиям Baymard; заявлена точность 95% против экспертов-людей (берут только правила с точностью ≥95%); есть плагин Figma — [Baymard: 2026 progress](https://baymard.com/blog/ux-ray-progress-2026); [Baymard: AI heuristic evaluations](https://baymard.com/blog/ai-heuristic-evaluations); [UX-Ray для Figma](https://ask.baymard.com/help-center/ux-ray-for-figma)
- Цена UX-Ray противоречива: «от $700 в месяц ($8 400 в год) на 3 пользователей» против «цена по запросу» — [Baymard LP pricing](https://baymard.com/lp/pricing); [Baymard pricing](https://baymard.com/pricing)
- Baymard ссылается на исследование Microsoft (март 2025): у четырёх других ИИ-инструментов UX точность 50–75% (в подкасте NN/g — 50–70%) — [Baymard](https://baymard.com/blog/ai-heuristic-evaluations); [NN/g](https://www.nngroup.com/articles/baymard-ai-tool-accuracy/)
- Обзоры отделяют предсказатели внимания (тепловые карты, «ясность») от письменной критики; ИИ-критику советуют считать «проверкой перед вылетом», а не заменой человека — [Lilach Bullock](https://www.lilachbullock.com/best-ai-design-feedback-tools/)
- Работа Университета Западного Лондона: поставщики часто заявляют, что их инструменты совпадают с отслеживанием взгляда, но основание для этого редко показывают — [UWL repository](https://repository.uwl.ac.uk/id/eprint/14769/11/OlsenD_The%20algorithmic%20gaze_VoR_PDFA.pdf)
- Предсказатели внимания не заменяют настоящее отслеживание взгляда и исследования с людьми; записи сессий нет — [itechguides](https://www.itechguides.com/products/attention-insight/)
- **VisualEyes**: в поиске не найдено ничего актуального (возможно, закрыт или переименован) — поиск без результатов.
- **Game UI Database** (не ИИ, а справочник): бесплатный каталог около 55 000 скриншотов и 1 700+ видео интерфейсов из 1 341 игры (версия 2.0, август 2024); фильтры по типу экрана, элементам HUD, цвету — [Game Developer](https://gamedeveloper.com/design/game-ui-database-relaunches-with-new-features-video-support-and-over-55-000-screenshots); [Creative Bloq](https://www.creativebloq.com/3d/video-game-design/game-ui-database-20-is-the-ultimate-free-reference-tool-for-game-designers)

### Inferences
- Модели внимания обучены в основном на сайтах, рекламе и упаковке; к яркому игровому полю 7×8 с движением их выводы переносятся слабо (статичный кадр не покажет анимацию, а именно она тянет взгляд в игре). Использовать только для вопросов вроде «видна ли цель на заставке».
- Baymard UX-Ray для игры бесполезен (правила для магазинов) и дорогой.
- Game UI Database — дешёвый способ проверить теорию «лапка крупновата»: сравнить размеры шкал супер-приёма в Royal Match, Candy Crush и др. (правда, это мнение «как у других», а не данные).
- Приватность: скриншоты уходят на чужие серверы. Для неопубликованной игры риск невелик, но в бесплатном тарифе Attention Insight есть водяной знак, а условия хранения не изучены.

### Gaps
- Не удалось открыть страницы цен (сеть закрыта) — все цены из каталогов, расходятся.
- Не найдено ни одной проверки тепловых карт именно на игровых экранах.
- Uizard и ИИ-функции Figma не исследовались подробно (мало результатов в рамках бюджета поиска); по Uizard нет данных о функции «критики».

## Проверка доступности и размеров мишеней касания по скриншотам или HTML (axe, Lighthouse, Accessibility Scanner, WCAG target size)

### Takeaway
Обычные проверщики (axe, Lighthouse) смотрят на DOM-элементы, а игра на Phaser рисует всё на одном `<canvas>` — кнопки внутри холста они почти наверняка не увидят. Размеры мишеней игры правильнее проверять своим скриптом: взять координаты кнопок сцены (в smoke уже есть зоны `tab-<id>`) и сравнить с нормами 44 pt (Apple) / 48 dp (Google) / 24 CSS px (WCAG 2.2 AA). Accessibility Scanner для Android тоже смотрит на View-элементы, а не на пиксели холста.

### Cited Findings
- Правило axe-core `target-size` проверяет WCAG 2.2 SC 2.5.8 (AA): мишень не меньше 24×24 CSS px (или с достаточным расстоянием до соседних); при появлении в axe-core 4.5 было выключено по умолчанию, нужен набор правил WCAG 2.2 — [Deque University](https://dequeuniversity.com/rules/axe/4.8/target-size); [Deque blog](https://www.deque.com/fr/blog/axe-core-4-5-first-wcag-2-2-support-and-more/); [W3C Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- Apple: элементы управления не меньше 44×44 pt — [Apple Design Tips](https://developer.apple.com/design/tips); Material Design — 48×48 dp (≈9 мм; по вторичным источникам); WCAG 2.5.5 (AAA) — 44×44 CSS px — [Smashing Magazine](https://smashingmagazine.com/2024/07/getting-bottom-minimum-wcag-conformant-interactive-element-size/); [Adrian Roselli](https://adrianroselli.com/2019/06/target-size-and-2-5-5.html)
- Android Accessibility Scanner отмечает кликабельные View меньше 48×48 dp (32×32 у края экрана/в клавиатуре); порог можно менять; результаты — скриншоты с оранжевыми рамками; не заменяет ручную проверку — [Google Support: Touch target size](https://support.google.com/accessibility/android/answer/7101858); [Get started](https://support.google.com/accessibility/android/answer/6376570?hl=en)
- Мишень касания может быть больше видимого значка за счёт отступов — [Google Support](https://support.google.com/accessibility/android/answer/7101858)
- Game Accessibility Guidelines (бесплатно, есть чек-лист в Excel): высокий контраст текста/UI и фона, крупные и разнесённые элементы касания на маленьких экранах (уровень Intermediate); советуют сверяться уже на этапе дизайна — [gameaccessibilityguidelines.com](https://gameaccessibilityguidelines.com/); Xbox Accessibility Guidelines — чек-лист для тестировщиков, но не для подтверждения соответствия законам — [Microsoft Learn](https://learn.microsoft.com/en-us/gaming/accessibility/guidelines)
- В разборе доступности мобильных игр упоминается Accessibility Inspector Apple для проверки элементов на разных устройствах — [Game Developer](https://www.gamedeveloper.com/game-platforms/accessibility-heuristics-and-evaluation-criteria-for-mobile-games)

### Inferences
- То, что axe/Lighthouse не видят содержимое `<canvas>`, следует из того, что они проверяют DOM; прямого подтверждения в найденных источниках нет (поиск по Lighthouse+canvas ничего не дал) — считать вероятным, но непроверенным.
- Для игры 720×1280, растянутой на экран ~390 CSS px шириной, коэффициент ≈0,54: кнопка 88 единиц игры ≈ 48 CSS px. Свой скрипт на Playwright (по образцу smoke) может перебрать интерактивные объекты сцены и вывести их размеры в CSS px — это надёжнее любого ИИ.
- Контраст текста на скриншоте можно мерить пипеткой по пикселям (формула WCAG), это детерминированно.

### Gaps
- Не найдено готового инструмента, который ищет мишени касания на картинке (скриншоте) без DOM.
- Не проверено, видит ли Lighthouse что-либо внутри canvas.

## Что реально надёжно, а что — хайп?

### Takeaway
Надёжно: правила с числами (размер мишени, контраст, «прищур») и проверки по коду/координатам. Полезно как «второе мнение»: разбор скриншота языковой моделью — находит часть проблем, особенно про оформление и единообразие, но пропускает много того, что видят эксперты, и придумывает ложные проблемы. Слабо обосновано: обещания «точность 92–96% как у отслеживания взгляда». Ни один ИИ не ответит, «великовата ли лапка» для детей — это решает тест на живых игроках (5–6 человек, лучше дети).

### Cited Findings
- Guerino и др. (2025): GPT-4o на скриншотах веб-систем нашёл лишь 21,2% проблем, найденных тремя экспертами, но добавил 27 новых; лучше всего — эстетика/минимализм и «соответствие реальному миру», хуже — гибкость, контроль и свобода пользователя — [arXiv 2506.16345](https://arxiv.org/abs/2506.16345v1)
- Zhong, McDonald, Hsieh (2025): синтетическая оценка GPT-4 нашла 73% и 77% проблем в двух приложениях против 57% и 63% у пяти экспертов вместе; сильна в единообразии раскладки; часто неверно понимает картинки (42% «не-проблем» в одном приложении — из-за неузнанных элементов) и ругает стандартные решения; стабильна во времени, а люди к концу устают (−31,6%). GPT-4 оказался лучше Gemini-1.5-pro и Claude 3.5 Sonnet — [arXiv 2507.02306](https://arxiv.org/html/2507.02306v1); [обзор themoonlight](https://www.themoonlight.io/review/synthetic-heuristic-evaluation-a-comparison-between-ai-and-human-powered-usability-evaluation)
- Duan и др. (2024): GPT-4 в основном точен на плохих макетах, но после правок, которые улучшили дизайн, работает хуже — не годится как инструмент для многократных итераций — [arXiv 2403.13139](https://arxiv.org/html/2403.13139v1)
- По пересказу Guerino и др. (оригинал не проверен), GPT-4o не нашёл больше проблем, чем 7 новичков, и может быть лишь помощником — [arXiv 2506.16345](https://arxiv.org/abs/2506.16345v1)
- Microsoft (март 2025, по пересказу Baymard): 4 ИИ-инструмента UX — точность 50–75% — [Baymard](https://baymard.com/blog/ai-heuristic-evaluations); Baymard добивается 95%, только сужая ИИ до узнавания элементов и оставляя оценку правилам — [Baymard](https://baymard.com/blog/ux-ray-progress-2026)
- Исследование 2026 года с 12 дизайнерами: наложенные ИИ-предсказания помогали, но дизайнеры доверяли им лишь после объяснения словами — [arXiv 2602.10054](https://arxiv.org/html/2602.10054v1)
- Работа Тартуского университета: метрики качества дизайна от ИИ в целом плохо предсказывали кликабельность (видны только аннотация/оглавление) — [dspace.ut.ee](https://dspace.ut.ee/bitstreams/d1a47e2a-38c8-4581-91da-baf94482401f/download)

### Inferences
- Практичный рецепт для проекта: (1) скриншоты нескольких экранов на 390×844 и 360×640 через Playwright; (2) разбор в Claude плагином `design-critique` / huashu critique-guide c конкретными вопросами (размер лапки относительно поля, что видно первым, сколько места занимают HUD и сцена); (3) повторить 2–3 раза и брать только совпавшие замечания (ИИ-разбор нестабилен и придумывает проблемы); (4) числовые проверки размеров и контраста — своим скриптом; (5) окончательное решение — короткий тест с людьми.
- Вопрос «выбирать версии без первых двух разов» (судя по контексту — варианты макета) ИИ-ревью не решит надёжно: исследования показывают, что модели хуже различают уже хорошие варианты (Duan et al.). Лучше A/B на людях.
- Модели в исследованиях — GPT-4/4o 2024–2025 годов; нынешние модели могут быть лучше, но независимых данных на 2026 год не найдено.

### Gaps
- Нет исследований ИИ-ревью именно игровых интерфейсов и детских приложений.
- Нет независимой проверки 95% у Baymard и 92,5% у Attention Insight.
- Не найдены данные о точности текущих моделей (2026) в UX-разборе.
