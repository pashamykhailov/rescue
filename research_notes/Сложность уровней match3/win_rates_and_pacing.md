# Level difficulty curves in commercial match-3: win rates, sawtooth pacing, hard-level cadence, complexity staircase

> Method note (2026-12-15): in this cloud session direct page fetching was blocked for pocketgamer.biz, mobilegamer.biz, gamigion.com, gameworldobserver.com and arxiv.org (DNS not allowed). All findings below come from web-search result snippets/summaries of those pages, not from reading full articles. Exact quotes should be re-checked against the original pages before being used publicly. Source type is marked: **[studio]** = statement by studio staff; **[3rd-party]** = analyst/blog/vendor estimate; **[academic]**; **[fan]** = wiki/community.

## 1. Target pass/win rates and attempts-to-win (early / mid / late; normal vs hard vs super-hard)

### Takeaway
No top studio has published an official numeric win-rate target per level band. The closest primary data: Playrix measures difficulty as "% of attempts lost" and treats 92–95% (i.e. pass rate 5–8% per attempt) as their hardest band, with an example target of 80% difficulty (20% pass per attempt) for a designed level; King measures pass rate per 100 attempts plus time-to-pass/time-to-abandon. Third-party heuristics converge on: breather levels ~85–95% win per attempt, hard spikes ~25–40%, early game attempts-per-success (APS) < 2.

### Cited Findings
- **[studio] Playrix (2019, Game World Observer, talk by Playrix lead level designer):** difficulty is defined as "the ratio of the number of losses to the total number of attempts". The team checks for several levels in a row with the same difficulty and fixes them; this is "especially critical for levels that have a 92%, 93%, or 95% difficulty". A designed level example targets **80% difficulty**, reached by adjusting move counts. Related metrics: dropout rate, attempts before winning. Also: a level should not mix more than ~3–4 elements, "otherwise, the level starts to feel chaotic". — [Game World Observer: Playrix: Creating levels and elements for match-3 games](https://gameworldobserver.com/2019/09/27/playrix-levels-elements-match-3)
  - Interpretation: 92–95% "difficulty" = only 5–8 wins per 100 attempts. NB: this is for a mature Gardenscapes/Homescapes player base that spends boosters/extra moves; not a target for a no-monetization casual game.
- **[studio] Playrix (2016, wnhub interviews):** aimed for a balanced curve "with an optimal number of 'peak' levels"; did not use Fishdom's difficulty as a baseline; "quite often the level seems perfect, but players show that it's not good and we change it or fully reconstruct". — [wnhub: Playrix "Gardenscapes Has 3,5M DAU"](https://wnhub.io/news/marketing/item-2143); [wnhub: Playrix on Homescapes](https://wnhub.io/news/other/item-13211)
- **[studio] King (GDC talks, reported by NBC/Digital Trends/mobilegamer.biz):** difficulty measured via pass rate (passes per 100 attempts), average attempts before pass or quit, and how often the board reshuffles. King's insights team scores a level's fun via a combination of "time to abandon" and "time to pass"; players are bucketed into skill profiles to weight level difficulty. Harder, more skill-based/"puzzly" levels were found the least engaging. — [mobilegamer.biz: How King defines a 'good' Candy Crush Saga level](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/); [NBC New York: Candy Crush AI puzzles](https://www.nbcnewyork.com/news/national-international/candy-crush-ai-puzzles/6259551/?amp=1); [Digital Trends GDC 2024](https://digitaltrends.com/gaming/candy-crush-saga-ai-interview-gdc-2024)
- **[studio] King — Level 65 case (Tommy Palm, ~2013):** the team had to tweak level 65 difficulty down "to the point where 'only' half the users dropped out at that point". Separately (GDC, Jan Wedekind): raising difficulty raised short-term conversion but easier version retained players longer; max recommended level duration depends on difficulty. — [Game Developer: The recipe for Candy Crush Saga: luck, skill and puzzles](https://www.gamedeveloper.com/business/the-recipe-for-candy-crush-saga-luck-skill-and-puzzles); [Game Developer: King's guide to level design for casual games](https://gamedeveloper.com/design/video-king-s-guide-to-level-design-for-casual-games)
- **[studio] King (John Davies, PocketGamer.biz):** the objective, approximate difficulty, and target player experience level are decided at the start of designing each level; automated testing is part of the process. — [PocketGamer.biz: Crafting Candy Crush's difficulty… "complexity staircase"](https://www.pocketgamer.biz/crafting-candy-crushs-difficulty-blockers-level-design-ai-and-the-complexity-staircase/)
- **[3rd-party, consultancy] The Experimentation Group:** Attempts per Success (APS) is the main match-3 difficulty measure. Easy level APS 1.0–1.3 (most pass first try); hard level ~1.8; early game keep APS < 2; an example spike at APS 1.6–1.9 followed by a near-guaranteed bonus level at APS 1.0. Track the distribution of attempts, not the mean. — [The Experimentation Group: Field Notes](https://www.theexperimentation.group/our-work/field-notes)
  - Conversion: APS 1.3 ≈ 77% pass/attempt; APS 1.8 ≈ 56%; APS 2 = 50% (if APS = 1/pass rate).
- **[3rd-party, vendor blog] RNF Technologies:** genre-standard rhythm alternates breather levels at **85–95% win rate** with hard spikes at **25–40%**, roughly one hard level per 5–8 levels; flag levels with completion < 30% or > 90% as outliers. — [RNF Technologies: Mobile Game Level Design](https://www.rnftechnologies.com/blog/level-designing-mobile-game-development)
- **[3rd-party] Game Developer "Smart casual: tile puzzle level design":** levels are tuned or reordered after launch stats arrive; pass-rate KPIs alone are "not entirely valid these days" — recommends a target number of attempts per level instead. Another Game Developer piece: hard levels can bring a lot of money but have quite high churn. — [Game Developer: Smart casual part 1](https://gamedeveloper.com/design/smart-casual-the-state-of-tile-puzzle-games-level-design-part-1); [Game Developer: Tile games level design best practices](https://gamedeveloper.com/design/tile-games-level-design-best-practices-for-testing-like-a-pro)
- **[academic] Kristensen et al. 2021 (arXiv 2107.03305, King data per author affiliation — unverified here):** match-3/bubble-shooter difficulty with limited moves is commonly expressed as average attempts-to-complete (inverse = completion rate); authors argue it is coarse and propose modelling the distribution of moves left, letting designers predict how move-limit changes shift completion. — [arXiv: Statistical Modelling of Level Difficulty in Puzzle Games](https://arxiv.org/html/2107.03305v2)

### Inferences
- For a no-IAP casual game (no boosters to buy, no extra moves), sensible targets map to the *lower* end of commercial difficulty: per-attempt pass ~85–95% for breathers/early levels, ~50–70% for "hard" spikes, rarely below ~40%. Commercial 80–95% *loss* rates exist only because players can buy their way through.
- Our bot figures (water 100→86%, lava 95→51%, chapter 3 88→68%, ceiling ~79→45–55%) sit inside the commercial "breather to hard" band for early chapters; the ceiling's 45–55% would be a "hard" level under these heuristics if applied to *every* chapter-end level — acceptable as a spike, aggressive as a baseline. Note: our bot ≠ human; humans usually lose more than a greedy bot early and less later (unverified, typical).

### Gaps
- No official King/Dream Games/Peak numeric targets for levels 1–20 or late game were found. Full GDC talk transcripts (Darley, Wedekind, Kang 2016) not accessible.
- Could not verify the 2026 GDC/press claims on exact pass-rate thresholds King uses for AI-tested levels.

## 2. Sawtooth / wave pacing; hard-level labeling, rewards, first appearance

### Takeaway
Industry-standard is a repeating ~10-level wave (sometimes described as 5-level sub-waves): ramp up, a "Hard" level mid-cycle, short cool-down, a "Super Hard" crescendo near the end of the cycle, then easy levels. Royal Match (per third-party analyses) shows ~2 labeled hard levels per 10 (hard at x5, super hard at x9), Royal Kingdom ~4 per 10. Labels appear after ~level 40 in Royal Match; King added "Super Hard" in 2017 and "Nightmarishly Hard" in 2018.

### Cited Findings
- **[3rd-party] Gamigion (Royal Match level design insights):** hard levels at Lv 39, 45, 49, 55, 65, 75, 85, 95; super-hard peaks at Lv 59, 69, 79, 89, 99; each learning cycle = new mechanic drop → hard spike → sometimes super-hard crescendo. — [Gamigion: Royal Match level design insights](https://www.gamigion.com/royal-match-level-design-insights/)
- **[3rd-party] Medium (Ekin Melis Sezer, ~2024):** Hard/Super Hard UI treatments first appear at levels 45 and 59; a Hard and a Super Hard level every 10 levels; after familiarization a "slight 5–10-level difficulty cycle"; new obstacles on a regular 10-level rhythm starting at level 21; claims no sudden spikes (conflicts with Funconomy). — [Medium: Game Analysis of Royal Match](https://medium.com/@ekinmelissezer/game-analysis-for-royal-match-and-toon-blast-9c4bff8ef48b)
- **[3rd-party] Medium case study:** describes a 5-level cycle, difficulty rising toward the 5th level then dropping. — [Medium: Case Study on Royal Match](https://medium.com/@abhisekh.nath11/case-study-on-royal-match-by-dream-games-80ebc8b8d877)
- **[3rd-party] Funconomy (~2024):** Royal Match typically 2 hard levels per 10; Royal Kingdom 4 per 10, a real difficulty increase; single blockers with 8+ layers let designers tune "depth" of difficulty with one blocker. — [Funconomy: Unpacking Royal Kingdom's Design](https://www.funconomy.com/post/unpacking-royal-kingdom-s-design)
- **[3rd-party] Naavik via Gaming Route:** Royal Kingdom soft launch harder and less generous with coins than Royal Match, mainly due to two "Kingdom" (attack the Dark King) levels per ten, harder than normal hard levels. — [Gaming Route: Royal Kingdom vs Royal Match](https://gamingroute.com/royal-kingdom-vs-royal-match/)
- **[3rd-party] Naavik:** Royal Match flags some levels Hard/Super Hard; even late levels can be won with ~15 moves left via power-up combos; levels tuned to produce near-misses that push spending on extra moves/boosters; King's Nightmare levels are optional (skip and return to main funnel). — [Naavik deep dive: Royal Match](https://naavik.co/deep-dives/royal-match/); [Naavik: Why "innovative" match-3 levels is not a USP](https://naavik.substack.com/p/why-innovative-match-3-levels-is)
- **[3rd-party guides] Rewards:** hard and super-hard levels are flagged before starting and award more stars (Royal Match). — [Tipsandtricksfor: Royal Match guide 2026](https://tipsandtricksfor.com/royal-match-tips-and-tricks-guide/); labels described as more obstacles + tighter moves (hard), multiple boosters + specific opening needed (super hard) — [Gameworldbase level guides](https://gameworldbase.com/levels/)
- **[3rd-party] Toon Blast (Peak) — Medium analysis:** difficulty rises over levels 1–5 of a cycle, "Hard" around the midpoint, brief cool-down, then climbs to a "Super Hard" peak at the cycle end; after 3–4 failed attempts levels often feel easier (author suspects adaptive difficulty — unconfirmed). — [Medium: Game Analysis of Toon Blast](https://medium.com/@ekinmelissezer/game-analysis-of-toon-blast-mechanics-level-design-difficulty-patterns-and-monetization-signals-022748ae51b4)
- **[fan] Candy Crush Saga wiki:** Super Hard levels on mobile from Jan/Feb 2017; Nightmarishly Hard ("Odus's levels") from Sept 2018; before 23 Mar 2022 at most one Nightmarishly Hard per episode, and such episodes had no Super Hard; since then no limit; "Legendary" tier added 2023 (TV Tropes). — [Candy Crush wiki: Super Hard Level](https://candycrush.fandom.com/wiki/Super_Hard_Level); [Nightmarishly Hard Level](https://candycrush.fandom.com/wiki/Nightmarishly_Hard_Level); [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/CandyCrushSaga)
- **[studio] King (Mick Heijkens via PocketGamer.biz):** level design "isn't as straightforward as each level being harder than the one before"; harder levels aren't made by overflowing the board with blockers. — [PocketGamer.biz](https://www.pocketgamer.biz/crafting-candy-crushs-difficulty-blockers-level-design-ai-and-the-complexity-staircase/)

### Inferences
- A chapter of 5 levels maps naturally onto the half-wave seen in Royal Match/Toon Blast: e.g. 1 breather → 2 normal → 1 harder → 1 chapter-end "hard" (or breather-first as we already do). A "super hard" every second chapter (every 10 levels) would match Royal Match cadence.
- Labeling hard levels + bigger reward is the established pattern to turn a spike into a motivation (opt-in feeling) rather than a wall; labels start only after the player has learned the basics (~level 40 in Royal Match, where levels are short; proportionally later for us is unnecessary — ~level 10–15 is reasonable for a shorter game, inference).

### Gaps
- No studio-official cadence document found; all Royal Match/Toon Blast positions are third-party observations and may drift with live-ops re-tuning.
- No numbers found on per-attempt win rates of labeled Hard vs Super Hard levels.

## 3. Introducing new blockers/mechanics ("complexity staircase") and relation to difficulty

### Takeaway
King introduces blockers on a "complexity staircase": a new mechanic is shown, given enough exposure to learn, then mixed into the wider library; harder levels come from blockers that force prioritization, not from more blockers. Royal Match is observed to drop a new obstacle roughly every 10 levels from level ~21; Playrix caps a level at ~3–4 element types.

### Cited Findings
- **[studio] King (John Davies, senior product manager, PocketGamer.biz):** "We introduce blockers to players on a 'complexity staircase'"; new mechanics need visibility for players to learn and become comfortable, but the game relies on its full blocker library for variety and to avoid repetition. — [PocketGamer.biz](https://www.pocketgamer.biz/crafting-candy-crushs-difficulty-blockers-level-design-ai-and-the-complexity-staircase/)
- **[studio] King (Mick Heijkens, senior game designer):** for challenging levels designers favor blockers requiring prioritisation and decision-making rather than more blockers. — same source.
- **[3rd-party] Ludaxis blog:** describes the staircase as one new blocker/mechanic per step, plus simulated win-rate thresholds with AI bots — not confirmed by King sources. — [Ludaxis: Level design in puzzle games](https://www.ludaxis.io/blog/level-design-puzzle-games-guide)
- **[3rd-party] Royal Match:** new obstacles on a ~10-level rhythm from level 21 ([Medium](https://medium.com/@ekinmelissezer/game-analysis-for-royal-match-and-toon-blast-9c4bff8ef48b)); cycle = mechanic drop → hard spike → super-hard crescendo ([Gamigion](https://www.gamigion.com/royal-match-level-design-insights/)); one analysis says decision density rises ~20% by the end of a cycle (snippet, unverified) — [Gamigion](https://www.gamigion.com/royal-match-level-design-insights/)
- **[studio] Playrix:** ≤ 3–4 elements per level; one idea per level (per GWO summary). — [Game World Observer](https://gameworldobserver.com/2019/09/27/playrix-levels-elements-match-3)
- **[3rd-party] Funconomy:** multi-layer blockers (8+ layers) give difficulty depth with a single element. — [Funconomy](https://www.funconomy.com/post/unpacking-royal-kingdom-s-design)
- **[fan] Candy Crush wiki** keeps a category "Levels with new things" (where each element debuts). — [Candy Crush wiki](https://candycrush.fandom.com/wiki/Category:Levels_with_new_things)

### Inferences
- The pattern: the level introducing a new element is easy (teaching), the next few use it at normal difficulty, the hard spike combines it with known elements. In our game the "new thing" per chapter is a new world/threat (visual), not a new board mechanic — so difficulty steps should not coincide with the visual change; first level of a chapter being a breather (4 colors) already matches this principle.

### Gaps
- No exact studio numbers for "one new element per N levels" (King, Playrix). Royal Match's 10-level rhythm is third-party.

## 4. Too easy (boredom) vs too hard (churn); difficulty spikes and churn data

### Takeaway
Primary evidence leans on the churn side: hard levels raise churn (King level 65; Rovio Dream Blast study: churn-without-completion correlates strongly with difficulty, r = −0.586 vs pass rate). Evidence on boredom from too-easy levels is mostly theoretical (simulation models include "boredom"; Playrix fixes runs of same-difficulty levels).

### Cited Findings
- **[academic + studio data] Roohi, Relas, Takatalo, Heiskanen, Hämäläinen, CHI PLAY 2020 (Aalto + Rovio, Angry Birds Dream Blast):** simulation of per-level pass and churn rates using deep-RL agents + population model with skill, persistence and **boredom**. Overall correlation between difficulty and churn is small (Spearman r = −0.144), but large when churn = players leaving without completing the level (r = −0.586). — [arXiv 2008.12937](https://arxiv.org/pdf/2008.12937); [ACM DL](https://dl.acm.org/doi/10.1145/3410404.3414235)
- **[studio] King:** making level 65 harder raised short-term conversion, easier version retained longer; harder levels increase churn probability (Wedekind); "puzzly" skill levels least engaging. — [Game Developer](https://gamedeveloper.com/design/video-king-s-guide-to-level-design-for-casual-games); [mobilegamer.biz](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/)
- **[studio] Playrix:** several same-difficulty levels in a row is a defect to fix (monotony), especially at high difficulty. — [Game World Observer](https://gameworldobserver.com/2019/09/27/playrix-levels-elements-match-3)
- **[3rd-party analytics] devtodev case:** 8.6–14.4% of users lost at each of the first three levels — attributed to lack of interest rather than complexity. — [devtodev: Analyzing match-3 games](https://www.devtodev.com/resources/articles/analyzing-match-3-games-with-devtodev); metrics recommended: attempts to pass, extra moves after failure, churn per level — [devtodev: Game level progression](https://www.devtodev.com/resources/articles/game-level-progression)
- **[3rd-party] Naavik:** most common Royal Match complaint — levels feel impossible without spending → "rigged" accusations. — [Naavik digest](https://naavik.co/digest/why-dream-games-success-is-a-challenge-to-replicate/)
- **[3rd-party review aggregate] Royal Kingdom:** ~8% of positive reviews praise it as satisfyingly hard; ~8% of negative reviews say the board feels rigged near hard levels. — [Glotier: Royal Kingdom review 2026](https://glotier.com/games/royal-kingdom)

### Inferences
- Early drop-off (levels 1–3) is about interest, not difficulty → early levels should be near-certain wins; difficulty-driven churn appears where a player fails repeatedly on one level. For a game without paid rescue, keep repeated-failure walls rare and short.

### Gaps
- No quantified study on "too easy → boredom churn" in match-3 found.

## 5. Random-board variance (same level, different seeds) and luck

### Takeaway
King explicitly frames luck as a designed ingredient ("Luck in the right places", GDC 2013): removed from the production process but sprinkled in balanced proportions across levels. Studios measure difficulty on distributions over many attempts (seeds), not single runs; Kristensen et al. recommend modelling the distribution of moves left.

### Cited Findings
- **[studio] Tommy Palm, GDC 2013 "Candy Crush Saga Postmortem: Luck in the Right Places":** King "removed luck from the game making process, while sprinkling it in balanced proportions throughout the map and levels". Hints flash a random possible move, not necessarily the best. — [GDC Vault](https://gdcvault.com/play/1018053/Candy-Crush-Saga-Postmortem-Luck); [Internet Archive](https://archive.org/details/GDC2013Palm); [Game Developer](https://www.gamedeveloper.com/business/the-recipe-for-candy-crush-saga-luck-skill-and-puzzles)
- **[studio] King** tracks how often the board reshuffles as a difficulty signal. — [NBC New York](https://www.nbcnewyork.com/news/national-international/candy-crush-ai-puzzles/6259551/?amp=1)
- **[academic] Kristensen et al. 2021:** model full distribution of outcome (moves left) rather than mean completion. — [arXiv 2107.03305](https://arxiv.org/html/2107.03305v2)
- **[3rd-party] Experimentation Group:** track distribution of attempts, not mean. — [Field Notes](https://www.theexperimentation.group/our-work/field-notes)
- **[3rd-party] claims of adaptive help:** Toon Blast reviewers/analysts report levels getting easier after 3–4 fails or "after 40–80 tries" — unconfirmed by Peak. — [Medium: Toon Blast analysis](https://medium.com/@ekinmelissezer/game-analysis-of-toon-blast-mechanics-level-design-difficulty-patterns-and-monetization-signals-022748ae51b4); King publicly maintains candy generation is random within level constraints (secondary source). — [Nuri.uno (2026 blog)](https://www.nuri.uno/2026/05/is-candy-crush-rigged-understanding.html)

### Inferences
- For our deterministic generated levels: measure each level's bot win rate across many seeds and also the spread (e.g. % of runs with very low remaining time) — a level with 70% average but bimodal outcomes feels "unfair".

### Gaps
- No studio has publicly documented seed control or per-seed variance limits; the GDC 2013 talk content beyond the abstract was not accessible.
