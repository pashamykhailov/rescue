# Time pressure vs untimed play in match-3 / casual puzzle games (as of December 2026)

Source-quality tags: **[primary]** = developer statement, official doc or the paper itself; **[press]** = trade or games press; **[fan]** = fan wiki / forum / user review; **[snippet]** = seen only as a search-result extract, page not opened; **[bot]** = measured with the project's own simulation bot during this research, not published evidence.

## 1. How have leading match-3 and puzzle games handled timers, why, and with what result?

### Takeaway
The two largest match-3 lineages both found that the mass audience prefers the core match-3 loop without a strict clock: Bejeweled (2001, by accident) and Candy Crush (timed levels dropped around 2018; King explained why in January 2026). But timers are not dead. One-minute score modes worked (Bejeweled Blitz) and timed levels are now normal in a neighbouring genre (Match Factory, Color Block Jam), where they are also tied to selling extra time.

### Cited Findings

**Bejeweled (PopCap)**
- In testing (early 2001) the team had a timed and an untimed mode and "assumed timed would be the default", yet the untimed one "was the version everyone wanted to play". Jason Kapalka: "My mom doesn't know about balance or fairness or that stuff, but she just likes playing the version with no timer." [press, designer quoted] — [Kotaku, 10 July 2020](https://kotaku.com/from-bejeweled-to-plants-vs-zombies-how-popcap-got-jus-1844338169)
- The original timed mode is almost exactly option (a): a meter drains in real time, matches refill it, and "as the game progressed... the Gem meter would decrease more quickly" until the player fails. There is no separate countdown; **acceleration is what ends the game**. Described in the methods section of [Cox et al., CHI 2012](https://www-users.york.ac.uk/~pc530/pubs/Cox_CHI2012.pdf) [primary]
- The untimed mode ends when no moves are left, i.e. it has a natural end other than a clock — [Cox et al., CHI 2012](https://www-users.york.ac.uk/~pc530/pubs/Cox_CHI2012.pdf)
- Bejeweled 3 (2010) shipped many tempos side by side: Classic (no timer, ends when out of moves), Zen (endless, "impossible to run out of moves"), Lightning (one-minute limit, Time Gems add time), Diamond Mine (timer, but clearing dirt lines adds 30 s or 90 s), Ice Storm (rising ice), Butterflies (threat climbs) — [Wikipedia: Bejeweled 3](https://en.wikipedia.org/wiki/Bejeweled_3) (article itself flagged as needing more citations)
- Zen was included because PopCap learned that many people play to relax, which surprised Kapalka [press, snippet] — [AOL Games, Nov 2010](https://www.aol.com/2010/11/01/bejeweled-3-zen-mode-will-help-you-kick-back-and/)
- **Ice Storm is the closest precedent for "a threat rises, matches push it down, no countdown"**: columns of ice rise; matches push them down or destroy them; the rise rate increases; after about 7.5 minutes it enters sudden death; when a column reaches the top the player gets a few seconds of grace before losing [fan] — [Bejeweled Wiki: Ice Storm](https://bejeweled.wiki.gg/wiki/Ice_Storm_mode)
- **Butterflies is the closest precedent for option (b)**: butterfly gems "rise upwards with each move" and the game is lost if one reaches the spider at the top [press, snippet] — [PC World](https://www.pcworld.com/article/499547/bejeweled_3-2.html). Destructoid words the trigger as each cleared set [snippet] — [Destructoid](https://www.destructoid.com/review-bejeweled-3/). One user review calls it "the most relaxing mode in Bejeweled 3" [fan, snippet] — [Giant Bomb user review](https://www.giantbomb.com/bejeweled-3/3030-33019/user-reviews/2200-17885/)
- Bejeweled Twist (2008) put a counter on bombs that drops by one with every move, not every second [snippet] — [Wikipedia: Bejeweled Twist](https://en.wikipedia.org/wiki/Bejeweled_Twist)
- **Bejeweled Blitz**: a five-minute timer "turned out to be quite long, and pretty boring"; they tried 4, 3, 2 minutes; an accidental 10-second build was preferred to two minutes; they settled on one. Blitz was *added* to the existing game as a mode; Bejeweled 2 then returned to the top 10, total sales about 4 million [press report of Kapalka's GDC Europe talk] — [Game Developer, 18 Aug 2010](https://gamedeveloper.com/game-platforms/gdc-europe-popcap-s-kapalka-talks-i-bejeweled-blitz-i-origins-calls-social-games-a-bit-evil-)

**Candy Crush Saga (King)**
- Best single source found. Senior game designer Mick Heijkens: ending timed levels "was a conscious decision in response to observing player behaviour and listening to their feedback". "We learned over time that strict time constraints during the core match-3 gameplay moments" did not consistently match the intended experience, and from an accessibility view not all players can react at the same speed. "The design evolved toward challenges that feel more relaxed, approachable, and enjoyable, while still remaining engaging." No metrics were given [primary statement in press] — [PocketGamer.biz, 8 Jan 2026](https://www.pocketgamer.biz/competitive-or-casual-designing-candy-crush-with-a-spectrum-of-flavours/)
- Removal is dated to 2018; timed levels mostly had limits around 1 minute or less [fan, snippet] — [Candy Crush Wiki](https://candycrush.fandom.com/wiki/Sugar_Drop). Exact date not confirmed by King.

**Royal Match (Dream Games)**
- Core levels are move-based; occasional "King's Nightmare" levels put the king in jeopardy unless a number of tiles are cleared [snippet] — [Wikipedia: Royal Match](https://www.wikipedia.org/wiki/Royal_Match)
- User reviews are split: some prefer these levels "because there's more pressure"; a common complaint is that they are rare compared with the ads [fan, snippet] — [AppGamer reviews](https://www.appgamer.com/royal-match/reviews/), [App Store listing](https://apps.apple.com/us/app/royal-match/id1482155847)
- A guide describes them as palate cleansers that break routine but can feel draining [weak source, snippet] — [LootBar](https://www.lootbar.com/blog/en/save-king-robert-without-getting-stuck-guide.html)

**Counter-trend: timed levels in match-3D and block puzzles**
- "Today, timed puzzles are normal with Color Block Jam as its most recent and successful example." Match 3D "leaned into time pressure early, and it still worked". But timers "add stress, and stress kills retention unless the base loop is genuinely satisfying" [press opinion; page shows 31 March, year not shown, probably 2026] — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/the-making-of-match-3d)
- The same article: Triple Match 3D won first by replacing the clock with limited slots as the main fail factor; "the tension moved from 'can you hurry' to 'can you think'". Match Factory later put a timer on top — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/the-making-of-match-3d)
- Match Factory's own store text: each level is "equipped with a timer, you'll need to think fast and act even faster" [snippet] — [App Store](https://apps.apple.com/us/app/match-factory/id6449094229). User reviews link the timer to paying for extra time [fan, snippet] — [review aggregator](https://appireview.pages.dev/net.peakgames.match)

### Inferences
- The consistent pattern is *calm core, pressure as an optional or occasional spice*. A match-3 where every level is against the clock goes against what King and PopCap say they learned.
- The modern success of timers is partly a business fit (failure sells more time). This project has no purchases, so it would carry the stress without that benefit.
- A rescue game does gain from urgency: the fantasy is a danger that moves. Removing all pressure would undercut it; the question is which clock to keep.
- Two clocks at once (rising threat + countdown) are unusual. In the examples above there is normally one: a meter, or a countdown, or moves.

### Gaps
- No public A/B data from King, PopCap or Dream Games on timed vs untimed retention.
- No developer statement found on King's Nightmare timing or why it is occasional.
- Two Dots and Puzzle Quest: nothing reliable found in the searches made, so no claims are made here.

## 2. What does research say about time pressure, stress, enjoyment, flow and performance, especially for children and slower players?

### Takeaway
Time pressure raises immersion or flow on average in small adult studies, but it did not raise enjoyment, and the effect **reverses for less skilled players**. Adjusting speed to the player works better than one fixed speed. Evidence on children in timed *games* is thin; school-test evidence suggests that an *unseen* time limit is worse than a visible one.

### Cited Findings
- **Bejeweled, timed vs untimed** (N = 22, students aged 18–22, about 15 min): immersion 113.5 vs 81.3, perceived challenge 15.6 vs 8.8; scores did not differ significantly. The authors attribute it to having to solve problems quickly, not act quickly — [Cox, Cairns et al., CHI 2012, exp. 2](https://www-users.york.ac.uk/~pc530/pubs/Cox_CHI2012.pdf) [primary]
- **Tetris, slow vs fast, by skill** (N = 20, aged 18–26): experts were more immersed at high speed (110.4 vs 81.9); **novices were more immersed at low speed (106.2 vs 83.2)**; interaction F(1,18) = 53.37, p < 0.001 — [Cox et al., CHI 2012, exp. 3](https://www-users.york.ac.uk/~pc530/pubs/Cox_CHI2012.pdf)
- **3D shooter with vs without countdown**: time pressure produced more flow, but intrinsic motivation, engagement, performance and *enjoyment* did not differ; within the timed group, competence tended to fall as felt pressure rose (not significant) — [Yildirim, METU thesis](https://open.metu.edu.tr/handle/11511/25101). Sample reported as 106, limit 120 s [snippet] — [author slides](https://www.slideshare.net/slideshow/a-psychological-approach-to-video-game-enjoyment/67556041)
- **Hidden adaptive timer** (N = 42, aged 19–33, 90 s shooter): the on-screen clock ran up to 1.4× slower for players doing badly and 1.4× faster for those doing well (real length 72–108 s). Immersion was higher (121.1 vs 113.5, p = 0.010), score spread was much smaller (SD 50 vs 144), and no participant reported noticing — [Denisova & Cairns, CHI PLAY 2015](https://www-users.york.ac.uk/~pc530/pubs/Denisova_CHIPLAY15.pdf) [primary]
- A CHI 2016 study of difficulty adjustment in casual games found overall experience was *not* notably changed by automatic adjustment [snippet], so adaptive pace should not be oversold — [Smeddinck et al.](https://www.cs.mcgill.ca/~jeromew/data/COMP766/CHI2016/p5595-smeddinck.pdf)
- **Children aged 7–9, timed maths test, visible timer vs none** (N = 44): anticipatory anxiety was lower with a visible timer (13.84 vs 15.54, p = 0.008, d = 0.42), off-task behaviour was lower, scores did not differ. 25% looked at the timer more than 7 times, which the authors read as possible novelty or distraction — [2025 study, PMC12731990](https://pmc.ncbi.nlm.nih.gov/articles/PMC12731990/)
- That paper reports that Hallez & Rebecchi (2024) found higher anxiety *and* lower scores when the limit had no visible timer — [PMC12731990](https://pmc.ncbi.nlm.nih.gov/articles/PMC12731990/)
- **Trance / "one more go"**: 60 Candy Crush players; a balanced challenge gave more flow and arousal, less boredom and a stronger urge to continue than easy levels. People who play to escape boredom had more flow; Dixon: "although it elevates your mood, it also increases your urge to keep playing". Larche suggests in-game time-limit options [press release of a 2021 paper] — [ScienceDaily / Univ. of Waterloo](https://www.sciencedaily.com/releases/2021/07/210721102333.htm)
- An earlier small study reported that playing the casual match-3 Bejeweled II can raise mood and lower stress [snippet; abstract not read in full] — [PubMed 19592761](https://pubmed.ncbi.nlm.nih.gov/19592761/)

### Inferences
- The developer's fear is justified for slow players: what makes the game absorbing for a fast player is what pushes a slow one out. The bot's steep win-rate curve and the Tetris result point the same way.
- The trance risk comes from well-balanced flow plus no stopping point, not from the absence of a timer. Candy Crush, used in that study, is untimed at level scale. The countermeasure is clear level endings and pauses between levels, not a countdown.
- Immersion is not enjoyment. These studies do not show that players *like* the timed version more.

### Gaps
- No study found comparing timed and untimed match-3 for **children's enjoyment**. The children's data are from a maths test, so transfer to a game is a guess.
- All adult samples are small, mostly students; Cox reports immersion questionnaires only, and its exp. 2 statistics are described inconsistently (between-subjects design, "paired" t-tests).
- A language-app company (Studycat) says it removed timers from children's games, but the page could not be opened, so its reasons are unverified: [Studycat blog](https://studycat.com/blog/why-we-removed-timers-from-our-language-learning-games/)

## 3. What happens with a recovering meter and no time limit, and how do designers guarantee an ending?

### Takeaway
A meter that both sides push can stalemate, and the standard cure is to let the situation become unbalanced over time (escalation or sudden death) or to measure something that only moves one way. For this particular game the project's bot suggests true stalemates are **rare**: with the countdown removed, a typical level still ends in 1–3 minutes. The real problem is a long tail for slow players.

### Cited Findings
- Ernest Adams on stalemate: "a game that goes on forever with neither player able to assume a commanding lead". Negative feedback that is too strong "can produce stalemates or even wild swings". Ideal: the game "starts off even and balanced, but slowly becomes unbalanced over time until one player inevitably wins", and once decided "shouldn't take too long to finish" — [Designer's Notebook: Positive Feedback, Game Developer, 4 Jan 2002](https://gamedeveloper.com/design/designer-s-notebook-positive-feedback)

Ways of guaranteeing an ending, with examples:

| Method | Example | Source |
|---|---|---|
| Slow escalation | Original Bejeweled timed mode: meter drains faster as play goes on | [Cox 2012](https://www-users.york.ac.uk/~pc530/pubs/Cox_CHI2012.pdf) |
| Escalation + late sudden death + grace seconds | Bejeweled 3 Ice Storm: rise rate grows, sudden death after ~7.5 min | [Bejeweled Wiki](https://bejeweled.wiki.gg/wiki/Ice_Storm_mode) [fan] |
| Tiebreaker that forces a result | Clash Royale (Sept 2019 update): tiebreakers replaced draws in most modes; lowest tower health loses; stated reason was exciting final minutes | [Supercell dev post](https://devtrackers.gg/clash-royale/p/a23074d0-official-what-we-ve-been-up-to-13th-september-2019) [snippet; rules may have changed since] |
| Cap on stalling actions | Tetris: "infinity" let a piece be rotated forever; a later rule caps lock-delay resets, usually at 15 | [Tetris Wiki](https://tetris.fandom.com/wiki/Move_reset) [fan, snippet] |
| Threat moves per move | Bejeweled 3 Butterflies; Twist bombs | [PC World](https://www.pcworld.com/article/499547/bejeweled_3-2.html), [Wikipedia](https://en.wikipedia.org/wiki/Bejeweled_Twist) |
| Time earned by progress | Bejeweled 3 Diamond Mine: clearing dirt adds 30 s | [Wikipedia](https://en.wikipedia.org/wiki/Bejeweled_3) |
| Limited space instead of time | Triple Match 3D slots | [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/the-making-of-match-3d) |
| Deliberately no ending | Bejeweled 3 Zen | [Wikipedia](https://en.wikipedia.org/wiki/Bejeweled_3) |

**Measurements on this project's own game [bot]** — `scripts/balance-bot.ts`, levels 5, 8, 10, 15, 30; 80 games each = 400 per row; super move on. "No timer" = time limit ×20, which no game reached by a wide margin. Run 15 Dec 2026. Source for all rows: the project script (`npm run balance -- --levels=5,8,10,15,30 --runs=80 --pace=… --rise=… --time=20`); the length percentiles came from a temporary copy that printed each game's length.

| Pace, s/move | With countdown (surprises on) | No countdown (surprises on) | No countdown (no surprises) | Level length without countdown, no surprises: median / 90th pct / longest |
|---|---|---|---|---|
| 3.85 | 92.5% | 100% | 99.8% | 53 / 120 / 209 s |
| 4.8 | 70.0% | 98.8% | 97.0% | 87 / 211 / 591 s |
| 6.0 | 34.5% | 86.0% | 80.3% | 157 / 393 / 956 s |

- Same test, no countdown and threat rising 1.3× faster (no surprises): 95.8% / 69.8% / 27.5% at 3.85 / 4.8 / 6.0 s per move; mean length 105 / 172 / 158 s [bot; same script with `--rise=1.3`]
- Figures supplied with the assignment for variant (c) (threat ×0.5, relief ×0.6, time ×1.5), all test levels: 99 / 84 / 53% at the same three paces, levels 1.3–1.5× longer [bot, recorded in the project's CLAUDE.md]

### Inferences
- **The countdown, not the rising threat, is what defeats slow players.** At 6 s/move, removing only the countdown lifts wins from about 35% to 86%. That is a larger gain than variant (c), which keeps a countdown.
- "Push up and down forever" is mostly not what happens at current numbers, because each tile on average gives back more than the threat gains. The random swings eventually hit 0% or 100%. Yet about 1 in 10 games at 6 s/move would last over 6.5 minutes — too long for a casual level, and tiring.
- Without a countdown the game becomes too easy for fast players (about 100%), so the 80% goal needs another source of difficulty. Raising the threat speed is the wrong one: it brings the pace penalty straight back (96% vs 28%). Pace-neutral options are: higher start, weaker tiles, or obstacles.
- Suggested endings for option (a), cheapest first (design ideas, not sourced):
  1. **Ratchet / checkpoints**: at e.g. 50% and 25% the threat "locks" and cannot climb back above the passed mark plus a margin. Progress is never fully lost; also reads well as "half rescued". Weakens danger late in the level.
  2. **Escalation in the player's favour**: after about 90 s each tile lowers the threat a little more, so a long game drifts to a win. Kind to children; may feel undeserved if visible.
  3. **Escalation against the player** (Bejeweled style): after about 120 s the threat speeds up. Ends games reliably but punishes the slowest again.
  4. **Goal counter** beside the meter ("collect 40 blue"): one-way progress, so always finite when combined with a threat.
- For (b): per-move threat makes results independent of pace by construction. The bot's 3.85 s figure, if threat per move is set to 3.85 × current rise, would apply to everyone. But stalemate is still possible in principle, so it needs a move cap or a ratchet too.

### Gaps
- The bot is not a human: it never gets distracted, always finds a move, and has a fixed pace. Real tails may be longer or shorter. Only 5 levels and 80 games each, so treat differences under about 5 points as noise.
- No published data found on session length or abandonment in recovering-meter puzzle games.

## 4. What do accessibility guidelines say about timing?

### Takeaway
No guideline forbids a gameplay timer: core-gameplay time limits are largely exempt. But the game-specific guidance clearly recommends avoiding timing where possible, making it optional, or offering a speed setting.

### Cited Findings
- **WCAG 2.2, SC 2.2.1 Timing Adjustable (Level A)**: for each time limit set by the content the user can turn it off, adjust it (to at least 10× the default) or extend it, *unless* it is a real-time event, longer than 20 hours, or essential ("extending it would invalidate the activity"). The explanatory page does not mention games. It names people with reading, cognitive and learning disabilities, and people with physical disabilities or low vision, as needing more time — [W3C Understanding 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html)
- The same page says any process that happens without user action after a set time counts as a time limit — [W3C](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html). So hiding a countdown does not make it disappear as a limit (inference).
- **Xbox Accessibility Guideline 116**: applies to UI limits, *not* core gameplay ("a countdown timer of three minutes to finish a track" is out of scope). It still praises HyperDot for letting players adjust the level time limit, as good practice under XAG 108 (difficulty options). It lists casual and younger players among those helped by more time — [Microsoft Learn, XAG 116](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/116) (archived copy; live docs moved to docs.xbox.com)
- XAG 116 also covers on-screen text that disappears on its own: players should be able to adjust the duration or dismiss it themselves — [XAG 116](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/116)
- **Game Accessibility Guidelines**: "avoid including requirements for timing if there is a way to avoid them"; "making precise timing optional allows the benefits without the disadvantages". Cites Deadly Scramble's no-timer mode and Final Fantasy XV's wait mode — [GAG: precise timing](https://gameaccessibilityguidelines.com/do-not-make-precise-timing-essential-to-gameplay-offer-alternatives-actions-that-can-be-carried-out-while-paused-or-a-skip-mechanism/)
- **GAG, game speed option**: listed as *Basic* for motor and *Intermediate* for cognitive needs: "Issues with precise timing can be alleviated very effectively with a choice of game speed" — [GAG: game speed](https://gameaccessibilityguidelines.com/include-an-option-to-adjust-the-game-speed/)

### Inferences
- The game would not "fail" a guideline by having a rising threat. A single "calm pace" switch would satisfy the spirit of all three documents cheaply.
- The goal intro that closes itself after 2.6 s is the kind of auto-dismissed text XAG 116 talks about. Waiting for a tap (at least on the first levels) would fit better for children who read slowly.

### Gaps
- No ruling found on whether a match-3 level timer is "essential" under WCAG; it is a judgement call.

## 5. Precedents for a calm/timed choice, adaptive pace and hidden timers

### Takeaway
Letting the player choose is well precedented and repeatedly added on player request. Adaptive pace has one good small study behind it. Hiding a countdown has no supporting evidence found, and the children's test data lean against it.

### Cited Findings
- Bejeweled 3: Classic / Zen / Lightning offered side by side — [Wikipedia](https://en.wikipedia.org/wiki/Bejeweled_3). Blitz was added as a mode inside the existing game so as not to split the audience [snippet] — [Game Developer, 2010](https://gamedeveloper.com/game-platforms/gdc-europe-popcap-s-kapalka-talks-i-bejeweled-blitz-i-origins-calls-social-games-a-bit-evil-)
- Small games adding untimed modes: Sneaky Snacks, a "timeless mode" "due to popular demand" [snippet] — [devlog](https://renegadegames.itch.io/sneaky-snacks-hidden-object-game/devlog/708696/patch-116-released-timeless-mode-released); Aisle Trial, a "No Timer" mode [snippet] — [devlog](https://indoorwolf.itch.io/aisle-trial/devlog/160047/update-49-new-game-mode-and-more); Down the Match, "chill difficulty" where "the timer does not tick down", because "having an actually easy mode is good" — [devlog, about 2025](https://boatsandjoes.itch.io/down-the-match/devlog/933610/new-chill-difficulty-version-19)
- An AARP (older adults) forum post asks for non-timed options, saying the timer and music create anxiety instead of reducing it [fan, snippet] — [AARP community](https://community.aarp.org/general-help-8/please-provide-non-timed-options-on-games-1816)
- Wording matters: Celeste's Assist Mode, which includes game speed, was first called "Cheat Mode"; its designer dropped that as "judgmental", and the marker on save files was later removed too [snippet] — [Vice: Assist Mode](https://www.vice.com/en/article/celeste-difficulty-assist-mode), [Vice: the change](https://www.vice.com/en/article/celeste-assist-mode-change-and-accessibility)
- Adaptive timer: higher immersion, tighter score spread, unnoticed by players — [Denisova & Cairns 2015](https://www-users.york.ac.uk/~pc530/pubs/Denisova_CHIPLAY15.pdf). The same paper warns that players who become aware of adaptation may resent it.

### Inferences — pros, cons and failure modes of each option

| | Pros | Cons | How it fails |
|---|---|---|---|
| **(a) No countdown, threat still rises live** | One clear clock instead of two; danger stays alive and visible in the scene; biggest help to slow players in the bot; closest to Bejeweled's timed mode and Ice Storm | Too easy for fast players at current numbers; still some live pressure; stars currently depend on time left, so they need a new rule | Long tail (6–15 min) for the slowest; feeling of being undone when the threat climbs back |
| **(b) Threat rises per move** | Same difficulty at any pace; child can look away or think; matches the direction King describes; best accessibility | Scene stops being urgent; loses the "live" rescue feeling; animations, leak and bully surprises are timed and need new rules | Becomes an ordinary move-limit match-3; careful players overthink; can feel flat for those who like pressure |
| **(c) Half-speed threat, weaker tiles, longer limit, countdown only at the end** | Small change; softer feel; better wins for slow players (42→53%, 71→84%) | Levels 1.3–1.5× longer; a very slow player still loses about half; fast player 99%, i.e. boredom risk | The countdown appearing at the end is a surprise punishment: "I was winning, why did I lose?" |
| **Calm/normal switch** | Precedented, cheap, respects both groups | Two balances to maintain; many players never open settings | If named "easy" or "for kids" it may feel judgmental; offer it after a loss or two |
| **Adaptive pace** (threat speed follows the player's own move rate) | Directly attacks the pace problem; small-study support | Harder to test; can be exploited by stalling | If noticed, feels rigged or removes the sense of achievement |

- Overall reading of the evidence (judgement, not a sourced fact): **(a) with a guaranteed soft ending** looks like the strongest default, with (b)-style "threat waits while you think" as the calm setting. Set difficulty with pace-neutral values (start level, tile strength, obstacles), not with threat speed.
- A light hybrid worth testing: the threat rises live, but **slows or stops when the player has made no move for several seconds**. It keeps danger moving while protecting the slow thinker. It is close to "wait mode" in spirit; no match-3 precedent was found. Exploit risk: stalling gives nothing if the threat stands still rather than falls.
- If any limit is kept, show it gently the whole time (for example a filling sky or a candle) instead of revealing it only in the last seconds.
- With no countdown, stars could reward the number of moves or the highest threat reached; both are pace-neutral or nearly so.
- The trance worry is better handled between levels: a clear result screen and no automatic start of the next level.

### Gaps
- No data on what share of players actually turn on a calm mode when offered.
- No study found of a timer shown only in the last seconds.
- Real move pace of this game's players is unknown. It is the number that most affects every conclusion here; measure it on phones, ideally with children, before fixing the balance.
