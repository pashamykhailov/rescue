# Player-selectable difficulty (Easy/Normal/Hard) vs hidden DDA in casual / match-3 games

Research date: 2026-12-15. Method note: web search worked, but full-text fetching was blocked by the session network for most hosts (arxiv.org, par.nsf.gov, business.columbia.edu, learn.microsoft.com, gameaccessibilityguidelines.com, pocketgamer.biz, mobilegamer.biz, firebase.google.com, cs.mcgill.ca). Findings below are therefore based on search-result abstracts/snippets of these pages, not on reading full texts; numbers that could not be confirmed are flagged in Gaps.

## 1. Which casual / puzzle / match-3 games offer an explicit difficulty choice, and how is it presented?

### Takeaway
Explicit Easy/Normal/Hard selection is rare among top free-to-play match-3 games (Candy Crush, Royal Match); they instead use a single tuned level curve plus visible per-level labels ("Hard"/"Super Hard") and hidden data-driven tuning. Explicit choice exists mostly in smaller/premium puzzle games, usually as an untimed "Zen"/relaxed mode rather than graded difficulty.

### Cited Findings
- Bejeweled 3 (PopCap, 2010) shipped a "Zen" mode: untimed, endless Classic where the player cannot run out of moves; PopCap's Jason Kapalka pitched it (with breathing-pacing features) as a way to "lose your stress." Reviewers were mixed ("gimmicky" vs relaxing) — [Kotaku](https://kotaku.com/5678417/bejeweled-3s-zen-mode-will-put-you-in-a-trance); [AOL/Joystiq](https://www.aol.com/2010/11/01/bejeweled-3-zen-mode-will-help-you-kick-back-and/); [PC Gamer review](https://pcgamer.com/bejeweled-3-review)
- Small App Store match-3 titles advertise relaxed/zen play: "Simple Match 3" has a mode without move limits/goals and users requested a zen mode; "Matching in the Rain" markets "no time limits"; "Candy Jewel World Match 3" offers easy and difficult levels and says difficulty can be changed at any time — [Simple Match 3](https://apps.apple.com/app/id6482984389); [Matching in the Rain](https://apps.apple.com/us/app/id673249080); [Candy Jewel World](https://apps.apple.com/us/app/id627977589?l=en-us)
- Royal Match labels individual levels "Hard" / "Super Hard"; players use these labels as signposts. App Store reviews complain labels are inconsistent (some unlabeled levels feel harder than "Super Hard") and that late Super Hard levels push toward boosters (anecdotal) — [Royal Match App Store](https://apps.apple.com/us/app/royal-match/id1482155847)
- A Gamigion article describes a "Hard Level Labelling" experiment in which revenue rose across all levels, not only labelled ones — players "grind toward the markers," labels added goals to a featureless progression (attribution to a specific studio not confirmed from the snippet) — [Gamigion](https://www.gamigion.com/?p=20712)
- Candy Crush Saga also shows hard-level markers on the map — [Candy Crush wiki: Hard level locked](https://candycrush.fandom.com/wiki/File:Hard_level_locked.png)
- Outside mobile: Celeste's "Assist Mode" (granular sliders, available any time) is the most cited model of a player-controlled easier mode — [Vice](https://www.vice.com/en/article/celeste-difficulty-assist-mode); Star Wars Jedi: Fallen Order lets difficulty be changed at any time — [EA](https://www.ea.com/news/jedi-fallen-order-accessibility-features)
- Google's Firebase documentation has a use case "Determine difficulty selection to maximize engagement" (Remote Config personalization), i.e. picking the *default* difficulty per player automatically — [Firebase](https://firebase.google.com/docs/remote-config/personalization/use-cases/difficulty-selection) (page title only; content not fetched)

### Inferences
- In top-grossing F2P match-3 the industry pattern is "one curve for all + labels + hidden tuning," not a menu choice. A game with an Easy/Normal/Hard switch is unusual in the genre — this can be a differentiator (kids/relaxed audience) but has little direct genre data behind it.
- The closest genre precedent for "Easy" is "Zen/Relaxed = no timer/no fail," which maps well onto the user's change of removing the timer.

### Gaps
- No found mobile match-3 title in the top charts with a global Easy/Normal/Hard selector; no published data from any such title.
- Could not verify whether Gamigion's labelling experiment was Royal Match/Dream Games.

## 2. Research on difficulty selection vs adaptive difficulty (retention, engagement, accessibility)

### Takeaway
Academic evidence is mixed and mostly non-mobile: players report more autonomy and prefer selectable difficulty, but choice itself does not reliably increase motivation or enjoyment; well-done DDA can improve experience. Accessibility guidelines (Xbox XAG 108, Game Accessibility Guidelines) explicitly recommend multiple difficulty options changeable at any time without losing progress.

### Cited Findings
- Smeddinck et al., CHI 2016: compared menu-based (player-chosen), embedded and automatic difficulty adjustment across two studies; adjustment type affected perceived autonomy, other player-experience measures were not affected as expected; players preferred selectable difficulty over automated adjustment — [Smeddinck et al. CHI 2016 PDF](https://www.cs.mcgill.ca/~jeromew/data/COMP766/CHI2016/p5595-smeddinck.pdf) (summary from search snippet)
- Lomas et al., CHI 2017 "Is Difficulty Overrated?" (educational game, first experiment n≈10,472): letting players choose difficulty did not increase motivation at moderate difficulty; produced an inverted-U by depressing motivation at easy and hard levels; novelty (moderate frequency of change) maximized engagement; recommendation: early game should minimize difficulty and give moderate novelty — [CMU HCII preview](https://hcii.cmu.edu/news/chi-preview-researchers-hcii-believe-difficulty-can-be-overrated-games); [TU Delft record](https://repository.tudelft.nl/record/uuid:c8957097-737e-4587-9ec8-c42984c48957)
- Denisova & Cairns, CHI PLAY 2015: provides empirical support that DDA could improve player experience (does not compare to player choice) — [Denisova CHI PLAY 2015](https://www-users.york.ac.uk/~pc530/pubs/Denisova_CHIPLAY15.pdf)
- TU/e paper "How to present game difficulty choices? Exploring the impact on player experience" (CHI 2016 lineage) — presentation of choices matters — [TU/e](https://research.tue.nl/en/publications/how-to-present-game-difficulty-choices-exploring-the-impact-on-pl/) (content not fetched)
- Xbox Accessibility Guideline 108 "Game difficulty options": goal — every player can enjoy and complete the game regardless of skill by providing multiple difficulty options; added implementation guideline — let players change difficulty at any time without losing game progress — [XAG 108](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/108); [XAG version history](https://learn.microsoft.com/ar-sa/xbox/accessibility/xag-version-history)
- Xbox XAG 116 covers time limits (relevant to removing/extending a timer) — [XAG 116](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/116)
- Game Accessibility Guidelines: "Allow difficulty level to be altered during gameplay, either through settings or adaptive difficulty" (Braveland given as example) — [GAG](https://gameaccessibilityguidelines.com/allow-difficulty-level-to-be-altered-during-gameplay-either-through-settings-or-adaptive-difficulty/)
- Survey of DDA in videogames (2020) — [arXiv 2007.07220](https://arxiv.org/pdf/2007.07220)

### Inferences
- For a kids/casual audience the strongest normative support for an explicit choice is accessibility (finishing the game), not proven retention gains.
- Lomas et al. suggest choosing difficulty is not a motivation booster by itself; a good default and early-game ease matter more than the menu.

### Gaps
- No peer-reviewed study found that directly measures retention (D1/D7/D30) of an explicit Easy/Normal/Hard selector in a mobile match-3. General findings are mostly PC/lab/educational games.
- Full numbers from Smeddinck 2016 not retrieved (network block).

## 3. Hidden DDA in match-3 / F2P: EA, King, player suspicion, retention, ethics/regulation

### Takeaway
Hidden adaptive difficulty is well established in F2P: EA published DDA/engagement-optimization research, King tunes levels with player data (segments by skill, A/B tests, AI rework of old levels) but publicly denies per-spender rigging. A field experiment in a F2P puzzle game found easier puzzles for churn-risk players cut immediate IAP but increased retention and total long-term revenue. Regulators (EU) are starting to look at "artificial difficulty barriers"; DDA is discussed as a possible dark pattern.

### Cited Findings
- EA: Xue, Wu, Kolen, Aghdaie, Zaman, "Dynamic Difficulty Adjustment for Maximized Engagement in Digital Games," WWW Companion 2017, pp. 465–471, DOI 10.1145/3041021.3054170 (results not retrieved) — [record](https://ir.webis.de/anthology/2017.wwwconf_conference-2017c.59/)
- EA: Chen et al., "EOMM: An Engagement Optimized Matchmaking Framework" (2017) — optimizes matchmaking for engagement/churn; equal-skill matching is a special case; PvP, not match-3 — [arXiv 1702.06820](https://arxiv.org/pdf/1702.06820); German press framed it as "players who stay longer also buy more" — [ComputerBase 2018](https://www.computerbase.de/2018-01/matchmaking-schwierigkeit-mikrotransaktionen/)
- EA was granted a DDA patent (reported by NME); USPTO has several "Dynamic difficulty adjustment" patents (e.g. US 10,286,323; 10,807,004; 11,369,880) — [NME](https://www.nme.com/news/ea-granted-patent-dynamic-difficulty-adjustment-technology-2915676); [USPTO 10286323](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10286323)
- Ascarza, Netzer, Runge — field experiment on DDA in a popular F2P mobile puzzle game (working paper 2023, published in Int. J. of Research in Marketing 2025): players at higher churn risk got increasingly easier puzzles; lower difficulty often substitutes for IAP short-term, but higher engagement/retention yields an overall positive effect on monetization; stronger effects for players prone to progress; prior spenders showed the largest IAP increase; per Columbia brief, for "spender" users 94% of extra revenue came from premium items — [Columbia paper PDF](https://business.columbia.edu/sites/default/files-efs/citation_file_upload/Personalized_games.pdf); [Columbia brief "Easier games, more revenue"](https://business.columbia.edu/research-brief/digital-future/easier-games-more-revenue)
- King patents describe reviewing failed-attempt data so difficulty can be adjusted when players fail too often (data-driven tuning, not per-payer targeting) — [US 9,592,444](https://www.patentarcade.com/video-game-patent/US9592444/method-for-implementing-a-computer-game); [King patents list](https://patents.justia.com/assignee/king-com-ltd); also a patent on "Dynamic game difficulty modification via swipe input parameter change" — [Justia 11498006](https://patents.justia.com/patent/11498006) (assignee not verified)
- King at GDC: players segmented into skill profiles, level difficulty weighted with that data; A/B test of level 65: harder raised short-term conversion, easier retained players longer (per search summary of PocketGamer.biz/GDC coverage) — [PocketGamer.biz](https://www.pocketgamer.biz/king-on-finding-the-fun-in-candy-crush); King prunes/reworks "bad" levels — [mobilegamer.biz](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/); King uses AI to update old levels so players aren't "bored, stuck or frustrated" (2025) — [WTOP/AP](https://wtop.com/national/2025/05/how-candy-crush-uses-ai-to-keep-players-coming-back-to-its-puzzles/); "complexity staircase" — [PocketGamer.biz](https://www.pocketgamer.biz/crafting-candy-crushs-difficulty-blockers-level-design-ai-and-the-complexity-staircase)
- Player suspicion: 2014 allegations that Candy Crush punishes persistent/paying players; King's Tommy Palm denied, saying difficulty is adjusted at equal rate for all players — [GamesBrief 2014](https://www.gamesbrief.com/2014/02/if-king-fixes-candy-crush-saga-to-make-you-pay-more-based-on-your-behaviour-they-are-going-to-prison); forum anecdotes "level becomes passable right before I quit" — [King community](https://community.king.com/en/candy-crush-saga/discussion/comment/1808304); Deceptive Patterns catalogue entry on "impossible levels" — [deceptive.design](https://deceptive.design/articles/candy-crush-saga-impossible-levels)
- Ethics/regulation: DDA named as a game design that could be assessed as a dark pattern (though it strains the definition) — [Internet Policy Review](https://policyreview.info/articles/news/unmasking-dark-patterns-video-games/1739); EU Digital Fairness Act proposal (2026, not yet law) reportedly targets mechanisms creating artificial difficulty barriers / illusory free progression, and pay-to-progress for minors; EU CPC network actions included Candy Crush (no breach established) — [Lewis Silkin, Nov 2026](https://www.lewissilkin.com/insights/2026/11/12/come-on-now-play-fair-what-the-digital-fairness-act-means-for-video-games-102o9e6); [Pinsent Masons](https://www.pinsentmasons.com/out-law/analysis/digital-fairness-act-proposal-puts-video-game-monetisation-models-in-focus)

### Inferences
- Hidden DDA that *eases* difficulty for struggling players is the evidence-backed retention lever (Ascarza et al., King's level-65 test). DDA that *raises* difficulty to drive purchases is the ethically/regulatorily risky variant, especially for kids.
- An explicit, transparent Easy/Normal/Hard switch is regulatory-safe by design (player-controlled, visible) — a reasonable fit for a small game without monetization.

### Gaps
- EA 2017 DDA paper's quantitative results not retrieved (reported elsewhere as ~9% more rounds played, but NOT verified here — do not cite without checking).
- No independent evidence confirming or refuting spender-targeted difficulty in Candy Crush.
- Exact DFA wording not checked against Commission text.

## 4. Interaction with monetization: does easy mode reduce booster/IAP spend? How are zen modes rewarded?

### Takeaway
Direct data on explicit easy modes and IAP was not found. The closest evidence (DDA field experiment) shows easier play reduces immediate IAP but raises long-term revenue via retention. Zen modes historically remove fail states/timers and typically offer no or separate scoring, but documented reward rules per mode in mobile match-3 were not found.

### Cited Findings
- Lower difficulty tends to substitute for IAP short-term but increases engagement/retention and net monetization; authors suggest DDA can raise both ad and premium revenue — [Ascarza/Netzer/Runge](https://business.columbia.edu/sites/default/files-efs/citation_file_upload/Personalized_games.pdf); [HBS Working Knowledge on retention in freemium](https://hbswk.hbs.edu/item/the-twofold-effect-of-customer-retention-in-freemium-settings?cid=wk-rss)
- King level-65 A/B: harder → more short-term conversion; easier → longer retention (search-summary of GDC coverage) — [PocketGamer.biz](https://www.pocketgamer.biz/king-on-finding-the-fun-in-candy-crush)
- Hard-level labels reportedly increased revenue across all levels (goal-setting effect) — [Gamigion](https://www.gamigion.com/?p=20712)
- Bejeweled 3 Zen: endless, cannot lose — i.e. no fail state rather than reduced rewards — [Kotaku](https://kotaku.com/5678417/bejeweled-3s-zen-mode-will-put-you-in-a-trance)
- Celeste originally "branded" save files that used Assist Mode with an icon; this was criticized as othering — [Vice](https://www.vice.com/en/article/celeste-assist-mode-change-and-accessibility)

### Inferences
- For a game with no IAP/ads yet (this project), the monetization trade-off is moot now; if boosters are added later, easy mode will likely lower booster demand but may raise retention.
- Marking/penalizing easy-mode progress (Celeste's branding) is a documented negative; reduced stars per mode is untested in the literature.

### Gaps
- No source found on star/reward differences per difficulty mode in mobile match-3, or on leaderboard exclusion for zen modes in mobile.
- No data on booster spend by explicit difficulty mode.

## 5. Best practices: defaults, naming, rewards per mode, switching mid-progress

### Takeaway
Guidelines converge on: offer multiple options, allow switching anytime without losing progress, avoid judgmental labels ("Cheat," "intended way"), don't brand/penalize players who use easier settings; keep the early game easy and pick a sensible default (possibly personalized).

### Cited Findings
- Change difficulty at any time without losing progress — [XAG 108](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/108); [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/allow-difficulty-level-to-be-altered-during-gameplay-either-through-settings-or-adaptive-difficulty/)
- Naming: Celeste's mode was first "Cheat Mode," renamed "Assist Mode" because the designer found it "judgmental"; goal: players "safe to float around between loosely-defined difficulty levels... without judgement or implication that they aren't playing the game 'as intended'"; later wording mentioning "intended" difficulty still felt othering to some and caused some to skip the game — [Vice](https://www.vice.com/en/article/celeste-difficulty-assist-mode); [Vice (change & accessibility)](https://www.vice.com/en/article/celeste-assist-mode-change-and-accessibility); [Wireframe](https://wireframe.raspberrypi.com/articles/the-new-normal-the-indie-developers-changing-our-conceptions-of-difficulty)
- Cuphead's "Simple" mode removed boss mechanics/stages (locking content), criticized vs Celeste's approach of tuning parameters — [Wireframe](https://wireframe.raspberrypi.com/articles/the-new-normal-the-indie-developers-changing-our-conceptions-of-difficulty)
- Thorson: traditional difficulty select would require redesigning/retesting every level per difficulty — reason Celeste used parameter sliders instead — [Wireframe](https://wireframe.raspberrypi.com/articles/the-new-normal-the-indie-developers-changing-our-conceptions-of-difficulty)
- Early game should minimize difficulty; choice alone doesn't raise motivation — [CMU HCII](https://hcii.cmu.edu/news/chi-preview-researchers-hcii-believe-difficulty-can-be-overrated-games)
- Default selection can be personalized to maximize engagement (Firebase use case) — [Firebase](https://firebase.google.com/docs/remote-config/personalization/use-cases/difficulty-selection)

### Inferences (applied to the "rescue the hero" match-3)
- Implement modes as parameter multipliers on the generated level curve (timer/threat rate/target %) rather than separate level sets — cheap and consistent with Celeste's reasoning; the project's generator (`LEVEL_GEN`) suits this.
- Default to Normal (or the relaxed option for very young players); let the setting be changed from settings/pause at any moment without resetting progress or stars.
- Prefer friendly names ("Спокойно / Обычно / Испытание" style) over "Easy/Hard"; do not mark the map or save for easy mode.
- Since stars are tied to remaining time (`starsFor`), and the timer was removed, star rules per mode must be redefined; literature gives no standard — keep it simple and non-punitive (same stars in all modes, or bonus cosmetic for hard rather than penalty for easy).
- Optionally combine: explicit mode + light hidden "mercy" assistance after repeated failures (the King/Ascarza evidence), which only ever eases difficulty — transparent and ethically safe for a kids' audience.

### Gaps
- No A/B data on naming effects ("Relaxed" vs "Easy") in mobile games.
- No source found comparing "choose at first launch" vs "choose in settings" for casual mobile.
