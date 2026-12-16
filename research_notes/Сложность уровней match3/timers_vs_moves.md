# Constraint model of match-3 levels: time limit vs move limit vs no limit (and "rescue the hero" framing)

Method note (2026-12-15): web search only. Direct page fetching was blocked in this session for pocketgamer.biz, business.mistplay.com and gamertweak.com (hosts not in the session's network allowlist), so quotes below come from search-result excerpts of those pages, not from reading the full articles. Treat exact wording as "as excerpted"; the facts are consistent across several independent searches.

## 1. When and why did Candy Crush Saga remove timed levels? What happened to Bejeweled Blitz and other timed match-3?

### Takeaway
Candy Crush removed all timed levels in 2018 (fan wiki dates it to 2 May 2018 on the HTML5 build). King's own explanation, given later in interviews, is player stress plus observed player behaviour and feedback: the King president called timed levels "way too stressful" for players, and a King senior level designer called the removal "a conscious decision in response to observing player behaviour and listening to their feedback", with design moving toward "more relaxed, approachable" challenges. No King patch note or data release with numbers was found.

### Cited Findings
- Timed levels in Candy Crush Saga gave the player infinite moves but a finite time limit; they "were removed entirely in 2018" — [TV Tropes: Candy Crush](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/CandyCrush) (fan source)
- Fan wiki: time "was a main feature in Candy Crush Saga before the removal of time levels in 2018"; extra-time candies were removed on HTML5 on 2 May 2018; the "extra moves" candy appears to have been designed to replace extra-time candies, which were removed at the same time as timed levels (2 May 2018); extra-moves candies were themselves removed on 7 May 2020 — [Candy Crush Wiki, removed content](https://candycrush.fandom.com/wiki/File:Out_Of_Time.PNG), [Candy Crush Wiki](https://candycrush.fandom.com/wiki/File:Orange_candy_timed.png) (fan source, unofficial dates)
- Some former timed levels were converted to moves levels (e.g., level 252, previously a timed level where millions of points could be farmed indefinitely, "has been changed into a moves level"); no source says *all* timed levels became moves levels — [Candy Crush Wiki (via search excerpt)](https://candycrush.fandom.com/wiki/Sugar_Drop) (fan source)
- Official-ish reason #1: Mick Heijkens (King, senior game designer) — "the end of timed levels was a conscious decision in response to observing player behaviour and listening to their feedback"; "The design evolved toward challenges that feel more relaxed, approachable, and enjoyable, while still remaining engaging." Article published roughly late 2025 / early 2026 (search tool reported ~340 days old as of 2026-12) — [PocketGamer.biz: Competitive or casual? Designing Candy Crush with "a spectrum of flavours"](https://www.pocketgamer.biz/competitive-or-casual-designing-candy-crush-with-a-spectrum-of-flavours/)
- Official-ish reason #2: Tjodolf Sommestad (President of King) cited timed levels as an example of a mistake: "from a player perspective they were way too stressful!", adding "maybe we should have realised that one a bit earlier" — [PocketGamer.biz: Tjodolf Sommestad, President of King](https://www.pocketgamer.biz/tjodolf-sommestad-president-of-king/)
- Do not confuse with a separate 2018 change: in August 2018 King reduced the number of moves on "hundreds and hundreds of levels" (later normalized so all players get the same moves) — [King Community thread](https://community.king.com/en/candy-crush-saga/discussion/226547/why-dont-you-release-new-levels-with-an-approprate-number-of-moves) (player forum)
- Related King design context: King's difficulty design uses blockers, a "complexity staircase", and AI playtesting bots — [PocketGamer.biz: Crafting Candy Crush's difficulty](https://www.pocketgamer.biz/crafting-candy-crushs-difficulty-blockers-level-design-ai-and-the-complexity-staircase/)
- Bejeweled Blitz is described as a 60-second match-3 for casual players — [marlvel.ai Bejeweled Blitz page](https://marlvel.ai/api/llm/apps/games/bejeweled-blitz) (low-quality aggregator)
- A Game Developer comparative analysis found the compared games scored well for gameplay with tutorials, time limits and power-ups "except for Bejewelled Blitz", whose weakness was lack of variety — [Game Developer: The DNA of Candy Crush Saga and other successful match-3 games](https://www.gamedeveloper.com/business/the-dna-of-candy-crush-saga-and-other-successful-match-3-games)
- Design opinion contrasting timers with move limits ("instead of a timer, you have a fixed number of moves to reach a certain score") — [Shamus Young, "Fixing Match 3"](https://www.shamusyoung.com/twentysidedtale/?p=36563) (opinion)
- Market context: most match-3 titles showed double-digit negative growth in 2022–23 except Candy Crush Saga, Royal Match and Match Masters — all of which are move-based (Match Masters is turn-based PvP) — [Naavik: Match, Jan 2023](https://naavik.co/deep-dives/match-jan-2023/)

### Inferences
- The best-supported reason is stress/player discomfort, stated by King leadership; "behaviour" likely refers to engagement/churn data, but King did not publish it (unofficial interpretation).
- Move limits fit the "relax" motivation: the player can stop and think, put the phone down mid-level, and still face a fail state. Timers remove the thinking pause, which is the core pleasure of a "puzzle" for the casual audience.
- Bejeweled Blitz-style 60-second modes survived as a score-attack niche (competitive, short session) rather than as the progression backbone; the top-grossing saga-style games are all move-limited.
- Monetization note (inference): move limits create a clean "+5 moves" purchase moment at failure; time-based games can sell "+time" too, but the purchase moment is less deliberate.

### Gaps
- No King patch notes or numeric data (retention/churn of timed levels) were found.
- The exact publication date of the Heijkens interview could not be read (page fetch blocked); the Sommestad interview date also not confirmed.
- No reliable revenue/player-count history for Bejeweled Blitz tied to its timer design.

## 2. Audience research on time pressure, relaxation, stress, and accessibility

### Takeaway
The "84% play puzzle games to relax" figure comes from a Mistplay report based on a January 2025 survey of 4,500+ mobile puzzle gamers (relaxation 84%, escapism 54%) — an industry/marketing source. Academic work shows casual games can reduce stress, but none found directly compares timed vs untimed puzzles. Accessibility guidance (Xbox XAG 116) treats time limits as something to avoid unless essential, or make adjustable/disableable — though it explicitly scopes out core gameplay timers.

### Cited Findings
- Mistplay puzzle-game report: 84% of puzzle gamers say their primary motivation is relaxation, then escapism (54%); survey of 4,500+ puzzle gamers on iOS and Android, January 2025 — [Mistplay: Puzzle game trends](https://business.mistplay.com/resources/puzzle-game-trends) (industry, user-acquisition company; methodology not independently verified)
- Other "84%" figures are different things and should not be conflated: Bits & Pieces (jigsaw retailer) — 84% say puzzling is self-care [Bits & Pieces survey](https://www.bitsandpieces.com/blog/stress-relief-hobbies-survey); Aviva — 84% of UK adults did puzzles in last 12 months [Aviva 2022](https://www.aviva.com/newsroom/news-releases/2022/12/a-nation-of-puzzlers-63-percent-of-uk-adults-do-puzzles-at-least-once-a-week/); older PopCap/Information Solutions Group — 84% of white-collar workers said casual games made them feel more relaxed [AWN](https://www.awn.com/news/research-reveals-casual-games-provide-mental-balance-stress-relief)
- Academic: a randomized study (Bejeweled II, 2009) measured EEG/HRV and mood correlates of playing a casual match-3 — [PubMed 19592761](https://pubmed.ncbi.nlm.nih.gov/19592761/); casual games improved mood and decreased stress in Russoniello et al. — [ResearchGate PDF](https://researchgate.net/profile/Carmen-Russoniello-2/publication/289131468_The_effectiveness_of_casual_video_games_in_improving_mood_and_decreasing_stress/links/589b371492851c942ddac68d/The-effectiveness-of-casual-video-games-in-improving-mood-and-decreasing-stress.pdf) (note: older and partly industry-funded)
- A short casual-game break produced more engagement and "affective restoration" than a relaxation condition — [Human Factors (SAGE), 2017](https://journals.sagepub.com/doi/10.1177/0018720817715360)
- A 20-minute casual game (Flower) reduced stress nearly as well as mindfulness meditation among undergraduates — [PubMed 40477391](https://pubmed.ncbi.nlm.nih.gov/40477391/)
- Xbox Accessibility Guideline 116: use time limits only when essential and unavoidable; otherwise give enough time or let players adjust/extend/disable (adjust up to at least 10x default; at least 20 s warning to extend, extendable at least 10 times). Core gameplay timers (e.g., a racing lap timer) are explicitly out of scope — [Microsoft XAG 116: Time limits](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/116)
- XAG 108 recommends difficulty options so players can tune challenge — [Microsoft XAG 108: Game difficulty options](https://learn.microsoft.com/vi-vn/gaming/accessibility/xbox-accessibility-guidelines/108)
- Quantic Foundry places Candy Crush as a casual match-3 in its motivation database; no match-3-specific "Challenge" or "time pressure" profile was found — [Quantic Foundry](https://quanticfoundry.com/), [GDC 2020 player segments slides](https://quanticfoundry.com/wp-content/uploads/2020/08/GDC-2020-Slides-Player-Segments-Quantic-Foundry.pdf)
- Anecdotal player feedback on indie match-3 games: timers described as "no longer fun, just anxiety inducing", "the timer was definitely giving me anxiety"; one dev said they should have made early levels easier "and maybe even removed the timer"; a 60-second timer on an early level was called not "challenging" for a new player — [itch.io comments (aggregated search)](https://itch.io/post/8787219) (anecdotal)
- In big mobile titles, review complaints center on lives/energy gates, difficulty spikes and ads, not timers (because timers are rare there) — [unstar.app blog, 2026](https://unstar.app/blog/candy-crush-royal-match-gardenscapes-homescapes-toon-blast-puzzle-games-ranked-2026) (single-publisher analysis)

### Inferences
- For an audience that plays mainly to relax, a constant countdown is in tension with the core motive; King's own retrospective confirms this.
- Accessibility: even though XAG 116 does not formally cover gameplay timers, removing the countdown (or offering an "easy"/no-timer mode) is aligned with its spirit and benefits players with motor, cognitive, or visual-processing difficulties and older players — a large share of casual audiences.
- Short, optional timed moments (seconds-long, clearly marked as special) are a different thing from timers on every level; the evidence against timers is about timers as the default constraint.

### Gaps
- No peer-reviewed study found that directly compares timed vs untimed match-3 levels on stress/retention.
- Solsten and GameRefinery motivation reports on puzzle audiences were not reachable/found in this pass.
- Mistplay page could not be opened to verify the question wording.

## 3. How do "save the king/character" levels work (Royal Match King's Nightmare, Playrix, Lily's Garden, etc.)?

### Takeaway
Royal Match's King's Nightmare is the prominent counter-example: a rare, optional, skippable special level with a ~60-second timer and a scenario-specific goal (e.g., collect a fire extinguisher). It is a seasoning event between normal move-limited levels, not the core level type. Playrix's "save the character" pin puzzles were largely ad creatives; the UK ASA ruled them misleading in 2020 because they were barely in the game. King's Farm Heroes ad with a descending saw and per-match nails was also banned — the "danger advances with each match" framing is common in ads.

### Cited Findings
- King's Nightmare: after loading, the player has 1 minute (60 seconds) to save the king; if they fail they can retry; the goal depends on the nightmare (fire → collect fire extinguisher; falling → parachute; glass box filling with water → collect objective to get a hammer) — [Old Cynic guide](https://oldcynic.com/royal-match-save-the-king-levels-kings-nightmare), [GamerTweak guide](https://gamertweak.com/save-the-king-royal-match/), [thinglabs guide](https://thinglabs.io/royal-match-tips-to-save-king-robert-on-kings-nightmare-levels) (third-party guides, 1–3 years old)
- Access: appears in place of the level button on Home; player can Play or Skip (skip goes to a normal level); an informal estimate puts frequency at roughly every ~100 levels after level 50 — [GamerTweak](https://gamertweak.com/save-the-king-royal-match) (unofficial estimate)
- Guides disagree on whether boosters can be used in King's Nightmare — [Old Cynic](https://oldcynic.com/royal-match-save-the-king-levels-kings-nightmare) vs [thinglabs](https://thinglabs.io/royal-match-tips-to-save-king-robert-on-kings-nightmare-levels)
- YouTube clears exist at e.g. 24 s and 49 s — i.e., the timer is generous for practiced players — [YouTube: King's Nightmare between levels 215 and 216](https://www.youtube.com/watch?v=bSrC9NapdbQ), [YouTube: between 15 and 16](https://www.youtube.com/watch?v=SYAMEBJ7zIc)
- Wikipedia/App Store describe these as levels where the king is in jeopardy unless a certain number of tiles are cleared — [Wikipedia: Royal Match](https://en.wikipedia.org/wiki/Royal_Match)
- Royal Kingdom (Dream Games): no "nightmare" mode found; uses move-limited goals, leftover moves convert to potions, and "battle levels" against the Dark King (~20% of levels per one analysis) — [Dream Games Helpshift: Royal Kingdom basics](https://dreamgames.helpshift.com/hc/en/6-royal-kingdom-1676903479/faq/305-royal-kingdom-basics/), [Gamigion analysis](https://www.gamigion.com/?p=13276), [Deconstructor of Fun, 2024](https://www.deconstructoroffun.com/blog/2024/07/01/royal-kingdom-will-it-outgrow-its-big-brothers-influence)
- Playrix Gardenscapes/Homescapes core: limited moves, not time ("you're not racing against time... but against a limited number of moves"); extra moves can be bought (e.g., 900 coins for +5); leftover moves turn into special pieces — [TouchTapPlay guide](https://www.touchtapplay.com/homescapes-cheats-tips-strategy-guide/), [AppGamer Q&A](https://www.appgamer.com/gardenscapes/answers/53493-im-stuck-on-level-4901-each-time-i)
- ASA (UK), ruling Sept 2020, reported Oct 2020: Homescapes/Gardenscapes pin-pulling "save the character" ads misleading; the mini-games existed only in distant levels; Playrix said ~0.03% of Homescapes users reached them; Playrix then moved that gameplay earlier — [Game Developer](https://www.gamedeveloper.com/business/uk-regulator-bans-misleading-i-homescapes-i-i-gardenscapes-i-pin-puzzle-ads), [ASA ruling](https://asa.org.uk/rulings/plr-worldwide-sales-ltd-g20-1061644-plr-worldwide-sales-ltd.html), [PocketGamer.biz](https://www.pocketgamer.biz/asa-bans-gardenscapes-and-homescapes-misleading-ads)
- ASA ruling vs King (Farm Heroes Saga ad): genuine match-3 gameplay where each match pulled nails holding a hatch while a saw descended on a cow, ending "FAIL"; banned as misleading — a "Not actual gameplay" disclaimer did not help — [ASA: King.com Ltd ruling](https://www.asa.org.uk/rulings/king-com-ltd.html), [mobilegamer.biz](https://mobilegamer.biz/asa-bans-misleading-mobile-game-ads-from-king-scopely-dark-war-survival-publisher-and-more/)

### Inferences
- Pattern: the big games use the "save the hero" danger fantasy mostly in (a) ads and (b) rare optional special levels; when it is a real level type (King's Nightmare) it is short, skippable, low-stakes (retry) and time-based. The everyday progression stays move-limited.
- In ads, danger is usually framed as advancing per match/turn (saw descends, water fills) — this is exactly what the user finds appealing, and it maps naturally onto per-move escalation rather than per-second.
- Regulatory note for a game whose *core* is rescue-the-hero: the ASA cases punish ads showing gameplay that isn't representative. Because our game's core loop actually is the rescue, ads showing it would be representative — an advantage.

### Gaps
- Lily's Garden and Matchington: no source found describing "save the character" level mechanics in these games (not searched deeply due to tool-call limit).
- Current (2026) King's Nightmare rules not verified from official Dream Games sources; whether the danger visually escalates per second or per move was not documented.
- No source documents Playrix's in-game pin-puzzle levels' constraint model in detail.

## 4. Alternative pressure mechanics when there is no timer

### Takeaway
Without a timer, match-3 games create pressure through (1) a move budget, (2) per-move countdown objects (Candy Crush candy bombs), (3) spreading/regenerating blockers (chocolate, chocolate fountains), and (4) narrative threat that advances per turn (as in ads). These keep a fail state while letting the player think at their own pace.

### Cited Findings
- Candy bombs count down each move (even when trapped in a blocker); on caramel they count down every two moves; they can be defused by matching them or hitting them with specials — [Candy Crush Wiki / search excerpts](https://candycrush.fandom.com/wiki/Level_121) (fan source)
- Chocolate fountains generate chocolate after a set number of moves (usually 2 after the board is clear of chocolate), eating an adjacent candy at random — [Candy Crush Wiki: chocolate](https://candycrush.fandom.com/wiki/chocolate) (fan source)
- Candy Crush Soda: if the player destroys no chocolate in a move, chocolate spreads by one tile (rule documented for Soda, not original Saga) — [Candy Crush Soda Wiki: Chocolate levels](https://candycrushsoda.fandom.com/wiki/Chocolate_levels) (fan source)
- Chocolate spreading can destroy power-ups (tip: don't use a colour bomb near chocolate) — [GamesRadar Candy Crush tips](https://www.gamesradar.com/candy-crush-saga-tips)
- Royal Kingdom hides challenges such as jelly that must be spread across the board — [App Store story (Royal Kingdom)](https://apps.apple.com/dk/ipad/story/id1797271854)
- Move limit as the main fail state; leftover moves convert to rewards/specials (Playrix, Dream Games) — [TouchTapPlay](https://www.touchtapplay.com/homescapes-cheats-tips-strategy-guide/), [Dream Games Helpshift](https://dreamgames.helpshift.com/hc/en/6-royal-kingdom-1676903479/faq/305-royal-kingdom-basics/)

### Inferences (design analysis; unofficial)
- **Move limit only** — Pros: industry standard, readable ("12 moves left"), relaxed pacing, clean "+5 moves" moment, leftover-moves celebration. Cons: danger fantasy becomes abstract unless tied to visuals.
- **Per-move threat (threat rises a fixed step every move, falls when target tiles are collected)** — Pros: keeps the rising-water/lava fantasy fully readable, the player can pause to think, maps 1:1 to the ad-style "each match matters" feel; no hidden pressure. Cons: needs careful tuning — a "net threat per move" balance; risk of soft-lock if the target color is scarce (needs guaranteed target-color supply or shuffle); a move that collects 0 target tiles should feel punishing but not hopeless. Effectively this is a move limit expressed as a meter (threat rate × moves = budget), with bonus moves earned by good play.
- **Countdown objects (bombs N moves)** — Pros: local, readable urgency; good as occasional spice. Cons: adds rules to learn; frustration when bombs spawn out of reach.
- **Spreading blockers (chocolate/lava tiles on the board)** — Pros: thematic fit for lava/water ("liquid creeps onto the board"); pressure is visible on the board itself. Cons: can snowball into unwinnable states; needs a spread cap or a rule like "spreads only if you didn't clear any".
- **No limit at all (pure relaxation, only threat goal)** — Pros: zero stress; good for easy/kids mode. Cons: no fail state means no tension, no stars meaning, weak monetization hooks; danger fantasy loses credibility.
- **Optional short timed specials (King's Nightmare model)** — Pros: adds variety and adrenaline rarely; skippable. Cons: if frequent, reintroduces the stress King removed.
- Recommendation-shaped inference for the project context (the game just removed its countdown): the industry evidence supports keeping the core constraint per-move. Threat that rises per move and falls on target-tile collection is consistent with both King's move-limit lesson and the per-match danger framing used in rescue ads. Timed play, if kept at all, is best as a rare optional mode or a "hard" difficulty option rather than the default.

### Gaps
- No published data comparing retention of per-move-threat meters vs plain move counters.
- No source found on "step-based threat" as a named mechanic in commercial match-3; the comparison above is analytical, not sourced.
