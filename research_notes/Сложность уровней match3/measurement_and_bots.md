# Measuring match-3 level difficulty and its effect on retention: bots, metrics, funnels, benchmarks

Research method note (2026-12-15): this cloud session could only search the web. Fetching full pages failed for arxiv.org, gwern.net, medium.com, kth.diva-portal.org and mobilegamer.biz, because those hosts are not on the session's network allowlist. Every finding below comes from search-result summaries and excerpts of the cited pages, not from full-text reading. Exact numeric tables (MSE values, correlation tables) from the papers were not available and are listed as gaps. Labels used: **[Research]** = peer-reviewed or academic work using real player data; **[Vendor]** = analytics vendor or consultancy blog; **[Heuristic]** = practitioner rule of thumb or unverified claim.

## 1. How studios and academics use AI/bots to estimate level difficulty, and how well bot win rates match human pass rates

### Takeaway
The validated published work comes from King (Candy Crush), Rovio/Aalto (Angry Birds Dream Blast) and Tactile/ITU (Lily's Garden). Raw bot win rate correlates with human pass rate but does not equal it. The strongest public figure is Spearman ρ≈0.80 between AI pass rate and human pass rate (Rovio/Aalto, 2021). Every group closes the gap by fitting a mapping (regression or ML model) from bot features to real-player pass rates, and the best results combine bot features with real player data. I found no public evidence on whether Playrix, Peak or Dream Games use bots. Playrix publicly describes a department of human playtesters plus live A/B tests of level variants.

### Cited Findings
- **[Research] King: MCTS baseline (Poromaa, KTH master's thesis, 2017).** "Crushing Candy Crush" used MCTS to predict difficulty, measured as *average human success rate* (AHSR), across Candy Crush levels. A later KTH paper says it outperformed earlier manual testing methods. — [Semantic Scholar](https://www.semanticscholar.org/paper/Crushing-Candy-Crush-:-Predicting-Human-Success-in-Poromaa/36b634a2e23e3734ec591d58849cb102612a3029); [KTH thesis PDF](https://kth.diva-portal.org/smash/get/diva2:1093469/FULLTEXT01.pdf)
- **[Research] King: "Human-Like Playtesting with Deep Learning" (Gudmundsson et al., IEEE CIG 2018).** A CNN with 11 convolutional layers, trained on real player moves from Candy Crush Saga and Candy Crush Soda Saga, predicts the move a human would make. Bots driven by this network increased correlation with average level difficulty compared with MCTS, at a fraction of the compute. The authors name clicker games such as Toon Blast and Toy Blast as candidates for the method, but this does not show that Peak used it. — [academia.edu copy](https://www.academia.edu/40020341/Human_Like_Playtesting_with_Deep_Learning); [gwern PDF](https://gwern.net/doc/reinforcement-learning/imitation-learning/2018-gudmundsson.pdf); [Crossref](https://api.crossref.org/works/10.1109%2FCIG.2018.8490442)
- **[Research] KTH follow-up on Candy Crush (degree project).** States that bot difficulty is "not the same as human difficulty but they are correlated". It related bot attempts-per-success to human attempts-per-success over 361 levels. — [KTH diva2:1154062](https://kth.diva-portal.org/smash/get/diva2:1154062/FULLTEXT01.pdf) (search excerpt only)
- **[Research] Rovio/Aalto: "Predicting Game Difficulty and Churn Without Players" (Roohi et al., CHI PLAY 2020), Angry Birds Dream Blast, 168 levels.** Deep RL agents estimate level difficulty. That estimate then drives a simulated player population with skill, persistence and boredom, which predicts per-level **pass rate and churn**. Pass rate is defined as the mean of 1/(attempts needed to pass). The authors note that AI pass rate alone predicts human pass rate worse in later levels, where the AI rarely passes within the human move limit. — [arXiv 2008.12937](https://arxiv.org/pdf/2008.12937); [Aalto camera-ready](https://acris.aalto.fi/ws/portalfiles/portal/53835328/CHURNPRED_CHIPLAY2020_CameraReady.pdf)
- **[Research] Rovio/Aalto: "Predicting Game Difficulty and Engagement Using AI Players" (Roohi et al., PACM HCI / CHI PLAY 2021).**
  - The paper adds MCTS to DRL; DRL-enhanced MCTS beat both DRL alone and plain MCTS on the hardest levels.
  - It computes 16 features from many agent runs per level. The features with the highest Spearman correlation to human pass rate were AI pass rate (ρ=0.80), moves-left ratio (ρ=0.74) and cleared-goals percentage (ρ=0.60).
  - The authors found that the agent's best runs can correlate better than its average runs, but human pass rate was best predicted from AI pass rate computed over *all* runs. Their advice: look at the best subset only when the average does not predict well.
  - Churn is defined as the share of players who stop playing for at least 7 days after trying the level at least once.
  - Sources: [arXiv 2107.12061](https://arxiv.org/pdf/2107.12061); [arXiv HTML](https://arxiv.org/html/2107.12061v1); [Aalto portal](https://research.aalto.fi/en/publications/predicting-game-difficulty-and-engagement-using-ai-players/)
- **[Research] Tactile Games/ITU: Lily's Garden (Kristensen & Burelli).**
  - A 2023 preprint found that an RL agent's move counts correlated with real players' completion rates, but only on a limited subset of levels. — [arXiv 2306.14626](https://arxiv.org/pdf/2306.14626)
  - The 2024 journal study (Int. J. Computer Games Technology) found that models combining cohort statistics (early real-player data) with simulated data gave the most accurate difficulty estimates in all scenarios, with neural networks the most consistent. In the arXiv version, simulated data did not help one method and hurt when combined with player and level data. — [Wiley 2024](https://onlinelibrary.wiley.com/doi/full/10.1155/2024/5592373); [arXiv 2401.17436](https://arxiv.org/pdf/2401.17436)
- **[Research] Anghileri, Politecnico di Milano thesis (2018).** Simulating several different player strategies predicted level difficulty (players' success rate) more accurately in a match-3 game. — [PoliMi thesis PDF](https://www.politesi.polimi.it/retrieve/a81cb05c-d584-616b-e053-1605fe0a889a/2018_07_Anghileri.pdf)
- **[Research] Other.**
  - A DRL agent was used for testing match-3 games. — [arXiv 2007.01137](https://arxiv.org/pdf/2007.01137)
  - Match-3 level generation can be conditioned on difficulty statistics from gameplay (Avalon), and difficulty conditioning produced more valid levels. — [arXiv 2409.06349](https://arxiv.org/pdf/2409.06349)
  - Automated playtesting of matching tile games. — [arXiv 1907.06570](https://arxiv.org/pdf/1907.06570)
  - PPO agents were used for match-3 stage balancing. — [MDPI Electronics 2023](https://www.mdpi.com/2079-9292/12/19/4098)
- **[Vendor/press] Playrix (2019).** A dedicated, constantly refreshed department of playtesters plays levels "the same way real players would", and their stats adjust each level's difficulty. Live tests split players three ways: the current level, an easier version, and a completely new version. — [Game World Observer](https://gameworldobserver.com/2019/09/27/playrix-levels-elements-match-3)
- **[Press] King's definition of a "good" level.** A write-up of a King talk says King rates levels with a combination of "time to abandon" and "time to pass". Harder, skill-based ("puzzly") levels were the least engaging, and King keeps pruning bad levels. Only search excerpts were available. — [mobilegamer.biz](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/)
- **[Research/Vendor] Socialpoint analytics.** Models win rate as a function of the move limit by fitting a negative binomial (shifted for narrow distributions) to observed data. Designers then change the move count to hit a target win rate and keep monitoring, because win rates drift over time. — [Socialpoint Analytics, Medium](https://medium.com/@socialpoint-analytics/tuning-level-difficulty-in-match-3-games-a-data-driven-framework-7b3cc07b2116)

### Inferences
- Rank correlation around 0.8 means a bot is good at **ordering** levels from easy to hard. It is not good at giving the absolute human pass rate. A bot that is stronger than humans (ours wins 90%+ on early levels) will over-estimate human pass rates. The size of the gap is unknown until real player data exists.
- Practical calibration pattern from every group: (1) run the bot on all levels; (2) once even 50–100 real players exist, fit a simple mapping such as a linear or logistic regression from bot win rate and moves-left ratio to human first-try pass rate; (3) use the mapping to tune new or generated levels.
- Moves-left (for this game, *time left* or *threat headroom* at win) is nearly as predictive as win rate. Rovio's figure was ρ=0.74 for moves-left versus 0.80 for win rate. The bot should log it.
- The finding that hard late levels are predicted worst (Roohi 2020) matters for our procedural "sawtooth with ceiling" levels 51+. Bot estimates there are the least trustworthy.

### Gaps
- The exact correlation coefficient and error in Gudmundsson 2018 (CNN vs MCTS) and the per-level MSE in Roohi 2020 were not available, because full-text fetch was blocked.
- I found no public source on whether Peak Games (Toon Blast) or Dream Games (Royal Match) use bots or ML for level difficulty. Playrix publicly cites human playtesters and A/B tests, not bots.
- The KTH follow-up's regression form and R² for bot-to-human attempts-per-success were not retrieved.

## 2. Standard difficulty metrics: definitions, formulas, warning thresholds

### Takeaway
Core per-level metrics:
- **Win rate per attempt** = wins / attempts.
- **Attempts per success (APS)** = attempts / wins, which is about 1 / win rate.
- **Pass rate per player**, either first-try or within N tries.
- **Churn at level** = share of players who try the level, do not complete it, and do not return for 7+ days.
- **Quit-mid-level rate.**
- **Booster or extra-move spend per attempt.**

Thresholds are practitioner rules of thumb and vary between sources. Research shows that churn without completion is the more informative difficulty-churn signal.

### Cited Findings
- **[Research] Win probability per level** = number of completions / total number of attempts. Its inverse is attempts-to-complete. — [Kristensen et al., CoG 2021](https://ieee-cog.org/2021/assets/papers/paper_205.pdf)
- **[Research] Pass rate (Rovio)** = mean over players of 1 / (number of attempts needed to pass). — [Roohi et al. 2020](https://arxiv.org/pdf/2008.12937)
- **[Research] Churn per level** = share of players who stop playing for at least 7 days after trying the level at least once. The correlation with difficulty is much stronger when only players who churn **without completing** the level are counted. — [Roohi et al. 2020](https://arxiv.org/pdf/2008.12937); [Roohi et al. 2021](https://arxiv.org/html/2107.12061v1)
- **[Research] Beyond win probability.** Kristensen, Valdivia and Burelli (CoG 2021) argue that the distribution of moves players use to finish a level follows a **negative binomial**, and that this describes difficulty better than plain probability of success. The fit across 4,000 Lily's Garden levels had a Kolmogorov–Smirnov distance of D≈1.8%. — [arXiv 2107.03305](https://arxiv.org/pdf/2107.03305); [CoG PDF](https://ieee-cog.org/2021/assets/papers/paper_205.pdf); [Kristensen PhD thesis 2022](https://pure.itu.dk/files/109068185/PhD_Thesis_Final_version_Jeppe_Kristensen.pdf)
- **[Research] Real values from Lily's Garden.** Difficulty stabilises at about **3.2 attempts per completion** on average. Easy levels are usually done in 1 attempt and hard levels take an average of **7+** attempts. — [Kristensen & Burelli 2024, arXiv 2401.17436](https://arxiv.org/pdf/2401.17436)
- **[Heuristic] APS bands.** Easy level APS ≈ 1.0–1.3, where most players pass first time. A hard level is about 1.8, where many fail once. Source surfaced via search; the original page was not retrieved. — [search summary of match-3 difficulty sources](https://socialpoint-analytics.medium.com/tuning-level-difficulty-in-match-3-games-a-data-driven-framework-7b3cc07b2116). This conflicts with Lily's Garden's 3.2 average and 7+ for hard levels, so APS bands clearly depend on the game and its monetisation.
- **[Heuristic] Pass-rate targets are inconsistent between developers.** One article: some set easy levels at a 30–40% pass rate and difficult ones at 80–85%; others use 50–60% and 90–95%. The wording is ambiguous; it likely means *cumulative* pass rate within some number of attempts. — [devtodev, game level progression](https://www.devtodev.com/resources/articles/game-level-progression)
- **[Heuristic] Warning threshold.** A level with a win rate below 30% is likely frustrating players into churn. Galaxy4Games also uses a "difficulty spike at Level 18" as an example of retention data showing the symptom but not the cause. — [Galaxy4Games KPI guide](https://galaxy4games.com/en/knowledgebase/blog/understanding-game-kpis-metrics-every-publisher-and-studio-should-track)
- **[Heuristic, unverified] King target.** A blog says King publicly targets about a 70% pass rate for non-payers, and that King's sawtooth puts a hard level every 5–7 levels in early worlds, stretching to 10–12 later. I could not confirm either claim from a King source. — [Ludaxis level design guide](https://www.ludaxis.io/blog/level-design-puzzle-games-guide)
- **[Community, low reliability] Candy Crush.** A King Community player analysis argues that each level has a target number of attempts and possibly a first-attempt pass rate. King labels hard levels "super hard" or "nightmarishly hard". — [King Community, Nov 2025](https://community.king.com/en/candy-crush-saga/discussion/513381/how-does-the-game-determine-level-difficulty-some-conclusions-and-answers-nov-2025); [Candy Crush wiki: Difficulty](https://candycrush.fandom.com/wiki/Difficulty)
- **[Vendor] What to log and report.**
  - Practitioners recommend logging every level start, win, loss and quit, plus every booster used. — [Socialpoint/search summary](https://medium.com/@socialpoint-analytics/tuning-level-difficulty-in-match-3-games-a-data-driven-framework-7b3cc07b2116)
  - devtodev's match-3 report shows successful and failed attempts per level, the percent of users who passed, and **average currency spent on a failed attempt**. — [devtodev: analyzing match-3 games](https://www.devtodev.com/resources/articles/analyzing-match-3-games-with-devtodev)
  - Practitioners warn that APS can hide players who get stuck, so pair it with churn per level. — [search summary](https://galaxy4games.com/en/knowledgebase/blog/understanding-game-kpis-metrics-every-publisher-and-studio-should-track)

### Inferences
Suggested formulas for this game. These are derived from the definitions above, not from a single source:
- `winRate = wins / attempts`
- `APS = attempts / wins`
- `firstTryPass = players who won on attempt 1 / players who started`
- `passWithin3 = players who won within 3 attempts / players who started`
- `stuckChurn = players who started, never won, and had no session for 7 days / players who started`
- `quitMid = attempts ended by quit or app exit / attempts`
- `boosterPerAttempt = boosters used / attempts`. For this game, use super-meter activations per attempt in place of boosters.

The game has no boosters, lives or paywall. A free casual game without monetisation pressure should sit on the **easy end** of industry ranges: APS about 1.0–1.5 on most levels, with occasional spikes around 2–3. Lily's Garden's 3.2 average reflects a monetised live game.

### Gaps
- I found no authoritative, published industry-wide threshold table. All numeric thresholds are vendor or practitioner heuristics.
- I found no source quantifying quit-mid-level rates or booster-usage thresholds.

## 3. Level funnel analysis: finding difficulty cliffs and typical drop-off shapes

### Takeaway
Plot the share of installers reaching level N, together with per-level win rate and stuck-churn. Early drop-off over levels 1–3 is large, and vendors attribute it mostly to disinterest, not difficulty. A cliff is a level where the funnel drop **and** stuck-churn spike together with a win-rate dip. Retention data alone shows the symptom, not the cause.

### Cited Findings
- **[Vendor] devtodev match-3 example.** Users drop about **35% over the first three levels**. devtodev attributes this mainly to lack of interest rather than level complexity, and suggests checking higher levels for real difficulty-driven drops. — [devtodev: analyzing match-3 games](https://www.devtodev.com/resources/articles/analyzing-match-3-games-with-devtodev)
- **[Vendor] devtodev hyper-casual guidance.** Each of the first three levels loses **8.6%–14.4%** of users, again mostly from disinterest. Track "remaining users per level". — [devtodev docs: hyper-casual](https://docs.devtodev.com/scenarios-and-best-practices/giperkazualnye-igry)
- **[Vendor] Hidden steps in the funnel.** In one devtodev case the biggest churn happened at steps invisible to the player, such as level and texture loading: users did not wait for the download. Include loading steps in the funnel. — [devtodev: 5 analytics tips](https://www.devtodev.com/resources/articles/5-analytics-tips-for-game-developers)
- **[Vendor] Per-level churn.** devtodev added per-level churn rate to its Game Structure report so designers can tune difficulty curves. — [devtodev milestones 2020](https://www.devtodev.com/resources/news/devtodev-key-milestones-in-2020)
- **[Heuristic] Sawtooth curve.** Several easy levels are followed by one or two hard "wall" levels on purpose. The period is reportedly 5–7 levels early and 10–12 later (unverified for King). — [Ludaxis](https://www.ludaxis.io/blog/level-design-puzzle-games-guide); [Candy Crush wiki](https://candycrush.fandom.com/wiki/Difficulty)
- **[Research] Difficulty and churn interact through player persistence.** Rovio's population model shows that a hard level's effect on churn depends on simulated persistence and boredom. Boring, too-easy levels also cause churn. — [Roohi 2020](https://arxiv.org/pdf/2008.12937)
- **[Vendor] Both directions cause churn.** Retention depends heavily on difficulty tuning: frustrated players churn, and bored players churn too. — [Game Developer: Data Science and Game Difficulty Tuning](https://www.gamedeveloper.com/business/data-science-and-game-difficulty-tuning-a-new-paradigm-)

### Inferences
Practical cliff detector for later, once analytics exist:
- Compute per-level `stepLoss(N) = 1 − reached(N+1)/reached(N)`.
- Flag a level when `stepLoss` is more than about 2× the median of levels N−5…N+5 **and** win rate is below about 30–40% or APS is above about 2.5.

Before launch, the bot is the stand-in: flag levels where bot win rate drops more than about 15 percentage points below the previous 3 levels' average, outside planned sawtooth peaks.

For the first 20–50 levels, expect a steep "disinterest" loss over levels 1–3, regardless of difficulty. After that, a smooth slow decay. Bumps should appear only at intended hard levels, which here are the procedural sawtooth peaks and the start of each new world.

### Gaps
- I found no published, genre-wide level-funnel curve (for example, the "% reaching level 20/50" benchmark) for match-3. Only single-vendor examples.

## 4. Retention benchmarks for puzzle/match-3 (D1/D7/D30) and difficulty-related causes

### Takeaway
All-genre medians (GameAnalytics 2025) are about 22% D1, about 3.4–3.9% D7 and under 1% D30. Puzzle and match-3 sit well above the all-genre median: typical working ranges cited by vendors are **D1 30–40%, D7 12–20%, D30 5–8%**. Sources disagree, and most genre tables are secondary aggregators. GameAnalytics reported puzzle as the genre with the highest D7 (Q1 2024).

### Cited Findings
- **[Vendor] GameAnalytics 2025 benchmarks (sample of 16,262 titles with 1,000+ MAU, per secondary summary).**
  - Median D1 ≈ 22%; top 10% D1 ≈ 40%.
  - Median D7 ≈ 3.4–3.9%; median D30 ≈ 0.68–0.79%.
  - Top 1%: D7 25%+, D30 13–15%.
  - Sources: [GameAnalytics 2025 report PDF](https://investgame.net/wp-content/uploads/2025/02/2025-GameAnalytics-Mobile-Gaming-Benchmarks.pdf); [GameDev Reports summary](https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks)
- **[Vendor] GameAnalytics 2025 edition (2024 data).** Top-quartile D1 is about 31–33% on iOS and 25–27% on Android. — [Innovecs summary](https://www.innovecsgames.com/blog/mobile-game-retention-benchmarks/)
- **[Vendor] GameAnalytics Q1 2024.** Puzzle games show the highest D7 retention of all genres. — [GameDev Reports, Q1'24](https://gamedevreports.substack.com/p/gameanalytics-benchmarks-in-mobile)
- **[Vendor] GameAnalytics 2026 report** (mobile and PC benchmarks, published January 2026). Exists but its genre figures were not retrieved. — [GameDev Reports 2026](https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game); [PDF](https://investgame.net/wp-content/uploads/2026/01/2026-01-27-2026-mobile-pc-benchmarks_compressed.pdf)
- **[Aggregator, Mistplay-sourced] Genre table.** Match: D1 32.65%, D7 13.98%, D30 7.15%. Puzzle: D1 31.85%, D7 12.18%, D30 5.35%. — [Segwise](https://segwise.ai/blog/mobile-gaming-app-user-retention-strategies)
- **[Aggregator] Casual puzzle.** D1 30–40%, D7 10–20%, D30 3–7%. — [Playio](https://blog.playio.co/retention-by-game-genre)
- **[Aggregator] Puzzle soft-launch targets.** D1 42%, D7 18%, D30 8%, with match-3 slightly higher. — [PixyLiv](https://pixyliv.com/benchmarks)
- **[Aggregator] Puzzle median.** 35% / 14% / 6%. — [GameInsights](https://www.gameinsights.ai/tools/retention-benchmarks)
- **[Vendor/press] Difficulty-related causes.**
  - Frustration (spikes) and boredom (too easy) both drive churn. — [Game Developer](https://www.gamedeveloper.com/business/data-science-and-game-difficulty-tuning-a-new-paradigm-)
  - A difficulty spike shows up as churn in retention charts without revealing the cause. — [Galaxy4Games](https://galaxy4games.com/en/knowledgebase/blog/understanding-game-kpis-metrics-every-publisher-and-studio-should-track)
  - Early-level loss is mostly disinterest. — [devtodev](https://www.devtodev.com/resources/articles/analyzing-match-3-games-with-devtodev)

### Inferences
For a small indie match-3 with no UA budget, a realistic first target is to beat the all-genre median: D1 above 25–30%, D7 above 8–10%, D30 above 3%. The "good puzzle" band is D1 35–40%+, D7 15%+, D30 6%+. These are web/organic-agnostic numbers from mostly paid-UA mobile games. A browser build on Vercel will likely retain lower than store installs; this is an inference, not sourced.

### Gaps
- Primary AppsFlyer, Adjust, Liftoff and Sensor Tower genre retention tables (2023–2026) did not come up in search and could not be fetched. The figures above are from GameAnalytics (via summaries) and secondary aggregators that disagree by up to about 10 percentage points on D1.
- I found no source that quantifies how much of puzzle-genre churn is attributable to difficulty specifically.

## 5. Checklist: what a simple simulation bot should output, and how many runs per level

### Takeaway
Per level, the bot should output:
- win rate with a confidence interval;
- the distribution of outcome margin (time or threat headroom left at a win; how close it got at a loss);
- spread across random seeds;
- special-tile and super-meter usage;
- results for **more than one bot skill profile**.

Researchers average over many runs: all runs predicted human pass rate best in Rovio's work. For win rate, standard binomial statistics put 400 runs at about ±5 percentage points (95% confidence) and 1,000 runs at about ±3 points.

### Cited Findings
- **[Research] Use many runs and the full average.** Human pass rate was best predicted from AI pass rate computed over all runs. Best-run subsets helped only when the average was poor. — [Roohi 2021](https://arxiv.org/html/2107.12061v1)
- **[Research] Useful bot features besides win rate.** Moves-left ratio (ρ=0.74 with human pass rate) and cleared-goals percentage (ρ=0.60). — [Roohi 2021](https://arxiv.org/html/2107.12061v1)
- **[Research] Simulate several strategies or skill levels.** Several strategies predict human success better than one (Anghileri 2018). A simulated population with varying skill, persistence and boredom predicts churn (Roohi 2020). — [PoliMi thesis](https://www.politesi.polimi.it/retrieve/a81cb05c-d584-616b-e053-1605fe0a889a/2018_07_Anghileri.pdf); [Roohi 2020](https://arxiv.org/pdf/2008.12937)
- **[Research] Look at the distribution of moves or attempts, not only the mean.** Kristensen et al. found a negative binomial fits the moves-to-complete distribution. — [arXiv 2107.03305](https://arxiv.org/pdf/2107.03305)
- **[Research] Human-like policy beats a strong search bot for predicting difficulty.** King found a CNN imitating humans beat MCTS. An over-strong bot misleads. — [Gudmundsson 2018](https://www.academia.edu/40020341/Human_Like_Playtesting_with_Deep_Learning)
- **[Research] Bot win rate tells you least on the hardest levels.** — [Roohi 2020](https://arxiv.org/pdf/2008.12937)

### Inferences
**Bot output checklist (per level × difficulty mode).**

1. Runs N and wins. Win rate p with a 95% interval: `±1.96·sqrt(p(1−p)/N)`.
   - N=100: ±10 points
   - N=400: ±4.9 points
   - N=1,000: ±3.1 points
   - N=2,500: ±2 points

   Use **≥400–1,000 runs per level** to compare neighbouring levels; 100 is enough only for coarse screening.
2. **Seed variance.** Win rate per block of seeds (for example 10 blocks of 100). If the block-to-block spread is much larger than the binomial interval, the level depends on luck: some starting boards are unwinnable.
3. **Margin at win.** Distribution, not just the average, of time or threat headroom left (the equivalent of "moves left"). Report the median, the 10th percentile and the share of "near-miss" wins with ≤10% left.
4. **Margin at loss.** How close the bot was to winning, such as goal progress percentage at loss. Many near-miss losses feel fair; far-off losses feel unfair.
5. **Attempts-to-win distribution.** Simulate a "player" who retries until winning, giving the APS mean and the 90th percentile. With no learning between tries, APS is about 1/p.
6. **Feature usage.** Specials created and fired, combos, cascades, shuffles, and super-meter activations per run. Report the share of wins that needed the super and the win rate with the super disabled. That shows how much the super carries difficulty (the earlier finding in this game: 73% → 92%).
7. **Duration of a run** in seconds and number of player actions. Use it to spot slogs and too-quick levels.
8. **Two or three bot skill profiles**, for example greedy-random, greedy-goal and lookahead. Report all of them. A bigger gap between profiles means the level rewards skill more; a tiny gap means luck decides. Calibrate the weakest profile toward the target first-try pass rate of new players.
9. **Per difficulty mode** (easy / normal / hard, as just added to the game), run the full table separately. Check that the modes stay ordered on every level, with no level where "hard" is easier than "normal".
10. **Curve view across levels 1–60.** Flag (a) win-rate drops of more than about 15 points against the previous 3 levels that are not intended sawtooth peaks, (b) first levels of a new world, and (c) monotone stretches with no relief level.

**Calibration after launch.** Once real players exist, fit `humanFirstTryPass ≈ a + b·botWinRate + c·botMarginMedian` on the first few dozen levels. Use it to re-target procedural levels. Recalibrate whenever the bot or the rules change.

### Gaps
- I found no published paper stating a minimum number of bot runs per level. The figures above are standard binomial statistics (my calculation), not sourced industry practice.
- The number of agent runs per level that Rovio and King actually used was not retrieved, because full text was unavailable.
