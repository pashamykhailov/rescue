# Child-safe design: easy stopping, no compulsive play, regulator guidance (as of 15 December 2026)

Support tags used throughout:
- **[LAW]** binding and in force
- **[PROPOSAL]** draft law, NOT in force
- **[GUIDELINE]** official guidance, store policy, age-rating rule or technical standard
- **[STUDY]** empirical research (limits noted)
- **[EXPERT]** professional body, UNICEF toolkit, developer practice
- **[INFERENCE]** our own reasoning, no direct source

This is design guidance, not legal advice.

## Practical summary: what to avoid, what to include

### Takeaway
The best-supported low-cost approach is: make every level end a real, neutral stopping point, never start the next level automatically, lose nothing by leaving, never punish absence, and keep sensory intensity low and adjustable. Surprise tiles are acceptable without payment if they stay inside a level, are not used as a reason to keep playing, and are announced clearly.

### Cited Findings

**AVOID**

| # | Feature | Why | Support |
|---|---|---|---|
| A1 | Auto-starting the next level, or a countdown to it | Auto-play after planned content lengthened viewing and cut children's autonomy; regulators list it as an engagement-prolonging feature | [STUDY] [Coco's Videos, CHI 2018](https://faculty.washington.edu/alexisr/CocosVideos.pdf); [GUIDELINE] [ICO Children's Code, std 5](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/) |
| A2 | Login streaks, daily rewards, "come back tomorrow" | PEGI 7 minimum if rewarding, PEGI 12 if absence is punished; banned for minors' games in the EU KIDS Act draft | [GUIDELINE] [Reed Smith on PEGI](https://www.reedsmith.com/articles/pegi-launches-interactive-risk-categories-overhauls-age-ratings-for-loot-boxes-in-game-spending-and-communication-features/); [PROPOSAL] [COM(2026) 681, Art. 9(2)(d) + 15](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=COM%3A2026%3A681%3AFIN) |
| A3 | Hero who pleads, cries or blames the child for leaving ("Don't go!") | "Parasocial pressure", found in 24.8% of young children's apps for prolonging play | [STUDY] [Radesky 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/) |
| A4 | Hidden or confusing exit; big glowing "Next", tiny "Menu" | "Navigation constraints" (45.9% of apps) and "lures" at decision points (45.1%) | [STUDY] [Radesky 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/); [GUIDELINE] ICO says to present continue options "neutrally" ([ICO std 5](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/)) |
| A5 | "So close! Only 2 tiles left!" after a loss | Near-misses in Candy Crush raised the urge to continue versus ordinary losses (adults, marginal p = .05) | [STUDY, weak] [Larche 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5445157/) |
| A6 | Push notifications to return | Named in EU guidelines and both EU drafts | [GUIDELINE] [C/2025/5519](https://eur-lex.europa.eu/eli/C/2025/5519/oj); [PROPOSAL] [DFA Art. 17](https://commission.europa.eu/document/download/0575d59f-554f-4a9e-b54b-e6b717175809_en?filename=Proposal+for+a+Digital+Fairness+Act.pdf) |
| A7 | Limited-time events, artificial scarcity, expiring rewards | "Signals of scarcity or urgency" are named in EU guidelines | [GUIDELINE] [C/2025/5519](https://eur-lex.europa.eu/eli/C/2025/5519/oj) |
| A8 | Sound, light or vibration that pulls the child back when they want to stop | Explicit UNICEF "Don't" | [EXPERT] [RITEC card deck](https://www.unicef.org/childrightsandbusiness/media/1146/file) |
| A9 | Teasing the next reward at the exit moment | UNICEF: "Don't use anticipation excessively to get players to continue playing when they want to take a break or stop" | [EXPERT] [RITEC card deck](https://www.unicef.org/childrightsandbusiness/media/1146/file) |
| A10 | Hard lock-outs or forced breaks as the main tool | Lock-out did not cut viewing time; adult players call mandatory breaks disempowering | [STUDY] [Coco's Videos](https://faculty.washington.edu/alexisr/CocosVideos.pdf), [Alexandrovsky 2024](https://arxiv.org/pdf/2406.00189) |
| A11 | Paid random items, now or later | PEGI 16 by default; odds disclosure required by Apple | [GUIDELINE] [Reed Smith](https://www.reedsmith.com/articles/pegi-launches-interactive-risk-categories-overhauls-age-ratings-for-loot-boxes-in-game-spending-and-communication-features/), [Apple 3.1.1](https://developer.apple.com/app-store/review/guidelines/) |

**INCLUDE** (cost estimates are [INFERENCE] for this codebase)

| # | Feature | Support | Cost |
|---|---|---|---|
| I1 | Pause at any time, plus auto-pause in the background (already present) | [GUIDELINE] [ICO std 5](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/) | done |
| I2 | Progress saved after every level; leaving costs nothing. Optionally also resume a paused level | [GUIDELINE] ICO suggests "mid-level pause and save features" for all ages ([ICO std 13](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/13-nudge-techniques/)); [STUDY] save points are central to a good exit ([Alexandrovsky](https://arxiv.org/pdf/2406.00189)) | low; mid-level save is medium |
| I3 | Chapter end (every 5 levels) as a real finale: "Chapter complete, the bear is resting", with equal "Enough for today" and "Continue" buttons | [STUDY] natural stopping points ease transitions ([UW 2016](https://www.washington.edu/news/2016/05/05/two-minute-warnings-make-kids-screen-time-tantrums-worse/)); the exact screen is [INFERENCE] | low |
| I4 | Equal-weight "Map / Finish" and "Next" buttons on the result screen | [GUIDELINE] "neutrally" (ICO std 5) | very low |
| I5 | A warm goodbye from the bear, no guilt ("Good rescuing! See you!") | [INFERENCE], mirror of A3 and of the Coco character that announced the planned next activity | very low |
| I6 | Break hint BETWEEN levels only, calm, after about 20-30 min; never mid-level | [GUIDELINE] "nudge towards ... taking breaks" (ICO std 13); effectiveness in games for children unproven; the 20-30 min figure is [INFERENCE] | low |
| I7 | Child or parent picks the session size up front ("3 levels today"), the game then finishes there | [STUDY, indirect] players value planning their exit ([Alexandrovsky](https://arxiv.org/pdf/2406.00189)); self-set playlists in [Coco's Videos](https://faculty.washington.edu/alexisr/CocosVideos.pdf) | low-medium |
| I8 | Calm mode: no timer or much softer threat, fewer effects | [EXPERT] RITEC "be in control of the tempo of the game" ([deck](https://www.unicef.org/childrightsandbusiness/media/1146/file)); [GUIDELINE] adjustable game speed ([GAG](https://gameaccessibilityguidelines.com/full-list/)) | medium |
| I9 | Effects switch, separate sound/music/vibration switches, max 3 flashes per second (already present) | [GUIDELINE] [WCAG 2.3.1](https://www.w3.org/WAI/WCAG21/Understanding/three-flashes.html), [GAG](https://gameaccessibilityguidelines.com/full-list/) | done |
| I10 | Gentle failure: retry without penalty, optional "skip / come back later" after several losses | [EXPERT] RITEC retry card ([deck](https://www.unicef.org/childrightsandbusiness/media/1146/file)) | low |

### Inferences
- Top five by value for effort: I4 (neutral buttons), I3 (chapter finale), I5 (kind goodbye), A5 check on loss texts, I8 (calm mode). [INFERENCE]
- The project's own "На волоске!" (close call) string should appear only on narrow WINS. The near-miss evidence concerns losses, so never attach a "so close!" line to the "Не успели…" screen. [INFERENCE]
- A3 needs care here: the bear in danger on the loss screen is the game's theme. It is fine as slapstick that resolves ("he's all right"), but risky if it implies the child abandoned him. Showing him safe shortly after a loss makes leaving easier. [INFERENCE]
- Endless levels are not "infinite scroll" in the regulators' sense because each needs a deliberate tap, but without a chapter finale there is no closure. [INFERENCE]
- The "next chapters ahead" label on the map is mild; do not add countdowns or teaser popups to it. [INFERENCE]

### Gaps
- No source tests a match-3 game with children on these exact changes. The ranking is judgement.

## What do regulators and official bodies say?

### Takeaway
Very little binding law today targets a free, ad-free, account-free game from a solo developer. But the direction is unmistakable: two EU drafts from autumn 2026 (KIDS Act, Digital Fairness Act) target auto-continue, return pressure and undermining the decision to stop, and neither exempts micro businesses. The current game design already mostly complies.

### Cited Findings

**Status table**

| Instrument | Status on 15 Dec 2026 | Relevance |
|---|---|---|
| UK Children's Code (ICO) | In force as a statutory code; applies to processing of children's personal data | Indirect without accounts or analytics |
| UK DUAA 2025, s.81 | [LAW] in force since 5 Feb 2026 | Children's "higher protection matters", data protection only |
| EU DSA Art. 28 + guidelines | [LAW] + non-binding [GUIDELINE], final 14 Jul 2025 | Online platforms; micro/small exempt from Art. 28(1) |
| EU KIDS Act, COM(2026) 681 | [PROPOSAL] 17 Sep 2026 | Expressly covers video games |
| EU Digital Fairness Act, COM(2026) 1100 | [PROPOSAL] 11 Nov 2026 | Addictive design, loot boxes |
| PEGI interactive risk criteria | [GUIDELINE] applies to submissions since June 2026 | Only if rated by PEGI |
| Google Families / Apple Kids | Store policy, in force | Only when publishing in stores |

**UK**
- [GUIDELINE] ICO standard 5 names "reward loops, continuous scrolling, notifications and auto-play features" and tells services to avoid using personal data in a way that incentivises children to stay engaged, to "present options to continue playing or otherwise engaging with your service neutrally", and to "introduce mechanisms such as pause buttons which allow children to take a break at any time" — [ICO standard 5](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/)
- [GUIDELINE] ICO standard 13 (nudge techniques) itself is about nudging children to give unnecessary data or weaken privacy. It positively suggests nudging toward breaks and "mid-level pause and save features", from ages 0-5 up to 16-17 — [ICO standard 13](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/13-nudge-techniques/)
- [LAW] Section 81 of the Data (Use and Access) Act 2025 (children's higher protection matters) has been in force since 5 February 2026 — [legislation.gov.uk](https://www.legislation.gov.uk/ukpga/2025/18/section/81)
- The ICO announced a review of 10 popular mobile games in December 2025, covering default privacy, geolocation and targeted ads — [ICO](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/12/children-s-online-privacy-in-mobile-games-under-spotlight). Its August 2026 update reports good practice and areas to improve; impact findings are due in winter 2026/27 — [ICO update](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/children-s-code-strategy-progress-update-august-2026/)
- The UK government response of July 2026 targets social media, plus stranger contact and livestreaming in games for under-16s; first regulations are to be laid by the end of 2026. No rule on single-player game design was found in it — [GOV.UK](https://www.gov.uk/government/consultations/growing-up-in-the-online-world-a-national-consultation/outcome/growing-up-in-the-online-world-government-response-july-2026)

**EU, in force**
- [GUIDELINE] DSA minors guidelines (OJ C/2025/5519, 10 Oct 2025): minors should not be exposed to persuasive features aimed mainly at engagement, including infinite scroll, video autoplay, notifications timed to regain attention, scarcity or urgency signals, and virtual rewards for repeated actions on the platform. They also ask for child-friendly time-management tools (our paraphrase from the Spanish official text) — [EUR-Lex](https://eur-lex.europa.eu/eli/C/2025/5519/oj), [Spanish text used](https://www.boe.es/doue/2025/5519/Z00001-00038.pdf)
- The Commission describes the guidelines as the reference for judging Art. 28(1) compliance; following them is voluntary — [Commission](https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors)
- Art. 28(1) does not apply to micro and small enterprises unless designated as very large platforms — [guidelines, para 8](https://www.boe.es/doue/2025/5519/Z00001-00038.pdf)

**EU, proposals only**
- [PROPOSAL] KIDS Act, 17 Sep 2026. Art. 15(1)(a) requires providers of online games not to encourage compulsive or excessive use by minors, applying Art. 9(2)(b) ("undermining the minor's decision to discontinue use") and 9(2)(d) ("incentivising engagement at regular times or with greater frequency, including through penalties or loss of benefits") — [COM(2026) 681](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=COM%3A2026%3A681%3AFIN)
- The autoplay rule (9(2)(a)) and the mandatory time limits and interruptions apply to social and video platforms, NOT to games — same text
- Scope is broad: recital 12 covers games on computer, mobile or console, locally or remotely run, "irrespective of whether the service is provided free of charge". Small and micro enterprises are not exempted — same text; confirmed by [CMS](https://cms.law/en/deu/legal-updates/the-eu-kids-act-new-rules-for-children-s-use-of-social-media-gaming-and-ai-services)
- As drafted, Art. 15(1)(d) would let under-13s play only through guardian tools. This is the costliest item for a solo developer if it passes — same text
- It would apply 6 months after entry into force (some articles differ). Parliament and Council still have to agree it, and CMS expects the text to change — [CMS](https://cms.law/en/deu/legal-updates/the-eu-kids-act-new-rules-for-children-s-use-of-social-media-gaming-and-ai-services)
- [PROPOSAL] Digital Fairness Act, 11 Nov 2026. Art. 17 would make traders let consumers switch off: auto-play without "effective and regular interruption moments", notifications unrelated to the user's activity, incentives to engage at regular times (including penalties), and simulated interpersonal prompts to continue. For practices concerning minors, traders covered by the KIDS Act follow that act instead — [COM(2026) 1100](https://commission.europa.eu/document/download/0575d59f-554f-4a9e-b54b-e6b717175809_en?filename=Proposal+for+a+Digital+Fairness+Act.pdf)
- DFA Art. 15 would ban variable reward systems for minors, and recital 64 ties this to those "acquired in full or in part through payment transactions" or paid-for virtual currency. Size of trader affects penalties, not duties (recital 88). It would apply 12 months after entry into force — same text

**PEGI**
- [GUIDELINE] Announced 12 March 2026; applies to games submitted from June 2026. Daily quests and login streaks: minimum PEGI 7. Punishing non-return (lost content or progress): minimum PEGI 12. Paid random items: PEGI 16 by default — [Reed Smith](https://www.reedsmith.com/articles/pegi-launches-interactive-risk-categories-overhauls-age-ratings-for-loot-boxes-in-game-spending-and-communication-features/)
- Time- or quantity-limited purchase offers: PEGI 12. Paid random items can reach PEGI 18 — [Lewis Silkin](https://www.lewissilkin.com/insights/2026/03/18/pegi-announces-major-update-to-age-rating-criteria-what-games-businesses-need-to-102mn9y)

**Stores**
- [GUIDELINE] Google Play Families: child-accessible content must be appropriate, target audience must be declared, and ads to children need certified SDKs. The page text we read has no rule on addictive design — [Google](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)
- [GUIDELINE] Apple 1.3: Kids Category apps must not include external links, purchases "or other distractions to kids" unless behind a parental gate, and should not include third-party analytics or ads. Apple 2.3.8: apps outside the category may not imply in their name, icon, screenshots or description that children are the main audience — [Apple](https://developer.apple.com/app-store/review/guidelines/)

**UNICEF, AAP, WHO**
- [EXPERT] UNICEF/LEGO RITEC deck: emotional well-being is enabled when children can "Turn a game off and have a break when the need arises (without losing progress or achievements, like streaks)", "Find off-ramps when negative emotions arise" and "Be in control of the tempo of the game" — [RITEC card deck](https://www.unicef.org/childrightsandbusiness/media/1146/file)
- The RITEC framework was developed with 787 children, mainly aged 8-12, in 18 countries; it is not a checklist — [UNICEF toolbox](https://www.unicef.org/childrightsandbusiness/workstreams/responsible-technology/online-gaming/ritec-design-toolbox)
- [EXPERT] AAP's 2026 policy "Digital Ecosystems, Children, and Adolescents" (online 20 January, February issue) says engagement features such as autoplay, endless scroll and behavioural reinforcers may prolong use and undermine child agency — [Contemporary Pediatrics](https://www.contemporarypediatrics.com/view/aap-calls-for-system-level-changes-to-improve-children-s-digital-media-environments). Its release suggests designs that nudge users to disengage — [AAP](https://www.aap.org/en/news-room/news-releases/aap/2026/american-academy-of-pediatrics-calls-for-creating-a-child-friendly-digital-world/)
- WHO's gaming disorder is defined by impaired control, priority over other activities and continuing despite harm, normally evident for at least 12 months; it affects "only a small proportion" of players — [WHO](https://www.who.int/standards/classifications/frequently-asked-questions/gaming-disorder). This is a clinical definition, not design advice.

### Inferences
- With no accounts, analytics or backend, data-protection duties are probably minimal today. Keeping it so is the cheapest compliance strategy. Hosting logs (Vercel) may still process IP addresses. [INFERENCE, not legal advice]
- A single-player game with no user content is probably not an "online platform" under the DSA, so the minors guidelines are best treated as good-practice reading. [INFERENCE]
- If the KIDS Act passes as drafted, the game would already meet the addictive-design part provided it never adds streaks or exit pressure. The guardian-tools rule is the thing to watch in 2027. Whether a free hobby web game counts as an "information society service" (normally provided for remuneration) is unclear. [INFERENCE]

### Gaps
- The official PEGI criteria page was not retrieved; PEGI facts come from two law firms. Neither says explicitly that free random items are outside the "paid random items" category, though the wording ("prior to the purchase") implies it.
- The full AAP policy text was not read; only summaries and the press release.
- WHO's under-5 screen-time guidance and any 2026 WHO digital guidance were not verified.
- The effective date of the current Apple and Google texts was not shown on the pages read.

## What evidence exists for stopping points, no autoplay, reminders, limits and time displays?

### Takeaway
Best evidence: stopping at a natural end and not auto-continuing. Weak or negative evidence: bare time warnings from a parent, hard lock-outs and blanket legal limits. Most child evidence is on video and preschoolers, so transfer to a match-3 game is inference.

### Cited Findings

**Helps**
- [STUDY] Diary study with children aged 1-5 (27 families interviewed, 28 others kept two-week diaries): transitions were easier with routines, at natural stopping points in the content or game, or when the technology itself made continuing impossible — [University of Washington](https://www.washington.edu/news/2016/05/05/two-minute-warnings-make-kids-screen-time-tantrums-worse/)
- Only 22% of endings drew a negative reaction; 59% were neutral and 19% positive. Just 11% of endings came at a natural stopping point in the technology — same source
- [STUDY] Three-week home experiment, 24 preschoolers: auto-playing extra content after the chosen playlist significantly extended viewing versus the neutral version (p = .047), reduced autonomous transitions and increased parental intervention — [Coco's Videos](https://faculty.washington.edu/alexisr/CocosVideos.pdf)
- In that study a character announced the end and the child's own pre-chosen next activity ("Now it's time to read"). Children answered it 40% of the time without auto-play and 16% with it. Some parents praised the built-in end warnings — same source
- [STUDY] Interviews (n = 16) and survey (n = 111) with players: good exits come with satisfaction, closure and agency. Respondents "almost unanimously valued save points as essential". Lack of save points made one player feel "pressured by the game"; another described being sucked in "for one more round" — [Alexandrovsky et al. 2024](https://arxiv.org/pdf/2406.00189)

**Does not help, or is doubtful**
- [STUDY] Parents' two-minute warnings were linked to MORE upset: "every way we sliced it, the two-minute warning made it worse". The data are observational — [University of Washington](https://www.washington.edu/news/2016/05/05/two-minute-warnings-make-kids-screen-time-tantrums-worse/)
- [STUDY] The lock-out version did not reduce viewing time or parental intervention. The authors conclude that not undermining the user's intention helps more than rigid controls; 35% of parents found it too restrictive — [Coco's Videos](https://faculty.washington.edu/alexisr/CocosVideos.pdf)
- [STUDY] China's playtime restrictions: no credible evidence of reduced heavy gaming in about 7 billion hours of data — [Nature Human Behaviour 2023](https://www.nature.com/articles/s41562-023-01669-8.pdf). A separate working paper reports 56 fewer minutes of daily internet use among minors, so the picture is contested — [Wang](https://lerner.udel.edu/wp-content/uploads/JMP_Wang.pdf)
- [STUDY, adult gamblers] In an online casino, an enhanced pop-up roughly doubled session endings versus a simple one, but fewer than 2% stopped because of it — [PMC9981500](https://pmc.ncbi.nlm.nih.gov/articles/PMC9981500/)
- [STUDY, adult gamblers] A meta-analysis found pop-ups reminding people of a limit they had set improve adherence to it — [PMC7868407](https://pmc.ncbi.nlm.nih.gov/articles/PMC7868407/)
- A student thesis experiment found a game shutdown shortened sessions while "fatigue" (weakened mechanics) did not — [UCT thesis](https://pubs.cs.uct.ac.za/id/eprint/1248/1/Thesis.pdf) (low weight; read only as a search summary)

### Inferences
- The pattern suggests "help me finish what I chose" beats "I am stopping you". So: choose a session size at the start, then finish with a scene. [INFERENCE]
- 60-120 s levels are a strength: an end is never far away. The weak link is the result screen, where the next tap is decided. [INFERENCE]
- A break message should be tied to a finished chapter, phrased as an accomplishment, and have a true "finish" action, not just "OK". Expect a small effect. [INFERENCE]
- Show time played as plain information for parents (settings screen) rather than as a warning to the child. [INFERENCE]

### Gaps
- No controlled study was found of break reminders, session limits or time-played displays in video games for children. Do not claim that they "reduce play".
- No evidence for an optimal interval (20, 30 or 45 minutes).

## Which mechanics are linked to compulsive play, and how do free bonus tiles compare to loot boxes?

### Takeaway
Return pressure and paid randomness have the clearest regulatory consequences; direct causal evidence in children is thin for almost every mechanic. Free in-level surprises lack the payment element that defines loot boxes in the DFA draft and PEGI, but share unpredictability, so keep them as play rather than as a reward for continuing.

### Cited Findings
- **Prolonging tricks are common:** [STUDY] of 133 apps used by 160 children aged 3-5, 64.7% had at least one gameplay-prolonging manipulative feature: navigation constraints 45.9%, lures 45.1%, parasocial pressure 24.8%, time pressure 17.3%. Exploratory convenience sample — [Radesky 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/)
- The "time pressure" category there means fabricated urgency such as countdown clocks or "limited time" messages — same source
- **Daily rewards and streaks:** [STUDY] interviews and scales: engagement rewards were associated with negative experiences when players missed out, and some played only to collect them — [Daily Quests or Daily Pests?](https://dl.acm.org/doi/pdf/10.1145/3549489) (read as a search summary)
- **Near misses:** [STUDY] 57 Candy Crush players aged 18-24: near-miss losses (3 or fewer moves short) were more frustrating and raised the urge to continue more than full losses (p = .05). The urge did not differ significantly between wins and near-misses (p = .27) — [Larche 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5445157/)
- **Loss framing:** penalties for absence are the dividing line in PEGI (7 to 12) and are named in both EU drafts — [Reed Smith](https://www.reedsmith.com/articles/pegi-launches-interactive-risk-categories-overhauls-age-ratings-for-loot-boxes-in-game-spending-and-communication-features/), [KIDS Act draft](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=COM%3A2026%3A681%3AFIN)
- **Paid randomness:** [STUDY] longitudinal work links loot box spending to later gambling; direct-purchase spending did not predict it once loot boxes were controlled for, pointing to randomness plus payment — [British Columbia study](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12044733/)
- The DFA draft defines the concern as random rewards that cause "unwanted spending" and "share the speculative features of gambling" — [COM(2026) 1100, recital 63](https://commission.europa.eu/document/download/0575d59f-554f-4a9e-b54b-e6b717175809_en?filename=Proposal+for+a+Digital+Fairness+Act.pdf)
- **Surprise can be good:** [EXPERT] RITEC supports uncertainty that creates emotion, creativity and competence, warns against overusing it until the player is confused about goals, and advises signalling ahead when rewards can be expected — [RITEC card deck](https://www.unicef.org/childrightsandbusiness/media/1146/file)

**Comparison of the planned surprise tiles with loot boxes** (last column [INFERENCE])

| Trait | Loot box | Planned surprise tiles |
|---|---|---|
| Payment | Yes | None |
| Wait / opening ritual | Yes, main event | Appears during normal play |
| Carries over between sessions | Collection, rarity | Effect ends with the level |
| Requires extra play to get | Often | No |
| Unpredictable timing | Yes | Yes |

### Inferences
- Rules that keep surprise tiles safe [INFERENCE]:
  1. Effect stays inside the level; no rarity tiers, no collection that needs repeat play.
  2. Roughly steady, guaranteed frequency in every level (the current plan of 8-14 s, then 18-28 s, fits), never "maybe next level".
  3. Never vary the odds by loss streak, session length or time away. The existing decision not to tune luck is right.
  4. No teaser about surprises on the result or exit screen.
  5. Pranks must be mild and clearly explained. A prank that plainly causes a loss near the end could feel like an unfair near-miss. Consider no new pranks in the last 10-15 s.
  6. Simple icon and short first-time explanation, so the goal stays clear.
- The level timer is a genuine game rule rather than fabricated urgency, but it is still pressure. Offer calm mode for children who dislike it. [INFERENCE]
- Stars (1-3) for time left can push replays for perfection. Show them as a bonus, never as "you lost stars". [INFERENCE]

### Gaps
- No study was found that isolates free, in-game random drops and compulsive play in children. "Harmless" is therefore a reasoned judgement, not a proven fact.
- No verified causal study of streaks and gaming disorder in children.

## What is known about sensory intensity and children, including ADHD and sensory sensitivity?

### Takeaway
There is firm safety guidance on flashes and good expert guidance on letting children lower intensity. Evidence that game flashes, shake or speed specifically cause overuse or harm in children with ADHD was not found, so present reductions as comfort, not treatment.

### Cited Findings
- [GUIDELINE] WCAG 2.3.1 (Level A): no more than three flashes per second unless below the size and brightness thresholds — [W3C](https://www.w3.org/WAI/WCAG21/Understanding/three-flashes.html)
- [GUIDELINE] WCAG 2.3.3 (Level AAA): non-essential motion triggered by interaction should be possible to disable — [W3C](https://w3.org/WAI/WCAG21/Understanding/animation-from-interactions)
- [EXPERT] People aged 7-19 are especially susceptible to visually induced seizures (Epilepsy Foundation task force, 2005) — [Game Developer](https://gamedeveloper.com/game-platforms/u-s-epilepsy-foundation-warns-on-games). Playing for long without breaks is listed as a risk factor — [Epilepsy Society](https://epilepsysociety.org.uk/sites/default/files/2025-04/PhotosensitiveepilepsyApril2025.pdf) (both read as search summaries)
- [GUIDELINE] Xbox guideline 118 recommends lowering flash frequency, contrast and size, and treats flashing areas of roughly 20% of the screen or more as a concern — [Microsoft](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118)
- [EXPERT] UNICEF RITEC: "Don't overwhelm players with visual, auditory or haptic output, especially in combination of multiple sensory modalities"; give children control over sounds and consider adjustable intensity of sound and haptics — [RITEC card deck](https://www.unicef.org/childrightsandbusiness/media/1146/file)
- [GUIDELINE] Game Accessibility Guidelines: avoid flicker and repetitive patterns; option to hide background movement; separate volume or mute for effects and music; haptics toggle; adjustable game speed; avoid sudden unexpected events — [GAG full list](https://gameaccessibilityguidelines.com/full-list/)
- [STUDY] ADHD is consistently associated with gaming disorder, mostly inattention; three longitudinal studies point to ADHD as a risk factor rather than a result — [Dullur 2021](https://www.sciencedirect.com/science/article/abs/pii/S0022395620311341). A 2023 meta-analysis found small-to-large associations — [ScienceDirect](https://www.sciencedirect.com/science/article/pii/S0272735823001010)
- [STUDY] In 82 children with neurodevelopmental concerns, 70% of caregivers reported concern about sensory reactions — [J. Autism Dev. Disorders, 2022](https://link.springer.com/article/10.1007/s10803-022-05747-0) (abstract; not about games)
- [STUDY] Nine minutes of a fast-paced cartoon immediately lowered 4-year-olds' executive function scores — [UVA / EurekAlert](https://www.eurekalert.org/news-releases/674899). A 2024 review calls such effects temporary and the wider evidence mixed — [BMC Psychology](https://www.biomedcentral.com/articles/10.1186/s40359-024-01738-1). This is television, not games.

### Inferences
- The existing "Тряска и вспышки" switch, sound, music and vibration toggles and 3-per-second cap already cover the core guidance. [INFERENCE]
- Cheap additions [INFERENCE]: turn effects down automatically when the device has `prefers-reduced-motion` on; fade music and brightness slightly on the result screen; avoid firing flash, shake, sound and vibration all at maximum for routine matches; keep the panic state (over 60%) from adding continuous pulsing and alarm sounds together.
- One "calm mode" toggle (no timer or halved threat, no shake or flash, softer music) is simpler for a child or parent than many sliders. [INFERENCE]

### Gaps
- No study was found that tests shake, flash, pace or sound in casual games with ADHD or sensory-sensitive children. Do not market the game as "ADHD-friendly" on this basis.

## Which calm or child-friendly games are good examples, and what do they do?

### Takeaway
Good examples share one of two approaches: open play with nothing to lose by leaving (Toca Boca, Sago Mini, Alto's Zen Mode), or a finite, satisfying whole (Monument Valley). None offers published proof that children stop more easily.

### Cited Findings
- **Alto's Odyssey, Zen Mode:** a separate mode with its own "serene soundtrack" and "no scores, no coins, and no power-ups. Just you and the endless desert." — [press kit](https://altosodyssey.com/press/). [EXPERT: developer statement]
- **Toca Boca:** calls its apps "digital toys"; they leave out levels and scores — [TechCrunch](https://techcrunch.com/2017/07/10/kids-app-maker-toca-boca-debuts-its-first-consumer-product-collection-at-target/?ncid=rss). In Toca Builders "there are no explicit challenges to solve or high scores" — [Cooney Center](https://joanganzcooneycenter.org/2013/11/07/being-a-toca-builder-creating-construction-play-on-touchscreen-devices/)
- **Sago Mini:** the team forgoes "instructions, formal rules and assessment" and puts the child in control; some activities have a logical end point (eating), others do not (trains) — [Cooney Center interview](https://joanganzcooneycenter.org/2014/11/14/qa-with-sago-sagos-jason-krogh/)
- Useful counterpoint: in Sago Mini Jinja's Garden, purely open play left children asking "What should I do?", so the team added character requests and in-world checklists — [Apple Developer](https://developer.apple.com/news/?id=3t6o5jec)
- **Monument Valley:** about 90 minutes long, sold at $4 without in-app purchases; ustwo wanted an experience people finish, and treated short length as respect for players' time (2014-era statements, read as search summaries) — [The making of Monument Valley](https://creativebloq.com/computer-arts/making-monument-valley-71412213), [Wallpaper](https://www.wallpaper.com/tech/monument-valley-at-10-the-story-of-the-most-meticulous-puzzle-game-ever-created)
- **Times Tables Rock Stars:** shows a friendly reminder after 30 minutes in a day, explicitly not a limit — [help page](https://intercom.help/times-tables-rock-stars/en/articles/16765281-take-a-break-reminder-ttrs)

### Inferences
What to borrow [INFERENCE]:
- From Alto: a "Calm rescue" mode without timer and stars, sharing the same levels.
- From Monument Valley: treat each 5-level chapter as a small finished story with an ending picture.
- From Sago Mini: clear small tasks are fine; open-endedness is not required for healthy play.
- From Times Tables Rock Stars: one soft daily reminder, not a lock.

### Gaps
- No verified information on Pok Pok, Animal Crossing or Nintendo break prompts.
- No independent evidence that these titles produce easier stopping; they are examples of design intent.
