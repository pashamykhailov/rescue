# How common is automated E2E/browser testing in game dev (esp. HTML5/Phaser) vs web apps

Research date: 2026-12-14. Roughly 15 searches and fetches. Claims marked **[snippet only]** come from search-result summaries; I did not open the full page for them.

## 1. How common is automated testing in game dev overall, and what kinds?

### Takeaway
Academic studies describe game testing as mostly manual playtesting. Automated unit and integration tests are less common than in ordinary software, mainly because gameplay changes quickly and old tests go stale. A vendor survey from 2024 says 94% use "some" QA automation, but that figure is loosely defined. Large studios (Rare, Riot, King) run heavy automation: gameplay tests, build checks and bots that play levels. They present this at GDC and on their blogs as notable and different from the usual practice.

### Cited Findings
- Microsoft Research ICSE 2014 study ("Cowboys, Ankle Sprains, and Keepers of Quality"): 14 interviews plus a survey of 364 Microsoft developers and testers. It found that game developers are hesitant to use automated testing "because of these tests' rapid obsolescence in the face of shifting creative desires of game designers". Game testing focuses on gameplay experience, not functional correctness. — [Microsoft Research](https://www.microsoft.com/en-us/research/publication/cowboys-ankle-sprains-and-keepers-of-quality-how-is-video-game-development-different-from-software-development); [PDF](https://thomas-zimmermann.com/publications/files/murphyhill-icse-2014.pdf). The full text was not retrieved. The summary "unit tests and automated testing are rare in game development" comes from a course summary: [UWaterloo slides](https://plg.uwaterloo.ca/~migod/846/current/summaries/09-Paul-GameDev-slides.pdf).
- Politowski, Petrillo and Guéhéneuc (2021), "A Survey of Video Game Testing": game developers rely "almost exclusively" on manual play-testing and testers' intrinsic knowledge. The authors see lack of automation as the main weakness. — [arXiv 2103.06431](https://arxiv.org/abs/2103.06431v1)
- Politowski et al. (ICSE GAS workshop, 2022), "Towards Automated Video Game Testing: Still a Long Way to Go": surveyed developers were skeptical about using automated agents to test games. The authors call for approaches that don't disrupt the developer workflow. A secondary source says the survey had only about 12 respondents, so it is weak evidence. — [arXiv 2202.12777](https://arxiv.org/abs/2202.12777v2)
- modl.ai "State of Games QA" survey: 303 US developers, fielded September 2024. 94% say they have implemented some QA automation (non-AI), and 39% of those call their QA "highly automated" (more than half of processes). 70.3% have never released a bug-free game, and only 23% completed all necessary QA before release. The survey is vendor-run (modl.ai sells QA automation; the write-up was sponsored by Neon), and "automation" is not defined by test type. — [GameDev Reports summary](https://gamedevreports.substack.com/p/modlai-the-state-of-qa-in-modern); [modl.ai](https://modl.ai/state-of-games-qa-report)
- Rare, Sea of Thieves, GDC 2019 (Robert Masella, "Automated Testing of Gameplay Features in Sea of Thieves"). The session description says automated testing of gameplay features "has traditionally not been embraced by the industry" because of perceived time cost and flaky tests. Sea of Thieves used it from the start and built its own framework so anyone on the team could write tests. — [GDC Vault](https://gdcvault.com/play/1026366/Automated-Testing-of-Gameplay-Features); [Game Developer preview](https://gamedeveloper.com/production/-i-sea-of-thieves-i-devs-share-automated-testing-tips-at-gdc-2019). Follow-up talk on carrying the method over to Minecraft: [GDC Vault 1027345](https://gdcvault.com/play/1027345/Lessons-Learned-in-Adapting-the). Rare also gave a related talk on continuous delivery to combat crunch: [GDC Vault 1025028](https://gdcvault.com/play/1025028/Adopting-Continuous).
- Riot Games, "Automated Testing for League of Legends" (Jim Merrill, BVS-Dev team): about 100,000 test cases run a day. **[snippet only]** — [Riot Tech Blog](https://technology.riotgames.com/node/33); the page timed out when fetched.
- Riot, League Client Update test pipeline (Guy Kisel): the older client had limited automated coverage, and "successful test automation is largely a matter of culture and psychology, and technology plays a secondary role". **[snippet only]** — [Riot Tech Blog](https://technology.riotgames.com/node/50)
- Riot's "Bug Blog" says that for feel-based gameplay, automated testing "was pretty much out of the question" for certain gameplay work. **[snippet only]** — [Riot Tech Blog](https://technology.riotgames.com/node/94)

### Inferences
- In games, automated testing is common at the build and infrastructure level and at big live-service studios. Automated gameplay tests are less common, and studios that do them present it as unusual.
- The kinds of tests that show up are: unit tests of logic; functional or gameplay tests that drive the game through code hooks; smoke and build checks; bots or autoplay for balance; and soak or performance monitoring.

### Gaps
- I found no independent, rigorous percentage of game teams that run automated E2E or smoke tests specifically. The only number (94%) comes from a vendor and is not broken down by test type.
- Croteam and Ubisoft talks were not checked in this pass.

## 2. HTML5/Phaser specifically

### Takeaway
There is no standard or official guide for end-to-end testing of Phaser games. Forum threads say so directly. The examples that exist are scattered community posts (Cypress, Playwright, Puppeteer) and AI-agent "skills" that use the same pattern as this project: expose game state on `window`, wait for a "ready" flag, drive the canvas, and take screenshots or read state. Phaser 4's own repository uses Vitest with jsdom and mocked canvas, not a real browser.

### Cited Findings
- Phaser Discourse, "Automated Testing the game" (Feb 2024): the author says the Phaser community has not settled on a standard for automated game testing. The official examples repo's Puppeteer tester only checks that a canvas exists. The author's own attempt was a spike that went nowhere (reply, Nov 2024). The motivation was that a potential employer asked for automated tests. Related threads mention Cypress E2E (some links broken), and one contributor who runs unit tests plus E2E specs on every commit. — [Phaser Discourse](https://phaser.discourse.group/t/automated-testing-the-game/13994)
- Phaser 4 `tests/TESTING.md` (in the phaser@4.2.1 npm package): Phaser's own tests use Vitest in jsdom with mocked Canvas and WebGL, plus a helper that boots a headless `Phaser.Game`. Pixel and screenshot testing and WebGL renderer files are explicitly excluded. — [unpkg phaser@4.2.1 TESTING.md](https://app.unpkg.com/phaser@4.2.1/files/tests/TESTING.md)
- dev.to, "E2E testing a video game" (June 2022): a simple Phaser game tested with Cypress and `cypress-plugin-snapshots`. It compares canvas regions to baseline images and swaps animated sprites for solid-colour mocks to avoid flaky results. The author argues for "robust pipelines that not only unit test but also E2E test our games". — [dev.to/philscode](https://dev.to/philscode/e2e-testing-a-video-game-2okh)
- Blog post, April 2025 (Babylon.js game Cosmos Journeyer): Playwright with headless Chromium and `--use-gl=swiftshader` (software WebGL). The game sets a `data-ready` attribute after its first frame. The test compares canvas screenshots to baselines with tolerances (3% of pixels, 1% per-pixel threshold), runs in Docker and GitHub Actions, and baselines must be regenerated after intended visual changes. — [barthpaleologue blog](https://barthpaleologue.github.io/Blog/posts/webgl-webgpu-playwright-setup)
- An older npm/GitHub project, `phase-2-e`, tries E2E for Phaser (Nightwatch/Selenium-based according to search summaries). — [GitHub hayesmaker/phase-2-e](https://www.github.com/hayesmaker/phase-2-e) **[snippet only]**
- Agent-skill write-ups (2025–2026) for Phaser and web games recommend exposing hooks such as `window.__GAME__`, `window.__GAME_STATE__`, `window.render_game_to_text()`, `window.advanceTime(ms)` or `window.__TEST__ = { ready, sceneKey, seed, gameState() }`, then driving them with Playwright. — [skillselion phaserjs-oakwoods playwright-testing](https://skillselion.com/skills/chongdashu/phaserjs-oakwoods/playwright-testing); [develop-web-game skill](https://smithery.ai/skills/davila7/develop-web-game); [phaser-game-testing skill](https://www.skills.lc/pmarashian/cursor-agent-skills/pmarashian-cursor-agent-skills-phaser-game-testing-skill-md) **[snippet only; these are community and AI tooling content, not studio practice]**
- Poki: the Poki Inspector is a manual pre-submission QA tool with QA modules and an SDK event log. Poki's QA team tests portrait support. The developer pages mention "automated playtesting" among Poki's tools, but I found no details. Deal terms require no critical issues (crashes, major rendering errors, input failures) for at least 85% of users per platform. **[snippet only]** — [Poki Inspector](https://sdk.poki.com/poki-inspector); [Poki for Developers](https://developers.poki.com/guide/game-dev-tools); [Poki deals](https://sdk.poki.com/deals); [Poki blog 2026](https://poki.com/blog/building-web-browser-games-2026)

### Inferences
- A solo Phaser developer writing their own Playwright smoke script, with a dev-only `window.__game`/`__level` hook, is following the same pattern found in community posts and agent tooling. It is not mainstream practice among Phaser developers, but it is not exotic either. It sits at the "careful developer" end.
- Pixel-diff screenshot tests of WebGL canvases are fragile (anti-aliasing, GPU differences). Every source that uses them adds tolerances, mocks or Docker. Checks that read state ("scene X reached", "no console errors", "fps sanity") are cheaper to maintain.
- Web portals (Poki, CrazyGames) put QA burden on their own review plus SDK inspectors. They do not ask developers for automated tests, as far as I found.

### Gaps
- I did not verify whether the official Phaser project templates (create-phaser-game, Vite/TS templates) ship with any test setup. My impression is that they don't, but this is unverified.
- CrazyGames and Playgama guidelines on automated checks were not reviewed.

## 3. Match-3 / casual mobile studios: bots and automated regression

### Takeaway
Match-3 is the genre where bots are best documented. King has run level-playing bots for Candy Crush since about 2016 (MCTS and NEAT, later a TensorFlow player model) to estimate difficulty and pass rates. King itself says bots don't replace human feel-testing.

### Cited Findings
- King (Alexander Andelkovic, 2016–2018 talks): bots using Monte Carlo Tree Search, automatic heuristic construction and NEAT play levels like humans to test them and judge their difficulty. — [InfoQ article](https://www.infoq.com/articles/candy-crush-QA-AI-saga); [InfoQ talk](https://www.infoq.com/presentations/candy-crush-ai-test); [StickyMinds](https://www.stickyminds.com/presentation/using-artificial-intelligence-test-candy-crush-saga-game)
- King built a supervised TensorFlow "human-like player". Feedback on a new level takes about 5 minutes on Google Cloud. — [Computer Weekly](https://www.computerweekly.com/news/252456896/How-TensorFlow-makes-Candy-Crush-virtual-players)
- The bot reportedly cut manual level adjustments by 95% and made level changes 50% faster (single interview, not independently verified). — [NeuroHive](https://neurohive.io/en/ai-apps/how-ai-helped-king-studio-develop-13-755-levels-for-candy-crush-saga/)
- A King PM said: "Bots are excellent at identifying outliers and predicting pass rates, but they don't always capture how a level feels to play", so human testing and live data remain crucial. — [PocketGamer.biz](https://www.pocketgamer.biz/crafting-candy-crushs-difficulty-blockers-level-design-ai-and-the-complexity-staircase); also [PocketGamer.biz on the AI bot joining the team](https://www.pocketgamer.biz/ai-joins-the-team-at-king-our-challenge-is-to-create-the-right-amount-of-challenge)
- Academic follow-up (2025): LLM-based automated playtesting of an open-source Candy Crush clone. — [arXiv 2507.09490](https://arxiv.org/html/2507.09490v1)

### Inferences
- The project's balance bot (win rates per level computed by simulation) is a scaled-down version of a documented industry practice in match-3. It is arguably more established in this genre than browser E2E tests are.

### Gaps
- I found no public sources on Rovio, Playrix, Dream Games or Supercell match-3 bot or regression setups in this pass.

## 4. Indie/solo devs: custom test scripts or manual QA?

### Takeaway
Indie developers mostly rely on manual playtesting. Developers who do test usually unit-test core logic and rarely do UI or E2E testing. Opinions in the community are split: "saves a lot of time in the long run" versus "not for prototypes". By comparison, Playwright is mainstream in web development: about 3,700 of the ~14,000 respondents to State of JS 2024 use it.

### Cited Findings
- r/gamedev threads ("Do you unit test your games?", 2024; "Do you guys write unit tests", 2022). One developer writes unit tests even for a hobby game because "it saves a lot of time on the long run" but skips UI tests. Others prefer integration or replay-system tests, or unit-test only simulation and combat logic. Another says that for prototypes "I wouldn't focus on them". **[snippet only; the 2024 thread returned 403]** — [r/gamedev 2024 mirror](https://redlib.nohost.network/r/gamedev/comments/1g5w57i/do_you_unit_test_your_games); [r/gamedev 2022 mirror](https://redlib.hbubli.cc/r/gamedev/comments/st6j4f/do_you_guys_write_unit_tests)
- Indie devlog "Test Driven Indie Game Development" (Hypnagonia, itch.io) argues for tests in indie projects and notes it is common not to write any. **[snippet only]** — [itch.io devlog](https://dbzer0.itch.io/hypnagonia/devlog/335569/test-driven-indie-game-development)
- Grumpy Gamer (Ron Gilbert's blog, Thimbleweed Park team): "unit testing will test code components of your game, but not the game". **[snippet only]** — [Grumpy Gamer](https://grumpygamer.com/unit_testing_games/)
- Game Developer article: a Subnautica developer called automated testing "utterly crucial". **[snippet only]** — [Game Developer: Automated tests and CI in game projects](https://gamedeveloper.com/programming/automated-tests-and-continuous-integration-in-game-projects)
- Web-app baseline: in State of JS 2024, 3,674 respondents use Playwright at work and 3,603 use Cypress, out of about 14,015 total (roughly 26% for Playwright, my own calculation). **[secondary source]** — [State of JS 2024 testing](https://2024.stateofjs.com/en-US/libraries/testing/); [TestDino trends](https://testdino.com/blog/testing-framework-trends)

### Inferences
- Browser E2E testing is normal in web apps (about a quarter of JS developers use Playwright at work) and unusual among solo game developers. A one-person Phaser project with pure-logic unit tests (Vitest), a balance bot and a small Playwright smoke script ("boots, menu, level starts, win/lose flow, no console errors") is ahead of typical indie practice. It is in line with what large studios recommend at small scale. It is not a mainstream indie norm.
- The main risk the literature names (tests going stale as design shifts) argues for keeping the smoke script thin and state-based, not pixel-perfect.

### Gaps
- No Hacker News threads surfaced. Indie-specific numbers on E2E adoption do not seem to exist.
