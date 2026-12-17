# Cheap testing with real people: noticeability & understanding of in-game cues (paw super-button size; one-time banners vs glow-only cues)

Method note: web search worked, but direct page fetches were blocked by this session's network (lyssna.com, nngroup.com, posthog.com, media.gdcvault.com failed DNS). Facts below come from search-result extracts of those pages; prices from aggregators are marked as such and conflict. Check vendor pages before paying.

## 1. Services: prices, free tiers, prototype/mobile support, 5-second / first-click / preference tests

### Takeaway
For a solo developer, the free tiers of Lyssna (5-second, first-click and preference tests; about 15 self-recruited responses) and Useberry (10 responses a month), plus Maze's free plan, are enough for static-screenshot tests of "is the paw too big / is the cue noticed". Testing the actual web game by URL on Maze needs a paid plan. PlaytestCloud is the only games-specific panel with kids, but it is quote-only and aimed at studios. UserTesting is enterprise-priced and not worth it here.

### Cited Findings
- **Lyssna (ex-UsabilityHub):** free plan $0, 3 seats, unlimited quick studies, 15 self-recruited responses per study — [Capterra](https://www.capterra.com/p/178766/UsabilityHub/pricing/). A free plan that is permanent, not a trial — [CleverX](https://cleverx.com/blog/lyssna-pricing-plans-explained-2026). An older review lists free-plan limits as "2-min tests/surveys, 15 self-recruited responses, 5 monthly interviews, no CSV export" (may be outdated) — [UXtweak](https://blog.uxtweak.com/lyssna-reviews/). Paid-tier prices conflict: Growth $199/mo per Capterra vs $165/mo per [G2](https://www.g2.com/products/usabilityhub/pricing); UXtweak lists a $75/mo Basic plan billed annually. Five-second and first-click testing are product features — [Lyssna five-second testing](https://www.lyssna.com/features/five-second-testing/), [Lyssna first-click guide](https://lyssna.com/guides/first-click-testing).
- **Maze:** free plan reported as 1 active study, up to 30 responses per study (sources disagree; ToolRadar says there is no permanent free plan). Starter is about $99/month, with a 30-day trial and no card needed — [Capterra](https://www.capterra.com/p/200860/Maze/pricing/), [UXtweak](https://blog.uxtweak.com/maze-pricing/), [CleverX](https://cleverx.com/blog/maze-pricing-plans-explained-2026), [ToolRadar](https://toolradar.com/tools/maze/pricing). Maze can test any public URL, including AI-built HTML prototypes, without a snippet (session recordings). Installing its snippet adds heatmaps and click paths. Device type "Mobile" opens the site at 420 px. **Live website testing requires a paid plan** — [Maze help: live website test](https://help.maze.co/hc/en-us/articles/9768967895059), [Maze help: Claude-built prototype](https://help.maze.co/articles/2944493458-using-claude-to-build-and-host-a-prototype-for-a-website-test), [Maze website testing](https://maze.co/features/live-website-testing/). Maze has five-second test templates — [Maze five-second template](https://maze.co/templates/five-second-test/) — and a mobile app for testers — [Maze blog](https://maze.co/blog/introducing-maze-mobile-app/).
- **Useberry:** free plan with 10 responses/month, 1 seat, 1 project, 3 versions per project, 5 blocks. Imports Figma prototypes. Paid plans are listed at ~€83/mo Growth per ToolRadar, $79 per G2 and $33–39 Basic per SaaSworthy (conflicting) — [Useberry pricing](https://www.useberry.com/pricing/), [G2](https://www.g2.com/products/useberry/pricing).
- **Helio:** no free plan found. The Agency plan is $99/month with unlimited test sends and Figma prototype testing — [Helio pricing](https://helio.zurb.com/pricing/), [helio.app](https://helio.app/?p=66).
- **UserTesting:** no public list price. A Vendr median of ~$39,870/year is reported, and one estimate puts a test at $100–300 — [UXtweak](https://blog.uxtweak.com/usertesting-pricing/), [Vendr](https://www.vendr.com/marketplace/usertesting), [comparetiers](https://comparetiers.com/tools/usertesting).
- **PlaytestCloud (games-specific, mobile, video and think-aloud):** no fixed public prices. It asks buyers to get in touch for single-project/pay-as-you-go quotes and has "special pricing for smaller studios who qualify" — [PlaytestCloud pricing](https://playtestcloud.com/pricing). Its blog describes "Video Tokens" and an Indie Pass subsidy (figures dated) — [PlaytestCloud blog](https://blog.playtestcloud.com/playtestcloud-our-pricing/). Third-party price figures ("from $1085/mo") are unreliable — [G2](https://www.g2.com/products/playtestcloud/pricing). Kids' playtests cover ages 3–15 with verified parental consent; a parent is present during the session — [PlaytestCloud kids](https://playtestcloud.com/playtest-with-kids), [help: kids playtest](https://help.playtestcloud.com/playtest-setup/how-do-i-set-up-a-kids-playtest).
- **Cheap moderated alternative:** Koji lists €29/mo (Insights) and €79/mo (Interviews) — [Koji blog](https://www.koji.so/blog/usertesting-pricing-2026) (vendor's own blog).

### Inferences
- **Question 1 (paw size)** fits a **preference test** (two screenshots: current paw vs smaller paw) plus a **five-second test** ("What was the round gold button for?" / "What would you tap?"). Both can be done free on Lyssna with friends as self-recruited testers.
- **Question 2 (banner vs glow)** depends on the moment in play, so static tests only partly answer it. It is better tested in the live game (moderated sessions, or PostHog A/B — see section 3).
- A free Maze trial could be used to run the real deployed Vercel URL on mobile once. After the trial, URL testing needs a paid plan.

### Gaps
- Official current prices for Lyssna, Maze and Useberry could not be read directly (fetch blocked). The figures above are from aggregators and disagree.
- Not confirmed whether Lyssna's free first-click and five-second tests accept a mobile-sized image well enough (they are image-based, so most likely yes).
- No PlaytestCloud indie price found.

## 2. Game playtesting practice: how many testers, think-aloud, observation

### Takeaway
Run small, repeated rounds. Five comparable testers per round find most obvious problems, but 8–10 is safer, and noticeability/understanding issues show up fastest by *watching* people play one-on-one without hints. Count-based questions (first-click, 5-second) need about 15–30+ responses for a directional answer.

### Cited Findings
- Nielsen: the first ~5 users of one comparable group find ~85% of usability problems. Fix them, then test again in iterative rounds. This only holds for comparable users — [NN/g](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/).
- Faulkner (2003, 60 participants): 5-person groups averaged 85% of problems, but the worst group found only 55%. Groups of 10 averaged 95%. A meta-study suggests 10±2 users for 80% — summarized in [CACM "Sample size in usability studies"](https://cacmb4.acm.org/magazines/2012/4/147354-sample-size-in-usability-studies/fulltext).
- Maze warns that the "5 users" rule applies only to early formative testing of one design. For comparisons it suggests 15–30 for directional answers and 50–100 for high-stakes decisions. First-click tests need at least ~15 participants — [Maze sample size](https://maze.co/guides/participant-recruitment/sample-size/), [Maze blog](https://maze.co:443/blog/user-testing-how-many-users).
- First-click: GitLab's handbook recommends ~30 participants — [GitLab](https://handbook.gitlab.com/handbook/product/ux/ux-research/first-click-testing). Five-second test: 5–10 for qualitative, 30–50 for quantitative — [Lyssna](https://www.lyssna.com/features/five-second-testing/).
- GDC 2026, "Playtesting Process for Ultra Small Teams" (Brian Cronin; Monster Train, mobile Dojo Islands): 90 playtests and 145 hours, all 1:1 over Discord, about an hour each, as a lightweight repeatable process — [GDC schedule](https://schedule.gdconf.com/session/playtesting-process-for-ultra-small-teams/913818), [slides PDF](https://media.gdcvault.com/gdc2026/Slides/Cronin_Brian_PlaytestingProcessForUltraSmallTeams.pdf) (slides not fetched; details from search extract).
- 1-on-1 synchronous playtesting is accessible to small devs — [Game Developer](https://www.gamedeveloper.com/design/how-you-yes-you-can-benefit-from-1-on-1-synchronous-playtesting).
- Think-aloud feels unnatural, so players need reminders — [Cornell CS3152 slides](https://www.cs.cornell.edu/courses/cs3152/2026sp/lectures/lecture24/slides-24.pdf). Valve's classic playtest approach: [Valve GDC 2009](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ValvesApproachToPlaytesting.pdf).
- Celia Hodent (*The Gamer's Brain*): "Signs and Feedback" is one of her 7 usability pillars. Good signs and feedback "can significantly minimise the need for blocks of tutorial text". In Fortnite playtests, players kept working a machine for minutes because there was no feedback that it worked — [Creative Bloq](https://www.creativebloq.com/features/how-neuroscience-and-ux-impacts-video-game-design), [DigiPen](https://news.digipen.edu/industry/dr-celia-hodent-brings-ux-insight-from-fortnite-to-digipen/), [Routledge](https://www.routledge.com/The-Gamers-Brain-How-Neuroscience-and-UX-Can-Impact-Video-Game-Design/Hodent/p/book/9780367638184).
- Tutorial research (Andersen et al., CHI 2012, >45,000 players, 8 tutorial designs, 3 games): tutorial value depends heavily on the game. For games learnable by experimenting, tutorial investment "may not be justified". Context-sensitive help can also frustrate (Office Assistant) — [CHI 2012 paper](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf). Selective attention: salient cues (pips, popups, flashing) capture attention — [Game Developer](https://www.gamedeveloper.com/design/why-do-players-turn-a-blind-eye-tutorial-design-and-selective-attention-). Practitioner sources say users skip dialogs and tours — [Smashing](https://www.smashingmagazine.com/2014/04/rethinking-mobile-tutorials-which-patterns-really-work/), [PC Gamer](https://www.pcgamer.com/how-developers-build-the-tutorials-you-skip). Contextual tips triggered by play are recommended — [Roblox docs](https://create.roblox.com/docs/production/game-design/onboarding-techniques).

### Inferences
- Concrete plan with friends: 5–8 people per round, one at a time, on their own phone, with no explanation ("play as you would at home"). Observe and note: did they notice the charged paw on their own? How many seconds until the first tap? Did they understand the colour-pick step? Did they read or skip the banner? Ask questions only after the level ("What was the gold paw for?").
- Banner question, in the spirit of CHI 2012 and Hodent: a match-3 is learnable by experimenting, so glow plus a short one-time tip may be enough. This is testable: half the friends get the build without banners (see the A/B in section 3) and you compare whether they understood.
- Friends are a biased sample (polite, motivated, and know the developer). Behaviour (what they did) is more trustworthy than opinions ("nice", "fine").

### Gaps
- Found no sourced research on friends-and-family bias in playtesting.
- Could not read Cronin's slides (fetch blocked) for per-round tester counts.
- Found no published Riot or King UX write-ups with numbers on this specific question.

## 3. Using existing PostHog analytics: A/B tests and cue metrics

### Takeaway
PostHog Experiments are included in the free feature-flags allowance (first 1M flag requests/month free, no seat fees), so the game can A/B test "big vs small paw" or "banners on vs off" at no cost. With only friends, though, the numbers will be too small for statistical significance (PostHog requires ≥50 exposures per variant). Use the events as descriptive measurements alongside observation.

### Cited Findings
- Experiments are billed as Feature Flag requests. The first 1,000,000 requests a month are free and there are no per-seat fees. The free tier keeps data for 1 year — [PostHog experiments pricing](https://posthog.com/experiments/pricing), [PostHog pricing](https://posthog.com/pricing), [feature flag pricing](https://posthog.com/feature-flags/pricing).
- The Bayesian engine needs at least 50 exposures per variant (and ≥5 conversions per variant for funnels), or analysis halts. The setup flow has a running-time calculator for minimum sample and duration — [PostHog Bayesian](https://posthog.com/docs/experiments/statistics-bayesian), [best practices](https://posthog.com/docs/experiments/best-practices.md). A frequentist option exists too — [archive](https://archive.posthog.com/experiments).
- In JS, `posthog.getFeatureFlag('key')` returns the variant and automatically logs exposure — [PostHog start here](https://posthog.com/docs/experiments/start-here). Unverified rule of thumb from a docs mirror: 1,000+ users per variant for 5–10% lifts — [Mintlify mirror](https://www.mintlify.com/PostHog/posthog/products/experiments).

### Inferences
- The game's PostHog loads lazily after 3 s and only on the deployed site (CLAUDE.md). A flag read must wait for loading and fall back to a default variant. The variant must also stay fixed per player (PostHog does this per distinct_id).
- Candidate metrics, added as new events or fields (project rule: new event goes in `Analytics.ts`, counters in `runUsage.ts`): seconds from "paw fully charged" to the first tap; % of levels where a charged paw was never used; % of cancelled colour-pick modes; helper bonus appeared vs collected (already counted); seconds from a bonus appearing to its collection; whether the player tapped the banner away within <1 s (a sign of skipping without reading).
- With ~10–30 friends, treat results as descriptive ("7 of 10 used the paw within 10 s"). Run a proper experiment only after a wider release brings in hundreds of players.
- Children: the game's analytics uses a random ID and no personal data. If it becomes a kids' category app, Apple rules may apply (already an open question in CLAUDE.md).

### Gaps
- Could not read the PostHog docs directly to confirm current free-tier specifics for Experiments in the EU region (assumed the same).

## 4. Testing with children: methods, consent, ethics

### Takeaway
With kids, watch rather than ask. Get the parent's consent and the child's own agreement, keep the parent nearby, keep sessions short, and let the child stop at any time. Don't rely on think-aloud under ~12 or on questionnaires (kids answer only what is asked and try to please). For friends' kids at home this is easy and costs nothing: a parent holds the phone or sits beside them, and you take notes, without recording the face.

### Cited Findings
- NN/g's child research covers ages 3–12 (teens separately). For ages 6–8, paired testing with a friend is more effective. Give pre-readers instructions out loud. Ages 7–12 are usually comfortable with a parent nearby — [NN/g usability testing minors](https://www.nngroup.com/articles/usability-testing-minors/), [NN/g research minors consent](https://www.nngroup.com/articles/research-minors-consent/).
- Minors cannot legally give informed consent alone. Small toys and stickers work as incentives for young kids — [NN/g consent](https://www.nngroup.com/articles/research-minors-consent/).
- At minimum, a parent or guardian signs informed consent and the child gives their own assent — [Bentley UX Center](https://www.bentley.edu/centers/user-experience-center/usabilitytestingwithminors).
- Age bands (Hanna, Risden & Alexander 1997, Microsoft): preschool 2–5, elementary 6–10, middle school 11–14. A secondary review says "children under 12 years of age are not able to think aloud" (secondary citation). Children answer only the questions asked. Observation shows engagement and frustration signs. Children older than 14 behave like adults in tests — [Take Care, arXiv](https://arxiv.org/pdf/1212.0647), [UCLan paper](https://clok.uclan.ac.uk/id/eprint/14915/1/Practical%20and%20Ethical%20Concerns%20in%20Usability%20Testing%20with%20Children.doc). The Hanna guidelines are considered dated and lab-centric — [Lehnert thesis](https://orbilu.uni.lu/bitstream/10993/60824/1/Final%20Thesis%20UL_Lehnert%20%201.pdf).
- PlaytestCloud's model: a parent-managed account, verified parental consent (PRIVO, COPPA Safe Harbor), the parent present during the session, and only age, gender, games played, gameplay and audio shared with developers — [PRIVO case study](https://privo.com/playtestcloud-case-study), [PlaytestCloud blog: children](https://start.playtestcloud.com/blog/playtesting-with-children).

### Inferences
- Simple home protocol for friends' kids (5–10 years):
  1. Ask the parent first and explain what you'll watch.
  2. Ask the child "do you want to try a game?". Any "no" or loss of interest ends it.
  3. 10–15 minutes; the parent sits next to them.
  4. Don't help or point (if the child asks, answer "what do you think?"), and note where they look and tap.
  5. Ask at most one or two simple questions afterwards ("what did the gold paw do?"). Smiley-face scales work for some kids, but treat answers as "wanting to please".
  6. Thank them with a sticker, not money.
  7. Store no names or video of faces. If recording, film only the screen, with the parent's OK.
- For 6–8-year-olds, try pairs (two friends on one phone): they talk to each other naturally, which replaces think-aloud.
- Signs to note: whether they spot the charged paw unprompted, try tapping it, understand the colour pick, and read or tap away the banner (pre-readers cannot read it at all, which argues for visual-only cues for young kids).

### Gaps
- Found no specific GDPR/UK Children's Code guidance for informal friends-and-family testing (no data leaving the room). It is most likely not formal research, but not verified.
- Could not fetch NN/g pages to confirm exact wording (search extracts only).
