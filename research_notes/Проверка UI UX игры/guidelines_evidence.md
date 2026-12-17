# Guidelines & evidence: (1) size of the 98pt "paw" super button; (2) skipping the one-time bonus explainer banner

Scope note: research done 2026-12-16 via web search. Direct page fetches of nngroup.com, developers.google.com and grail.cs.washington.edu were blocked by this session's network, so claims from those sites come from search-result summaries of the pages (marked "via search summary"), not from reading the full text. Unit conversions below are my own arithmetic (iPhone ≈ 153–163 pt per inch → 1 pt ≈ 0.16 mm).

## Q1. Is a 98pt floating gold paw button (bottom-right, overlapping ~1/3 of a corner tile) too big?

### Takeaway
No platform or accessibility guideline says 98pt is "too big" for touch — 98pt sits exactly at Material's *largest* FAB size (96dp), which Material reserves for a single very prominent action, and it is still *below* NN/g's suggested ~2 cm targets for young children. The real argument against the current size is not tappability but **occlusion of the play field and visual dominance** (a permanently "loud" button covering a playable tile). Evidence supports "slightly smaller + don't cover the board" rather than "it's too big to tap well".

### Cited Findings
**Minimum touch target guidelines (floors, not ceilings)**
- WCAG 2.2 SC 2.5.8 Target Size (Minimum, AA): targets at least 24×24 CSS px (or enough spacing); SC 2.5.5 Target Size (Enhanced, AAA): 44×44 CSS px; W3C recommends the enhanced size for important controls — [W3C Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum); [W3C Understanding 2.5.5](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html); [Smashing Magazine 2024](https://smashingmagazine.com/2024/07/getting-bottom-minimum-wcag-conformant-interactive-element-size/)
- Apple HIG recommends a minimum of 44×44 pt; Material recommends 48×48 dp. Points/dp are not CSS px — [Smashing Magazine 2024](https://smashingmagazine.com/2024/07/getting-bottom-minimum-wcag-conformant-interactive-element-size/); [Adrian Roselli](https://adrianroselli.com/2019/06/target-size-and-2-5-5.html)
- All of these are *minimums*; none sets a maximum size.

**FAB sizes (Material Design 3)**
- Standard FAB 56dp (24dp icon); Large FAB 96dp (36dp icon) "for prominent actions"; a Medium 80dp variant was added more recently; small 40dp status varies by source (deprecated in newer M3 Expressive per some blogs). Official M3 page was not retrieved; figures come from consistent secondary sources — [Android Developers: FAB in Compose](https://developer.android.com/jetpack/compose/components/fab); [DEV Community overview of FAB variants](https://dev.to/myougatheaxo/floatingactionbutton-in-compose-all-fab-variants-expandable-menu-476a); [Material iOS FAB (M2)](https://m2.material.io/develop/ios/components/fabs)
- → 98pt ≈ Material's Large FAB, i.e., the top of the FAB scale. On a 390pt-wide screen that is ~25% of screen width and ~2 tile-widths (tiles ≈ 50pt). (Own calculation.)

**Children and touch targets**
- NN/g recommends targets of at least ~2 cm × 2 cm for young children vs ~1 cm × 1 cm for adults (practitioner guidance, not peer-reviewed) — [NN/g: Children's UX: Physical Development](https://www.nngroup.com/articles/children-ux-physical-development/) (via search summary)
  - My conversion: 2 cm ≈ 120–125 pt; 1 cm ≈ 60 pt. So 98pt (~16 mm) is *between* the adult and young-child recommendations, and the 50pt tiles (~8 mm) are themselves below even the adult 1 cm figure — the board, not the paw, is the tighter constraint.
- Anthony et al.: children miss finger-touch targets more than adults (e.g., 46% vs 32% in one study, 23% vs 17% in another); smallest targets hardest; children show "holdover" touches landing on the previous target location (96% of these from children) — [Anthony et al. ITS 2012 talk](https://fr.slideshare.net/umbcinfosystems/anthony-etalits2012talk); [Anthony et al. JPUC 2013](https://lisa-anthony.com/wp-content/uploads/2013/04/anthony-et-al-jpuc2013.pdf); [Anthony et al. IJHCS 2019 (MTAGIC)](https://init.cise.ufl.edu/wp-content/uploads/sites/378/2019/03/anthony-et-al-IJHCS2019-MTAGIC-final-preprint.pdf)
- Children aged 5–10 (n=54): Fitts' law with nominal target width models their finger movement time well (R²=0.93) — i.e., bigger + closer = faster, as for adults — [Woodward et al., AVI 2020 / NSF PAR](https://par.nsf.gov/biblio/10175145)
- Hourcade "It's Too Small!" — children's developing motor skills require larger targets (mainly mouse-based work) — [Hourcade et al.](https://core.ac.uk/download/56098169.pdf)

**Thumb zone / placement (Hoober)**
- Hoober observed ~1,333 people using phones in 2013; three basic grips; ~75% of touches by thumb — [Toptal summary](https://www.toptal.com/designers/mobile-ui/fundamental-guide-mobile-usability); [UXmatters, Hoober 2013 "Design for Fingers and Thumbs Instead of Touch"](https://uxmatters.com/mt/archives/2013/11/design-for-fingers-and-thumbs-instead-of-touch.php)
- People prefer to look at/tap the center of the screen; accuracy declines toward edges and corners; Hoober recommends larger targets near edges (some summaries say corners need ~larger targets than center) — [UXmatters, Hoober 2013](https://uxmatters.com/mt/archives/2013/11/design-for-fingers-and-thumbs-instead-of-touch.php); [Toptal summary](https://www.toptal.com/designers/mobile-ui/fundamental-guide-mobile-usability)
- Hoober himself later warned against treating the thumb-zone map as a fixed rule (grips vary, users shift grip) — [Toptal summary](https://www.toptal.com/designers/ui/fundamental-guide-mobile-usability); [Hoober, "Thumbs can reach only so far"](https://www.goodreads.com/author_blog_posts/25753759-100-more-things-169-thumbs-can-reach-only-so-far?tab=author)
  - Implication (inference): a bottom-right corner button benefits from being *generously* sized (a corner is the least accurate zone), so it should not be shrunk to the 44pt floor; ~70–80pt is still comfortably generous.

**Top match-3 games: booster button size/placement**
- I found **no published teardown with measured booster button sizes** for Royal Match, Candy Crush, Toon Blast or Homescapes. Searches returned only general HUD guidance and mechanics teardowns — [Medium: Royal Match & Toon Blast analysis](https://medium.com/@ekinmelissezer/game-analysis-for-royal-match-and-toon-blast-9c4bff8ef48b); [Gamigion on Royal Match pacing](https://www.gamigion.com/why-does-royal-match-wait-22-levels-to-introduce-their-first-live-op/)
- Royal Match introduces pre-level boosters at level 7 and in-game Royal Hammer at level 8 (staggered rollout) — [Medium analysis](https://medium.com/@ekinmelissezer/game-analysis-for-royal-match-and-toon-blast-9c4bff8ef48b)
- General HUD guidance: frequently-glanced info merits prominent placement; occasional-use controls can sit at edges — [gamedev.net UX guide](https://gamedev.net/tutorials/game-design/ux-for-games/game-design-user-experience-best-practices-ultimate-guide-r5204) (opinion)

**Occlusion / clutter**
- Roblox UI guidance and Supersonic advise against cluttering the play view and placing UI where it competes with gameplay; cues that compete for attention reduce noticing of the important one — [Roblox UI/UX design](https://create.roblox.com/docs/production/game-design/ui-ux-design); [Supersonic FTUE tips](https://supersonic.com/?p=102709) (practitioner guidance)
- No quantitative study on "button covering part of the board" in match-3 was found.

### Inferences
- From memory of the genre (not verified by a source in this session, so treat as an observation to check on screenshots): Royal Match / Candy Crush / Toon Blast put in-game boosters in a **row below the board**, each roughly tile-sized to ~1.5 tiles, **never overlapping the grid**; the "ready" state is shown by glow/pulse/shine and a count badge, not by a larger size. Worth verifying with fresh screenshots before quoting to the user.
- Hypothesis 1 is **partially supported**: not "too big to tap" by any guideline, but 98pt is at the extreme top of FAB conventions and overlapping a playable tile is the clearest UX cost (hidden information + mis-taps between paw and corner tile, especially with children's "holdover" touches). Reasonable direction: ~72–84pt, moved so it does not cover any board tile, with readiness signalled by glow/pulse rather than size.
- For kids, keep ≥ ~60–70pt and keep it in the same place every time (consistency helps young players more than size changes).

### Gaps
- No measured sizes of booster buttons in top match-3 games (needs screenshots/measurement).
- Official M3 FAB spec page and full NN/g children article not readable from this session (network block); figures via secondary sources/search summaries.
- No study quantifying the cost of occluding part of a match-3 board.

## Q2. Is it better to skip the one-time banner ("Bonus on board! Collect it — a submarine will come", shown first 2 times) and rely on glow cues + short labels?

### Takeaway
Evidence leans toward "show, don't tell": text-heavy, up-front instructions are read little (especially by kids/early readers) and help mostly in *complex* games; context-sensitive, in-the-moment cues on the object work better. But genre leaders (Candy Crush) still use a **brief one-time intro pop-up with a visual** for genuinely new elements, so the strongest-supported option is not "zero explanation" but "a tiny, visual, in-context cue on the tile itself (pointer/glow + 2–4 words), shown once", rather than a separate text banner shown twice.

### Cited Findings
**Tutorial effectiveness research**
- Andersen et al., CHI 2012 (45,000+ players, 3 games, 8 tutorial designs): tutorials raised play time up to 29% only in the most complex game (Foldit) and had no significant effect in the two simpler games; context-sensitive ("just-in-time") presentation helped only in the complex game (+16% play time, +40% progress). Authors: tutorial investment may not be justified when mechanics are discoverable by experimentation — [Andersen et al., CHI 2012 project page](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/); [paper PDF](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf) (via search summary)
- NN/g mobile tutorials study (70 users, 4 apps): users who read deck-of-cards tutorials had slightly *lower* task success (91% vs 94%) and perceived tasks as harder; similar effect observed with coach marks/instructional overlays — [NN/g: Mobile tutorials](https://www.nngroup.com/articles/mobile-tutorials/) (via search summary)
- NN/g: instructional overlays are often unnecessary; if used, keep tips as short as possible, make them look distinct from real controls, and trigger them in context rather than at launch; users frequently skip intrusive tutorials — [NN/g: Mobile instructional overlay](https://www.nngroup.com/articles/mobile-instructional-overlay/); [NN/g: Onboarding tutorials](https://www.nngroup.com/articles/onboarding-tutorials/) (via search summary)
- Small 2020 study on coach marks: trend toward faster task completion with overlays, sample too small for significance — [Springer chapter via Unpaywall](https://unpaywall.org/10.1007%2F978-3-030-20227-9_7) (evidence weak)

**Reading text / banners**
- Roblox onboarding guidance: the more text players must read, the more likely they misinterpret or forget it; highlighting what to look at beats describing it; practicing while learning improves retention — [Roblox Creator Docs: Onboarding techniques](https://create.roblox.com/docs/production/game-design/onboarding-techniques)
- Game Developer postmortem (Puzzledorf): "I don't think a single young person read the instructions"; players read help mainly when stuck — [Game Developer: Tutorial design in Puzzledorf](https://www.gamedeveloper.com/game-platforms/tutorial-design-in-puzzledorf-reflections) (anecdotal)
- NN/g banner blindness: users learn to ignore elements that *look like* banners/ads (placement, animation, banner styling), even legitimate content — [NN/g: Banner blindness old and new findings](https://nngroup.com/articles/banner-blindness-old-and-new-findings) (web, not games — analogy only)
- Smashing Magazine: too much text undermines mobile tutorials; prefer interactive learning by doing — [Smashing 2014](https://www.smashingmagazine.com/2014/04/rethinking-mobile-tutorials-which-patterns-really-work/) (opinion)

**Children / early readers**
- Google "Building for Kids": most kids under 5 can't read; use sounds + visuals + text together; avoid text-only UI so non-readers can use it — [Google Developers: Designing engaging apps](https://developers.google.com/building-for-kids/designing-engaging-apps) (via search summary)
- Kids' design guidance: keep instructions short and obvious; pair spoken directions with icons/animation (e.g., narrated character in Dinosaur Chess) — [ATEN Design: Designing for young audiences](https://atendesigngroup.com/articles/designing-young-audiences); [Smashing: Designing for kids](https://www.smashingmagazine.com/2016/01/designing-apps-for-kids-is-not-childs-play/) (practitioner)

**Celia Hodent**
- Her GDC 2016 talk "The Gamer's Brain Part 2: UX of Onboarding and Player Engagement" includes a section on "Learning: active tutorials" (learning by doing over reading) — [Class Central listing of the talk](https://classcentral.com/course/youtube-the-gamer-s-brain-part-2-ux-of-onboarding-and-player-engagement-158058). Exact wording was not retrievable; her broader framing (limited attention/memory, learn in context, by doing) is widely cited but I could not verify a direct quote this session.

**How top match-3 games introduce new elements**
- Candy Crush: new blocker debut accompanied by a tutorial pop-up and tutorial levels (e.g., Sour Skull at level 8031 with three tutorial levels); new-feature levels tend to be easier, sometimes with an automatic walkthrough on first attempt — [ex-King level designer portfolio](https://alex-brysy.squarespace.com/candycrushsaga); [TV Tropes YMMV](https://www.tvtropes.org/pmwiki/pmwiki.php/YMMV/CandyCrushSaga) (secondhand)
- King PM John Davies: new mechanics need enough visibility for players to learn them; a new blocker must have distinct behaviour — [PocketGamer.biz, Crush & Tell](https://www.pocketgamer.biz/crafting-candy-crushs-difficulty-blockers-level-design-ai-and-the-complexity-staircase)
- Royal Match staggers introductions (new blocker at level 4, pre-level boosters at 7, hammer at 8) — [Medium analysis](https://medium.com/@ekinmelissezer/game-analysis-for-royal-match-and-toon-blast-9c4bff8ef48b)

### Inferences
- Our bonus tiles are a **simple, discoverable** mechanic (a glowing tile you clear like others; the reward plays automatically). Per Andersen 2012, explanatory tutorials add little in simple mechanics → supports Hypothesis 2.
- The current banner is text-led, in a separate strip, and repeated twice — that combines the weakest patterns (text for early readers, banner-like look, repetition). The genre-standard alternative is a **single** in-context moment pointing *at the tile* (glow + paw-pointer + 2–4 word label like "Собери!") and letting the submarine animation itself "explain" the payoff.
- Risk of removing all explanation: kids may not connect "collect capsule → helper arrives" — mitigate by making the cause→effect visible (trail from tile to the helper), not with more text. Measurable via existing analytics (`runUsage` surprise spawned vs collected) — compare collection rate before/after.

### Gaps
- No A/B data specific to match-3 found comparing intro pop-ups vs glow-only cues.
- No measured reading rates for children in casual games (only practitioner claims and anecdotes).
- Exact Royal Match / Toon Blast first-appearance flows for new boosters/blockers not documented in accessible sources; would need gameplay video review.
