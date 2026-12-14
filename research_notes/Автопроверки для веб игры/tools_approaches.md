# Tools and approaches for automated testing of browser/canvas games (Phaser 4 + TS + Vite)

## 1. How do people interact with canvas games in tests (coordinate clicks, test hooks/debug APIs, injecting state)? Pros/cons

### Takeaway
DOM selectors stop at the `<canvas>`, so teams pick from three techniques, usually combined: (a) click or tap at coordinates computed from the canvas bounding rect, (b) expose a small test/debug API on `window` (ready flag, state readout, commands, seeded RNG, time control) and assert on state, and (c) compare screenshots. Most community guidance treats (b) as the main technique and (c) as a secondary check. No official Phaser standard exists. Native-engine tools (AltTester, GameDriver) do the same thing as (b) at industrial scale: they query the live object tree instead of pixels.

### Cited Findings
- Cypress `click()` accepts x/y offsets relative to the element's top-left corner, which is how canvas positions are clicked. — [Cypress docs: click](https://docs-vercel.cypress.io/api/commands/click)
- A common canvas pattern is to read `getBoundingClientRect()` on the canvas and compute the x/y to click. — [BrowserStack: Canvas automation with Selenium/Cypress](https://www.browserstack.com/guide/canvas-cypress)
- A reported downside of window-relative coordinate clicks: "where the click will actually be dispatched depends on the window size and thus the test written like that is not reliable." — [cypress-real-events issue #204](https://www.github.com/dmtrKovalenko/cypress-real-events/issues/204)
- Canvas content is not in the DOM. An academic paper says standard web testing techniques "do not work for the <canvas>" and proposes visual oracles instead. — [arXiv 2208.02335](https://arxiv.org/pdf/2208.02335v1)
- Momentic's guide: "while visual testing validates the output, state-based assertion validates the underlying logic". It argues for both. — [Momentic: WebGL and canvas test automation](https://momentic.ai/resources/the-definitive-guide-to-webgl-and-canvas-test-automation-from-pixels-to-pipelines)
- Several community/agent "skill" guides for Phaser + Playwright use the same pattern: a `window.__TEST__` object with a ready flag and `state()`, plus commands, and a `?test=1&seed=42` URL for deterministic runs. They advise seeding RNG, freezing time, fixing the viewport, disabling animations, and treating console errors as failures. These are community skill files, not official docs. — [phaserjs-oakwoods playwright-testing skill](https://skillselion.com/skills/chongdashu/phaserjs-oakwoods/playwright-testing); [Phaser Game Testing skill](https://www.skills.lc/pmarashian/cursor-agent-skills/pmarashian-cursor-agent-skills-phaser-game-testing-skill-md)
- A game-qa skill says games should expose `window.__GAME__`, `window.__GAME_STATE__`, `window.render_game_to_text()` and `window.advanceTime(ms)` for deterministic state inspection without reading pixels. — [opusgamelabs game-qa skill](https://skillselion.com/skills/opusgamelabs/game-creator/game-qa)
- Babylon.js game E2E (Apr 2025): the game sets `canvas.dataset.ready = "1"` after the first rendered frame, and the test waits for `#renderCanvas[data-ready="1"]` before taking a screenshot. For deeper tests the author suggests exposing game state on `window`. — [Paléologue: End-to-end testing for web games](https://barthpaleologue.github.io/Blog/posts/webgl-webgpu-playwright-setup)
- Phaser + Cypress E2E (2022): screenshot comparison of canvas *sections* rather than full pages, because large screenshots are brittle. Animated spritesheets are replaced with solid-colour fixtures via `cy.intercept`, and the tests poll for outcomes instead of using fixed waits. Plugin: cypress-plugin-snapshots. — [philscode: E2E testing a video game](https://dev.to/philscode/e2e-testing-a-video-game-2okh)
- Phaser forum (Feb–Nov 2024): "It seems like the Phaser 3 community has no rush to define a standard for automated testing of the game." People split work into unit tests of extracted logic (Jest) and E2E tests (Cypress). Phaser's examples repo uses Puppeteer only to check that a canvas exists. — [Phaser Discourse: Automated testing the game](https://phaser.discourse.group/t/automated-testing-the-game/13994)
- Phaser v4's own test suite uses Vitest + jsdom with mocked Canvas 2D/WebGL contexts. Pure-logic tests import source directly, and game-dependent tests boot a "headless Phaser Game" via a helper. It does not mention Playwright. — [Phaser v4 TESTING.md (unpkg, phaser@4.2.1)](https://unpkg.com/phaser@4.2.1/tests/TESTING.md)
- canvas-grid is an experimental library for sampling canvas pixels and clicking grid cells with Playwright. — [dev.to: Testing HTML5 canvas with canvas-grid and Playwright](https://dev.to/fonzi/testing-html5-canvas-with-canvasgrid-and-playwright-5h4c)
- Engine reference points (hierarchy instead of coordinates):
  - AltTester (Unity) instruments the app. Tests find objects in the live scene graph and read their public properties (coordinates, text, components). A server module bridges tests and the app. Appium can tap at coordinates that AltTester resolves. — [AltTester SDK overview](https://alttester.com/docs/sdk/2.1.0/pages/overview.html); [AltTester commands](https://alttester.com/docs/sdk/pages/commands.html); [SmartBear guest blog](https://smartbear.com/blog/guest-blog-testing-unity-games-using-appium)
  - GameDriver (commercial, Unity/Unreal) is built around the "HierarchyPath" (HPath) query language for finding runtime objects. Its sources are vendor-only. — [GameDriver KB: HierarchyPath](https://kb.gamedriver.io/working-with-hierarchypath-in-gamedriver); [gamedriver.io](https://gamedriver.io)
  - GdUnit4 (Godot) has a Scene Runner with `simulate_key_pressed`, `simulate_mouse_button_pressed`, `simulate_action_pressed` and `simulate_frames(60)`. GUT has a GutInputSender. — [GdUnit4 Scene Runner](https://mikeschulze.github.io/gdUnit4/advanced_testing/sceneRunner); [Ziva: simulate input in GUT/GdUnit4](https://ziva.sh/blogs/godot-gut-gdunit4-simulate-input). Ziva (unverified) reports that under `godot --headless` the simulated clicks did not press a Button and worked only under xvfb.
  - Unreal Gauntlet runs sessions of a project and validates results. It "doesn't impose a test framework on your game": the game side can be the Unreal Automation Framework "or just some command-line parameters that the game interprets". — [Epic: Gauntlet overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/gauntlet-automation-framework-overview-in-unreal-engine); [RunUnreal](https://dev.epicgames.com/documentation/unreal-engine/running-gauntlet-tests-in-unreal-engine?lang=en-US)

### Inferences
- Pros and cons:
  - **Coordinate clicks:** close to a real player's input, but brittle when layout, scale or resize change (Scale.EXPAND and safe-area make this worse). Coordinates are best computed from game data rather than hardcoded. For example, a hook returns the screen position of tile (col,row) and the test then clicks it with `page.mouse.click`. This keeps the real input path (BoardInput) under test.
  - **Test hooks on window:** fast, deterministic and readable assertions such as "threat < 50", "level won" or "super meter full". The cons are that they must be kept out of prod builds (e.g. `import.meta.env.DEV` or a `?test` flag) and that they can bypass the real input and render path.
  - **State injection** (jump to level N, set threat, fill the meter, fixed seed): makes rare situations such as panic, combos and the win slow-mo testable in seconds. The risk is testing states a player can't actually reach.
  - **Screenshots:** the only way to catch "it looks broken", but the most fragile (see Q4).
- Minty Rescue already has DEV globals (`window.__game`, `window.__level` with `debugInfo()`, `finish('won')`, `threat.value`). That is exactly the hook pattern, so the main missing pieces are a ready flag, a seed, and a tile→screen-coordinate helper.
- Across engines the industry convention is to query the game's object tree through an instrumented bridge (AltTester, GameDriver), not to read pixels. A `window` test API is the web equivalent.

### Gaps
- No official Phaser documentation or Phaser-team blog on E2E testing patterns was found. The `__TEST__` naming is community convention only.
- No primary Puppeteer documentation on canvas games was fetched. Puppeteer offers the same coordinate-click and `page.evaluate` mechanisms as Playwright-core, but no game-specific guidance was found.
- Phaser 4's `Phaser.HEADLESS` renderer option was not verified from a source in this session.

## 2. Playwright Test (@playwright/test) vs a hand-written playwright-core script — which is recommended, how much setup, webServer

### Takeaway
Playwright's own docs say: "Under most circumstances, for end-to-end testing, you'll want to use `@playwright/test`". The plain library is for automation scripts and custom integrations. Setup is one `npm init playwright@latest`, which creates a config, a test folder and browsers. The `webServer` config option starts Vite automatically, waits for the URL, and reuses an already running dev server locally.

### Cited Findings
- Official recommendation: "Under most circumstances, for end-to-end testing, you'll want to use `@playwright/test`" rather than `playwright` directly. — [playwright.dev: Library](https://playwright.dev/docs/library)
- Differences listed by the docs:
  - **Install:** Test uses `npm init playwright@latest`; the Library uses `npm install playwright`.
  - **Isolation:** Test gives each test a fresh `page`/`context`; with the Library you launch the browser, context and page yourself and close them yourself.
  - **Assertions:** Test has web-first assertions that auto-wait and retry; the Library has none built in.
  - **Timeouts:** in Test, each test has a timeout (30 s default); in the Library, operations time out after 30 s.
  - **Running:** Test runs via `npx playwright test` with config-based selection; the Library runs as a node script.
  - **Runner-only features:** retries, projects/config matrix, parallelization, reporters, "easily enabled tracing".
  — [playwright.dev: Library](https://playwright.dev/docs/library)
- Third-party summaries say the plain library suits custom automation scripts, RPA-style usage and integration with other runners. — [karusya SDET notes](https://karusya.github.io/learn-everything-sdet/playwright-library/); [LogRocket Playwright adoption guide](https://dev.to/logrocket/playwright-adoption-guide-overview-examples-and-alternatives-2d2a)
- A dissenting view criticises the two-package split (`playwright` vs `@playwright/test`) as added complexity. — [The Agile Way (Substack)](https://agileway.substack.com/p/correcting-wrong-playwrights-advantage-6b2?open=false)
- `webServer` example from the official docs:
  ```ts
  webServer: { command: 'npm run start', url: 'http://localhost:3000',
               reuseExistingServer: !process.env.CI, timeout: 120 * 1000 },
  use: { baseURL: 'http://localhost:3000' }
  ```
  - `url` must return 2xx/3xx/400/401/402/403 before tests start.
  - `reuseExistingServer: true` reuses a server already on that port/url.
  - `timeout` defaults to 60000 ms.
  - Multiple servers can be given as an array.
  — [playwright.dev: Web server](https://playwright.dev/docs/test-webserver)
- Example real-game config (Babylon.js): `retries: process.env.CI ? 2 : 0`, fixed 1280×720 viewport, headless, and HTML reports with diff images uploaded as CI artifacts. — [Paléologue blog](https://barthpaleologue.github.io/Blog/posts/webgl-webgpu-playwright-setup)

### Inferences
- For this project, Playwright Test costs roughly one devDependency (`@playwright/test`), one `playwright.config.ts` and a `e2e/` folder. In return you get retries, traces/HTML report on failure, `toHaveScreenshot`, parallel runs and `webServer`. Hand-written playwright-core scripts (what the project currently keeps in a temp scratchpad) re-implement waiting, cleanup, reporting and server startup by hand, and they tend to get lost. That is already the case here: CLAUDE.md notes the QA scripts "могут пропасть".
- Vite-specific: the config would use `command: 'npm run dev -- --port 5199 --strictPort'` (or `vite preview` after build) with a dedicated port, because ports 8080–8082 on this machine are occupied by the user's other servers. A strict, fixed port makes `url` predictable. Alternatively `reuseExistingServer` can attach to a running dev server.
- Playwright Test can use the system Chrome (`channel: 'chrome'`) instead of downloading browsers, which matches the current playwright-core + system Chrome setup.
- Playwright Test and Vitest coexist: Vitest stays for `src/core` unit tests, and Playwright Test covers browser E2E. The test file globs must not overlap (e.g. `tests/**/*.test.ts` vs `e2e/**/*.spec.ts`).

### Gaps
- No authoritative measurement was found comparing setup time or maintenance cost of the runner vs hand-written scripts. The claims above come from the feature lists in the docs.
- The classmethod article on using Playwright without the test runner returned 404 and could not be read.

## 3. Is writing project-specific test code the norm even when using a framework?

### Takeaway
Yes. Every source shows frameworks providing only the runner, the browser/engine driver and the assertions. The actual tests, the test hooks in the game, the seeds and the baselines are always written by the project team. Even heavyweight engine tools (Gauntlet, AltTester, GameDriver) require instrumenting the game and writing project-specific test code.

### Cited Findings
- Gauntlet "doesn't impose a test framework on your game". The game-side code can be the Unreal Automation Framework or just command-line parameters the game interprets, so the team writes the test logic. — [Epic: Gauntlet overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/gauntlet-automation-framework-overview-in-unreal-engine)
- AltTester requires instrumenting the Unity app (AltTester package and server bridge), after which the team writes its own C#/Python/Java tests against its own object names. — [AltTester SDK overview](https://alttester.com/docs/sdk/2.1.0/pages/overview.html)
- GameDriver publishes sample repos of test code and an HPath tutorial. Tests are written per project against that project's hierarchy. — [GameDriver KB](https://kb.gamedriver.io/working-with-hierarchypath-in-gamedriver); [GameDriver GitHub](https://github.com/GameDriver-io)
- Phaser community: there is "no rush to define a standard". Each developer splits unit tests of extracted logic from their own E2E tests. — [Phaser Discourse](https://phaser.discourse.group/t/automated-testing-the-game/13994)
- Phaser itself writes its own Vitest tests and a helper to boot a headless game. — [Phaser v4 TESTING.md](https://unpkg.com/phaser@4.2.1/tests/TESTING.md)
- Community guides converge on a custom per-game test seam (`window.__TEST__`, `render_game_to_text`, `advanceTime`), which is written by hand per game. — [game-qa skill](https://skillselion.com/skills/opusgamelabs/game-creator/game-qa)

### Inferences
- "Framework vs custom scripts" is a false choice. The real choice is whether custom test code lives inside a standard runner (Playwright Test: config, retries, reports, CI-friendly) or in ad-hoc scripts. The custom code (hooks, scenarios, seeds) has to be written either way.
- For a solo/small project, the usual layering is:
  1. Many Vitest unit tests on pure logic. This already exists here: 104 tests over `src/core`.
  2. A handful of Playwright E2E "smoke" flows driven through window hooks, e.g. boot → map → play level 1 → win → result; pause/resume; super meter.
  3. A few screenshot checks of key screens at fixed viewports.
- A bot simulator for balance (already used here in the scratchpad) is another project-specific "test". It belongs next to the unit tests if it is to be kept.

### Gaps
- No survey data was found on what share of web-game teams use E2E vs only unit tests.

## 4. Visual regression for canvas games: flakiness with WebGL/GPU differences, SwiftShader

### Takeaway
Screenshot tests work for canvas/WebGL games only if the rendering environment is pinned: same OS, browser build, launch flags and GPU/software renderer. Playwright warns that screenshots differ across browsers, OS, settings, hardware, headless mode and even power source. Teams use software WebGL (SwiftShader) or Docker for consistency, plus small diff tolerances. Chromium is removing the automatic SwiftShader fallback, so software WebGL now needs explicit flags.

### Cited Findings
- `toHaveScreenshot()` generates baselines on first run. Baseline names include browser and platform (e.g. `chromium-darwin`), and they are updated with `--update-snapshots`. "Browser rendering can vary based on the host OS, version, settings, hardware, power source (battery vs. power adapter), headless mode and other factors", so baselines should be generated in the same environment where tests run. `threshold` (0–1, default 0.2) sets per-pixel colour tolerance, and `maxDiffPixels`/`maxDiffPixelRatio` set the allowed count of differing pixels. — [playwright.dev: Visual comparisons](https://playwright.dev/docs/test-snapshots)
- The Babylon.js game uses `--use-gl=swiftshader` ("software WebGL, no need for a GPU"), `--no-sandbox`, `--disable-dev-shm-usage`, a fixed viewport, `maxDiffPixelRatio: 0.03` and `threshold: 0.01`, because "aliasing can change the color of some pixels". It runs in Docker so local and CI match. — [Paléologue blog](https://barthpaleologue.github.io/Blog/posts/webgl-webgpu-playwright-setup)
- Chromium: automatic WebGL fallback to SwiftShader is deprecated and "will soon fail instead of falling back". Software WebGL now requires `--use-gl=angle --use-angle=swiftshader-webgl --enable-unsafe-swiftshader`. — [Chromium docs: SwiftShader](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md); [Blink-dev: Intent to Remove SwiftShader Fallback](https://groups.google.com/a/chromium.org/g/Blink-dev/c/yhFguWS_3pM)
- Since v1.49, Playwright runs headless tests on a separate `chromium-headless-shell` build. An issue documents screenshot differences between headless and headed runs, mostly fonts and scrollbars. — [Playwright issue #33566](https://github.com/microsoft/playwright/issues/33566); [Playwright issue #23559](https://github.com/microsoft/playwright/issues/23559)
- A vendor post reports that `--use-angle=gl` switches WebGL from SwiftShader to Mesa llvmpipe on GPU-less servers and that `--disable-gpu` forces SwiftShader again. This is a vendor source and unverified. — [Microlink: WebGL without a GPU](https://microlink.io/blog/webgl-without-a-gpu)
- Headless WebGL had platform-specific breakages, e.g. SwiftShader WebGL disabled on ARM Macs at one point. — [chromium-dev thread](https://groups.google.com/a/chromium.org/g/chromium-dev/c/8eR2GctzGuw)
- Mitigations used in practice:
  - compare canvas regions instead of full pages;
  - replace animated sprites with solid-colour fixtures;
  - poll for an outcome rather than waiting fixed times;
  — [philscode](https://dev.to/philscode/e2e-testing-a-video-game-2okh)
  - wait for a "first frame rendered" flag;
  — [Paléologue blog](https://barthpaleologue.github.io/Blog/posts/webgl-webgpu-playwright-setup)
  - seed RNG, freeze time, disable animations.
  — [phaserjs-oakwoods skill](https://skillselion.com/skills/chongdashu/phaserjs-oakwoods/playwright-testing)

### Inferences
- For Minty Rescue, several things make pixel tests especially noisy:
  - lots of animation: jelly wobble, liquid, glow, shake (TraumaShake), particles, lightning;
  - random boards;
  - timers;
  - Canvas-2D-baked textures with fonts;
  - Scale.EXPAND.
- Screenshot tests would therefore need a test mode that does the following:
  - fixed seed;
  - paused or controlled time (Phaser loop/tween timeScale or a hook);
  - shake and particles off;
  - a fixed viewport (e.g. 720×1280 and one 9:16 phone);
  - baselines generated on the same machine, or in a Docker image if CI is added.
- Tolerances: start with Playwright defaults plus a small `maxDiffPixelRatio` (around 0.01–0.03, as in the Babylon example) and tighten them if possible.
- Because pixel tests are the most expensive to maintain, the common-sense ratio is a few "golden screens" (map, level start, pause, result) rather than screenshots for every behaviour. Behaviour is better checked through state hooks.
- The Windows dev machine renders with its real GPU, while a Linux CI would use SwiftShader or llvmpipe. Baselines from one won't match the other, so platform-suffixed baselines or a single canonical environment are needed.

### Gaps
- No Phaser-specific report was found on screenshot flakiness or on Phaser's WebGL vs Canvas renderer in headless Chromium.
- No current (late 2026) source confirmed whether Chromium has completed removal of the SwiftShader fallback. The Chromium doc says it "will soon fail".
- No primary data was found on false-positive rates of canvas screenshot tests.
