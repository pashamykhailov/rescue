# App Review rules for a small offline Capacitor match-3 game (state: 17 December 2026)

Labels: **[Official]** = Apple / regulator text. **[Anecdote]** = one developer's account. **[Secondary]** = law firm, press or blog. Undated Apple pages were read on 17 Dec 2026. Most pages were read through an extraction tool, so re-check exact wording on the live page before quoting it to Apple.

## 1. Which Guidelines matter, and what gets such a game rejected?

### Takeaway
HTML5/Capacitor is not banned and at least two Capacitor canvas games were reported approved in 2025–26. The larger present danger for a match-3 is 4.3 "Spam" (rewritten June 2026), where 2026 forum reports show original puzzle games rejected with template replies and appeals upheld. 4.2 "repackaged website" is the second risk. The most common failures overall are plain completeness problems (2.1).

### Cited Findings

**Version**
- [Official] The Guidelines page says "Last Updated: October 16, 2026" — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Official] The 16 Oct 2026 revision changed 1.2, 3.1.1(a) and 5, and added 2.3.14 (creative assets) and 2.5.19 (hidden features) — [Apple news, 16 Oct 2026](https://developer.apple.com/news/?id=92th7e5i)
- [Secondary] The stricter 4.3(b) wording came in June 2026, not October — [MacRumors, 9 Jun 2026](https://macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps/)

**Current text (all [Official], [Guidelines](https://developer.apple.com/app-store/review/guidelines/))**
- 4.2: "Your app should include features, content, and UI that elevate it beyond a repackaged website. If your app is not particularly useful, unique, or 'app-like,' it doesn't belong on the App Store. If your App doesn't provide some sort of lasting entertainment value or adequate utility, it may not be accepted."
- 4.3(a): "Don't create multiple Bundle IDs of the same app…"
- 4.3(b): "Don't submit apps that are indistinguishable from what's already widely available. Opportunistically creating variants of existing app categories or popular apps degrades App Store discovery…" It names dating, flashlight, sound effects, wallpaper, simple timers and fortune telling as established; new ones need "a meaningfully different or improved experience". Match-3/puzzle is **not** named.
- 4.1(a): "Come up with your own ideas… Don't simply copy the latest popular app on the App Store, or make some minor changes to another app's name or UI and pass it off as your own." 4.1(c): no other developer's icon, brand or product name in your icon or name without approval.
- 2.1(a): submissions must be "final versions with all necessary metadata and fully functional URLs included; placeholder text, empty websites, and other temporary content should be scrubbed"; tested on-device. "We will reject incomplete app bundles and binaries that crash or exhibit obvious technical problems."
- 2.3.1(a): new features must be described "with specificity" in Notes for Review ("generic descriptions will be rejected").
- 2.3.10: no "names, icons, or imagery of other mobile platforms" in app or metadata.
- 2.4.1: "iPhone apps should run on iPad whenever possible."
- 2.5.2: "Apps should be self-contained in their bundles… nor may they download, install, or execute code which introduces or changes features or functionality of the app."
- 2.5.19: "Don't include any hidden, dormant, or undocumented features."
- 4.7 covers software "**not embedded in the binary**, specifically HTML5 and JavaScript mini apps and mini games, streaming games…". 4.7.1–4.7.5 add filtering, index and age-gating duties for that software.
- 4.2.6: apps from a commercial template or app-generation service are rejected unless submitted by the content's provider.
- 3.2.2(x): apps must not force users to rate/review/download others to access functionality; other in-app incentives are allowed.

**4.1 guidance**
- [Official] "Create apps with a new experience or a unique spin on an existing concept"; keep developer name and Support URL authentic and current — [Apple 4.1 guide](https://developer.apple.com/help/app-review/guideline-reference/4-1-prevent-copycat-rejection)

**Approved Capacitor games**
- [Anecdote] "Debug Survivor": React + Canvas game wrapped in Capacitor, with haptics, notch handling, iOS audio fixes; approved and live 36 hours after submission — [leek.io, 13 Jan 2026](https://leek.io/articles/from-prompt-to-app-store-in-48-hours)
- [Anecdote] "Cannon King": TypeScript/canvas artillery game, Capacitor; safe areas, audio unlock, portrait lock, splash held to first frame. One rejection round, about metadata, "took an afternoon to answer" — [DEV, 14 Nov (year not shown)](https://dev.to/cpcai_studio/a-web-game-in-a-native-shell-shipping-to-google-play-and-the-app-store-with-capacitor-in-five-days-5e59)

**4.2 rejections (none of these is a game)**
- [Anecdote] June 2026 rejection text: "The app provides a limited user experience as it is not sufficiently different from a web browsing experience. Including features such as push notifications, Core Location, or sharing do not provide a robust enough experience." Unresolved — [Apple Forums 835422](https://developer.apple.com/forums/thread/835422)
- [Anecdote] A WebView app was rejected 10 times under 4.2 even after native menus; Apple staff only suggested a one-to-one App Review consultation — [Apple Forums 806726, Nov 2025](https://developer.apple.com/forums/thread/806726)
- [Secondary, tool vendor] Biggest red flag is `server.url` loading the live site; reviewers also notice cookie banners, site headers/footers, app-download banners; airplane mode should still show a working app — [DEV, Launchray, 2 Dec](https://dev.to/launchray/wrapping-your-web-app-with-capacitor-what-apples-guideline-42-actually-asks-for-2m8o)

**4.3 rejections of games**

| Case | Date | Tech | Result |
|---|---|---|---|
| [Color Lines rewrite](https://developer.apple.com/forums/thread/852754) (original code, art and sound; bombs, rainbow balls) | Oct 2026 | not stated | 4.3(a); Board **upheld**; Apple "cannot give feedback on concepts" |
| [Studio with several puzzle games](https://developer.apple.com/forums/thread/851960) | Oct 2026 | Unity/Flutter | 4.3(a) "similar binary, metadata and/or concept"; videos sent, no answer in 10+ days |
| [Nonogram game](https://developer.apple.com/forums/thread/835904) | Jun 2026 | Cocos Creator | rejected, appealed, metadata changed, rejected again |
| [Tower defence, first app](https://developer.apple.com/forums/thread/845698) | Sep 2026 | Godot 4 | template reply; appeal outcome unknown |
| [Indie game "PinPoint Master"](https://developer.apple.com/forums/thread/773504) | Jan 2025 | not stated | appeals + forum post → "The board reviewed my game again and **approved**"; no change to the app reported |

- [Anecdote] A 4.3(a) flag can also come from similarity to a *terminated* account's app: an app live since 2018 was refused an update and the Board upheld it about 7 weeks after appeal — [joshdance.com, Nov 2026](https://www.joshdance.com/essays/what-to-do-if-your-app-gets-rejected-for-4-3a-spam)
- [Anecdote] Forum advice: make the distinctive mechanic obvious in the first two screenshots and in the notes; a new name or metadata alone probably will not fix it — [851960](https://developer.apple.com/forums/thread/851960), [852754](https://developer.apple.com/forums/thread/852754)

### Inferences
- **4.7 should not apply**: all game code is in the binary and no third-party mini-games are offered. Never add live/OTA code updates that change features without re-checking 2.5.2.
- **4.2**: this game is stronger than the rejected cases (offline, full game, own controls). Sharing alone is explicitly not enough. Useful evidence: works in airplane mode, native haptics, native save storage, native share sheet, safe areas, no browser chrome or cookie banner. Game Center would help but no rule requires it.
- **4.3(b)/4.1**: lead everything with what is *not* generic: no move limit and no countdown, rising threat, live rescue scene, six worlds, own character and outfits, helpers. Avoid "match-3" as the headline, and avoid looking like King's/Royal-type "save the king" ads.
- Publish one app under one Bundle ID. Do not upload a second "lite" or renamed copy after a rejection.
- The stars "shop" sells nothing for money, so 3.1.1 does not bite. Say so in the notes, because a reviewer sees a Shop tab and may look for in-app purchases.
- Debug globals (`window.__level` etc.) and dev-only switches must be absent from the release build (2.5.19).
- The share link must work for the reviewer. The site must not say "Android/Google Play" inside the iOS flow.

### Gaps
- No documented case of a **Phaser** game specifically, approved or rejected. No reliable rate of 4.2/4.3 rejections for Capacitor games. Forum posts over-represent failures.
- No Apple help page for 4.2 or 4.3 was found.

## 2. Kids Category, age rating, and child-protection laws

### Takeaway
Choose the general Games category, not Kids. Cute art does not itself force Kids Category, but 5.1.4 says apps "intended primarily for kids should not include third-party analytics", so the positioning must genuinely be general-audience. Expected computed rating is 4+ or 9+. If the terms say 13+, Apple requires overriding the rating to at least 13+. US age-signal laws cover apps in general, not only children's apps; California starts 1 January 2027.

### Cited Findings

**Kids rules [Official]**
- 1.3: Kids apps "must not include links out of the app, purchasing opportunities, or other distractions to kids unless reserved for a designated area behind a parental gate"; may not send "personally identifiable information or device information to third parties"; "should not include third-party analytics". Limited exception only if no identifiable information about children *or their devices* is transmitted — [Guidelines 1.3](https://developer.apple.com/app-store/review/guidelines/#kids-category)
- 5.1.4(a): "Apps **intended primarily for kids** should not include third-party analytics or third-party advertising." 5.1.4(b): apps outside the Kids Category "cannot include any terms in app name, subtitle, icon, screenshots or description that imply the main audience for the app is children" — [Guidelines 5.1.4](https://developer.apple.com/app-store/review/guidelines/)
- "Made for Kids" is available only if the calculated rating is 4+ or 9+, and "You can't change this selection once your app is approved" — [Set an app age rating](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/)

**Rating system [Official]**
- Tiers: 4+, 9+, 13+, 16+, 18+. Cartoon/fantasy violence: infrequent → 9+, frequent → 13+. Horror/fear themes: infrequent → 9+, frequent → 13+. Loot boxes ("randomized virtual items **for purchase**") → 9+. Contests infrequent → 4+. Unrestricted web access → 16+ — [Age ratings reference](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/)
- New questions on Shared Location and Dating/Relationships since 16 Nov 2026; all apps must answer by 12 Jan 2027 — [Apple news, 2 Nov 2026](https://developer.apple.com/news/?id=yxkh08us)
- **You can rate higher**: "Override to Higher Age Rating". And: "If your app has a EULA with minimum age requirements that exceed the rating that Apple calculated, you **must override** to a rating that adheres to the requirements." — [Set an app age rating](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/)
- 2.3.6: answer honestly; mis-rating "could trigger an inquiry from government regulators". 2.3.8: icon, screenshots and previews must suit 4+ whatever the rating — [Guidelines](https://developer.apple.com/app-store/review/guidelines/)

**COPPA (US)**
- [Official] "Directed to children" is judged on factors including "subject matter, visual content, use of animated characters or child-oriented activities and incentives", music, etc. A mixed-audience service must check age before collecting personal information — [16 CFR 312.2](https://www.law.cornell.edu/cfr/text/16/312.2)
- [Official] Totality of circumstances; some animated characters are aimed at general audiences. A general-audience site is not mixed-audience merely because some children use it. Persistent identifiers count as personal information, with an exception when used solely for internal operations and no other personal information is collected — [FTC COPPA FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
- [Official] "Internal operations" includes activities needed to maintain or analyse the functioning of the service, and not profiling or contacting individuals — [16 CFR 312.2](https://www.law.cornell.edu/cfr/text/16/312.2)
- [Official] Amended rule: compliance date for most provisions was 22 Apr 2026 — [Federal Register, 22 Apr 2025](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule)

**Age-signal laws**

| Place | Status on 17 Dec 2026 | Source |
|---|---|---|
| Texas SB 2420 | In force since 4 Jun 2026 (injunction stayed; Supreme Court declined to intervene 6 Jul; merits appeal pending). Applies to new Apple Accounts in Texas | [Apple, 3 Jun 2026](https://developer.apple.com/news/?id=sg176nne) [Official]; [Security Boulevard, Dec 2026](https://securityboulevard.com/2026/12/app-store-age-laws-what-changes-on-january-1-2027/) [Secondary] |
| California AB 1043 / AB 1856 | **Starts 1 Jan 2027.** Developer requests the age signal at download and launch and is deemed to know the user's age range. Apps downloaded before that date: request before 1 Jul 2027 | [Security Boulevard](https://securityboulevard.com/2026/12/app-store-age-laws-what-changes-on-january-1-2027/) [Secondary] |
| Alabama HB 161 | Starts 1 Jan 2027; lawsuit and injunction motion pending | same [Secondary] |
| Utah HB 498 | Developer duties from 6 May 2027 | same [Secondary] |
| Louisiana Act 185 | 1 Jul 2027; the 2025 act will not take effect | same [Secondary] |

- Conflict: Apple's Feb 2026 notice gave 6 May and 1 Jul **2026** for Utah and Louisiana — [Apple, 24 Feb 2026](https://developer.apple.com/news/?id=f5zj08ey). The secondary source says both states later rewrote their laws.
- [Secondary] California penalties: up to $2,500 per affected child (negligent), $7,500 (intentional); "developer" = anyone who "owns, maintains, or controls an application"; no small-developer exemption mentioned — [codeflamme](https://www.codeflamme.com/insights/california-age-signal-law-january-2027-what-app-developers-must-build)
- [Official] Apple does not state that every app must adopt the API: developers "are responsible for their own age restrictions"; "In those regions, you must check the age of the people using your app. For questions about your compliance obligations, consult your legal counsel." Also: "there are no changes to the App Review process." — [Age assurance Q&A](https://developer.apple.com/support/age-assurance)
- [Official] Texas treats an age-rating change as a significant change; the developer decides when a change is significant — [Apple, Next steps for Texas](https://developer.apple.com/news/?id=2ezb6jhj), [3 Jun 2026](https://developer.apple.com/news/?id=sg176nne)
- [Official] Australia, Brazil and Singapore block only 18+ apps; loot boxes make an app 18+ in Brazil — [Apple, 24 Feb 2026](https://developer.apple.com/news/?id=f5zj08ey)

### Inferences
- Honest answers: loot boxes **No** (random bonuses are not sold), gambling No, chat/UGC/web access No, advertising No. "Cartoon or fantasy violence": a bear threatened by a shark/lava with a harmless comic failure is borderline. "Infrequent" → **9+** is the safe answer; "None" → 4+ is arguable.
- **The 13+ line creates a chain.** With "13+" in the terms, override to 13+. Dropping the line allows 4+/9+, but then under-13 players are openly expected and COPPA/analytics questions become harder. A 13+ rating does not remove COPPA risk if the art and marketing are found child-directed.
- Lowest-risk design for children: no persistent ID or analytics unless the player opts in, plus no analytics for anyone the OS reports as under 13.
- US laws plus the API's wide scope mean the cheapest choices are (a) implement a small native Declared Age Range call, (b) leave the US out of the first release, or (c) take legal advice and accept the risk. App Review itself is not reported to check this.
- Decide the age rating before launch, since changing it later triggers "significant change" duties.

### Gaps
- Primary text of AB 1043/AB 1856 could not be opened (403). No Apple notice naming California was found. Whether a game with no age restrictions and no data really has anything to do with the signal needs a lawyer.
- GDPR age of digital consent by EU country was not researched.

## 3. Privacy label, PostHog, ATT, policy and consent

### Takeaway
Declare at least Product Interaction, an identifier (User ID, or Device ID) and Crash/Diagnostic data, purpose Analytics, not used for tracking. No ATT prompt is needed. The real problem is elsewhere: Guideline 5.1.1(ii) demands consent for collecting usage data "even if such data is considered to be anonymous", plus an easy way to withdraw. The project currently starts analytics without asking and has no privacy link in the app.

### Cited Findings
- [Official] 5.1.1(i): privacy policy link required in App Store Connect **and** "within the app in an easily accessible manner". It must name what is collected, how and why; confirm third parties (analytics tools) give equal protection; explain retention/deletion and how to revoke consent or request deletion — [Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Official] 5.1.1(ii): "Apps that collect user or usage data must secure user consent for the collection, **even if such data is considered to be anonymous** at the time of or immediately following collection… Apps must also provide the customer with an easily accessible and understandable way to withdraw consent." Relying on GDPR legitimate interest without consent is allowed only if you "comply with all terms of that law" — [Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Official] "Collect" = transmitting data off the device so you or partners can access it longer than needed to serve the request in real time. "Tracking" = linking with third-party data for advertising/ad measurement, or sharing with a data broker. User ID includes an "assigned user ID"; Device ID includes "other device-level ID"; Product Interaction = launches, taps, etc.; Crash Data = crash logs. IP address: declare according to how it is used. Web-view traffic must be declared — [App privacy details](https://developer.apple.com/app-store/app-privacy-details/)
- [Official] The optional-disclosure exception needs all criteria met, including infrequent collection and data actively supplied by the user each time, so routine analytics does not qualify — [same](https://developer.apple.com/app-store/app-privacy-details/)
- [Official] ATT is required for tracking only — [Guidelines 5.1.2(i)](https://developer.apple.com/app-store/review/guidelines/)
- PostHog's native iOS SDK manifest declares Product Interaction and Other Usage Data: not linked, not tracking, purpose Analytics; plus UserDefaults CA92.1, boot time 35F9.1, file timestamp C617.1 — [posthog-ios PrivacyInfo.xcprivacy](https://raw.githubusercontent.com/PostHog/posthog-ios/main/PostHog/Resources/PrivacyInfo.xcprivacy)
- PostHog: EU organisations default to IP capture **off**, but GeoIP country/city is still added before the IP is dropped unless the GeoIP transformation is disabled or `$geoip_disable` is set. `opt_out_capturing_by_default: true` starts users opted out. `cookieless_mode: 'always'` stores nothing on the device — [PostHog data collection](https://posthog.com/docs/privacy/data-collection)
- PostHog Cloud customer is the controller, PostHog the processor; a DPA may be required; consent must be withdrawable — [PostHog GDPR](https://posthog.com/docs/privacy/gdpr-compliance)
- [Official] EDPB final guidelines (v2.0, 7 Oct 2024): collecting a unique identifier in a website or mobile app is "gaining of access", so ePrivacy Art. 5(3) applies (para 63). Local storage is covered once information leaves the device (para 44). This "does not systematically mean that consent needs to be collected"; exemptions are assessed case by case (para 56) — [EDPB 2/2023 PDF](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- [Official, France only] Audience measurement can be consent-exempt if users are informed and can object, purpose is limited to measurement, the IP is truncated and tracker life is at most 13 months; many commercial tools do not qualify — [CNIL sheet 16](https://www.cnil.fr/en/sheet-ndeg16-use-analytics-your-websites-and-applications)
- [Official] Required-reason APIs must be declared since 1 May 2024 — [Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/). Capacitor Preferences needs `PrivacyInfo.xcprivacy` with UserDefaults reason CA92.1 — [Capacitor docs](https://capacitorjs.com/docs/ios/privacy-manifest)

**Project state (read locally 17 Dec 2026)**
- `src/game/analytics/postHog.ts` initialises PostHog with `persistence: 'localStorage'` and no opt-out default or consent call. The config delays loading 3 s after launch.
- Search found no "privacy" string in `src`, i.e. no in-app policy link.
- It uses posthog-js, so the native SDK's manifest does **not** come with it; the app needs its own.
- `public/privacy.html` states the game is for people 13+.

### Inferences

Suggested label (final answer is the developer's legal declaration):

| Data type | Why | Linked to user? | Tracking? | Purpose |
|---|---|---|---|---|
| Usage Data → Product Interaction | levels, taps on tabs, purchases with stars | No, if no account/profile; cautious answer: Yes | No | Analytics |
| Identifiers → User ID | random persistent PostHog ID (some would choose Device ID) | same answer as above | No | Analytics |
| Diagnostics → Crash Data / Other Diagnostic | `$exception` events | same | No | App Functionality / Analytics |
| Location → Coarse Location | only if PostHog GeoIP city stays on | same | No | Analytics |

- "Data Not Collected" would be false while PostHog runs.
- Progress is stored only on the device, so Gameplay Content is not "collected" unless it is sent.
- Simplest fix: on first run ask one neutral question ("Help improve the game with anonymous statistics?" Yes / No, equal buttons), load PostHog only after Yes, add a switch in Settings, and link the policy and terms beside it. Turn off GeoIP. This addresses 5.1.1(ii), ePrivacy and much of the children's risk.
- Even simpler for version 1.0: ship iOS with no analytics, then "Data Not Collected" is truthful and Kids/COPPA concerns nearly vanish. Cost: no iOS statistics.
- The consent box must not look like a website cookie banner (4.2).

### Gaps
- PostHog publishes no App Store label guide that could be found (the guessed URL returned 404, searches found none).
- Whether App Review actually rejects for missing analytics consent in practice is undocumented here; the rule text is clear.
- PostHog's retention period was not verified against the policy draft's 12 months.

## 4. Metadata, screenshots, icon, iPad

### Takeaway
One set of 6.9" iPhone screenshots is enough for an iPhone-only app; add 13" iPad shots only if iPad is supported. More than half of the screenshots must show real gameplay. iPhone-only apps still run on iPad and must work there. A Russian-only game is allowed, but English metadata and interface would widen reach and reduce reviewer confusion.

### Cited Findings

**Text fields [Official]**
- Name 2–30 characters; subtitle up to 30; privacy policy URL required; primary language used where no localisation exists; one or two game subcategories optional; Bundle ID fixed after first upload — [App information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information)
- Keywords up to 100 **bytes**, each longer than 2 characters, no other apps'/companies' names; description 4,000 characters plain text; promotional text 170 characters; Support URL required and must lead to real contact information; App Review notes up to 4,000 bytes, any language; review contact phone with "+" country code — [Platform version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information)
- No prices, trademarks or popular app names in metadata (2.3.7) — [Guidelines](https://developer.apple.com/app-store/review/guidelines/)

**Screenshots [Official]**

| Display | Portrait size | Needed when |
|---|---|---|
| iPhone 6.9" | 1260×2736, 1290×2796 or 1320×2868 | supply this, or the 6.5" set |
| iPhone 6.5" | 1284×2778 or 1242×2688 | required only if no 6.9" set |
| iPad 13" | 2064×2752 or 2048×2732 | app runs on iPad |
| iPhone Duo | see page | **from April 2027** |

- 1–10 per size, PNG/JPEG, no alpha — [Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- Apple's two statements on iPhone Duo differ: the spec page says required from April 2027 for apps "using the iOS 27.1 SDK or later"; the news post says "any apps or games submitted" — [spec page](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/), [Apple news, 5 Oct 2026](https://developer.apple.com/news/?id=kkphp5qo)
- App Review approves only when **more than half** of the screenshots show the app in use (3 → at least 2; 4 → at least 3). Text overlays and marketing frames are allowed if they do not crowd out the app; "only hardware or an overlay with no app interface behind it" is not. An image may span several screenshots — [2.3.3 guide](https://developer.apple.com/help/app-review/guideline-reference/2-3-3-screenshots)
- Preview video is optional: 15–30 s, up to 3, max 500 MB, 30 fps, iPhone portrait 886×1920 — [Preview specs](https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications). It may only use screen captures of the app, plus narration/overlays (2.3.4) — [Guidelines](https://developer.apple.com/app-store/review/guidelines/)

**Icon [Official]**
- Icon Composer gives one layered Liquid Glass file. Apple says to "continue to use asset catalogs" if you want your existing icon kept in earlier releases, so the asset catalog remains a documented route — [Apple docs](https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer.md)
- [Anecdote, 2025 betas] Upload errors ITMS-90717 occurred over transparency in the large icon — [Apple Forums 798597](https://developer.apple.com/forums/thread/798597)

**iPad [Official unless marked]**
- "As long as an app designed for iPhone doesn't depend on a capability that's only available on iPhone, it can be downloaded from the App Store onto iPad. Adding or removing iPad as a supported destination in Xcode won't change that app's availability on iPad." `UIRequiredDeviceCapabilities` may be used only for genuine hardware needs — [Test compatible devices](https://developer.apple.com/help/app-review/before-submitting-for-review/test-compatible-devices)
- [Anecdote] Developers report iPhone-only apps rejected over problems the reviewer saw on iPad — [802147](https://developer.apple.com/forums/thread/802147), [781735](https://developer.apple.com/forums/thread/781735)

**Language [Official]**
- Russian metadata is supported. It is the default language of the Russia storefront and an additional language in Ukraine and the United States — [App Store localizations](https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations)

**Build [Official]**
- Since 28 Apr 2026 uploads need Xcode 26+/iOS 26 SDK; since 9 Sep 2026 the minimum target is iOS 13+ — [Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)

### Inferences
- Choose iPhone-only for 1.0 (no iPad screenshots), but test on an iPad simulator/device in compatibility mode: buttons reachable, nothing clipped, no crash.
- Games → Puzzle + Casual fits. Do not select Kids or Family-type wording that implies children.
- Cyrillic is 2 bytes per letter in UTF-8, so 100 bytes holds roughly 50 Cyrillic letters of keywords.
- The existing Google Play artwork (character climbing out of a phone) must not show an Android phone or Android status bar, and gameplay must be in more than half of the images. Title-art slides are the minority.
- If metadata is in English but the game is only in Russian, say so in the description, or customers are misled (2.3). Better: add English before a worldwide release.
- The flat 1024×1024 opaque icon is sufficient; Icon Composer is a polish step. No source was found making it mandatory.

### Gaps
- No explicit Apple rule found that a game must be in English or that reviewers require it.
- The extraction of the screenshot page was ambiguous about a "medium display" (6.3") line; App Store Connect will show what it demands. The page says missing sizes are scaled from larger ones.

## 5. Export compliance, rights, trader status and countries to exclude

### Takeaway
Exclude China mainland and Vietnam at launch; both require a game licence. Korea and Brazil are fine at this rating. Russia's storefront exists but Apple payments stopped on 1 April 2026, which does not matter for a free game. EU distribution requires a trader/non-trader declaration.

### Cited Findings
- [Official] Using encryption, including the OS's own, requires an export determination through App Store Connect questions; where no documentation is needed, set the Info.plist key to skip the question each time — [Export compliance overview](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/)
- [Official] **China mainland**: games must secure an NPPA approval number (upload ISBN letter and Chinese business licence); some apps also need an ICP filing number — [App and compliance information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-and-compliance-information)
- [Secondary] Press describes the Chinese licence as aimed at paid games or games with purchases; Apple removed 39,000 unlicensed games on 31 Dec 2020 — [MacRumors, 2020](https://www.macrumors.com/2020/12/31/apple-removes-39000-game-apps-from-china-store/)
- [Official] **Vietnam**: games must "be licensed to remain available on the App Store in Vietnam"; licence number and URL go in the description — [Apple news, 4 Feb 2025](https://developer.apple.com/news/?id=06h4gf33)
- [Official] **Korea**: a GRAC number is needed only for KR-19 / casino / certain mature-content games — [App and compliance information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-and-compliance-information). Infrequent cartoon violence is rated "All" in Korea — [Age ratings](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/)
- [Official] **Brazil**: rating set automatically from the questionnaire; infrequent cartoon violence = A6; licence only for betting — [same](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/)
- [Official] **Russia**: payment processing for the App Store stopped on 1 Apr 2026; existing balances still usable — [Apple Support 126891](https://support.apple.com/en-gb/126891)
- [Secondary] A Russian video-game bill (content labels, user identification) was still pending in autumn 2026 per a practitioner's post — [LinkedIn analysis](https://ru.linkedin.com/in/dmitry-morozov-9ab25a67); background [Meduza, Dec 2024](https://meduza.io/en/feature/2024/12/14/russia-proposes-mandatory-content-labels-and-authentication-of-video-game-purchases-it-could-mean-the-end-for-services-like-steam-and-gog)
- [Official] **EU DSA**: trader status is self-assessed. "A hobbyist who developed an app with no intention of commercializing it may not be a trader." Traders' address/P.O. box, phone and email are shown publicly on EU product pages; non-traders show nothing — [DSA trader help](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/). Apps without a declared status are removed from the EU store since 17 Feb 2025 — [Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)
- [Official] Content rights: developer attests to rights over any third-party content — [App information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information)

### Inferences
- The only encryption is ordinary HTTPS in the OS web view, so the usual answer is "exempt"; `ITSAppUsesNonExemptEncryption = false`. (Apple's overview page did not spell out the HTTPS exemption; confirm in the App Store Connect wizard.)
- Content rights: "No third-party content" is plausible as art and sound are code-generated. Check the licences of fonts and open-source libraries.
- If advertising or purchases are planned, the hobbyist/non-trader position weakens and a P.O. box/business contact should be prepared.

### Gaps
- Other countries' rules (Indonesia, Saudi Arabia, Turkey, Taiwan etc.) were not checked. Whether a free, purchase-free game could lawfully skip the Chinese licence is unresolved; Apple's page makes no such exception.
- No official confirmation of rules for developers based in Russia or sanctioned areas; not relevant unless the developer's location makes it so.

## 6. Review notes, timing, statistics, appeals

### Takeaway
Apple says 90% of submissions are reviewed within 48 hours, but developers reported multi-week waits in autumn 2026, and late December is usually slower. About 23% of 2025 submissions were rejected, mostly for Performance issues. Only one appeal per rejection is allowed, so answer in App Store Connect first.

### Cited Findings
- [Official] 2025: 9,100,620 submissions reviewed; 2,093,244 rejected; 387,087 approved after rejection. By section: Performance 1,354,418; Legal 495,673; Design 415,532 (copycats, minimum functionality, spam); Business 283,820; Safety 151,159. A submission can count in several sections. Appeals of app **removals**: 26,305, restored 423 — [2025 App Store Transparency Report](https://www.apple.com/legal/app-store/transparency/2025/)
- [Official] Over 1.2 million of the rejections were new apps; over 371,000 submissions were rejected for copying, spam or misleading users, and over 443,000 for privacy violations — [Apple Newsroom, May 2026](https://www.apple.com/uk/newsroom/2026/05/the-app-store-stopped-over-2-point-2-billion-usd-in-fraudulent-transactions-in-2025/)
- [Official] At least 50% reviewed in under 24 h and 90% in under 48 h. Over 40% of unresolved issues relate to 2.1: crashes, placeholders, incomplete information, broken links — [App Review](https://developer.apple.com/distribute/app-review/)
- [Anecdote] Late 2026 complaints: 15 days on average since September — [861483](https://developer.apple.com/forums/thread/861483); 23 days without release — [860638](https://developer.apple.com/forums/thread/860638); first app 7 days in queue — [860127](https://developer.apple.com/forums/thread/860127)
- [Secondary] In 2024 Apple warned of longer reviews 20–26 December; no 2026 notice found — [MacRumors, 2 Dec 2024](https://www.macrumors.com/2024/12/02/app-store-review-times-holidays/)
- [Official] Notes should cover: concept and business model, purpose and target audience, devices/OS tested, external services used, regional differences — [Provide information for a complete review](https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review)
- [Official] One appeal per rejected submission; answer information requests first. Expedited review is for critical bug fixes or dated events. 30-minute App Review appointments by video are available — [App Review](https://developer.apple.com/distribute/app-review/)
- [Official] The first external TestFlight build also goes through App Review against the Guidelines — [Test compatible devices](https://developer.apple.com/help/app-review/before-submitting-for-review/test-compatible-devices)

### Inferences
- 2,093,244 / 9,100,620 = 23.0% rejected; a rejection is routine, not a verdict.
- External TestFlight is a cheap early test of whether 4.2/4.3 objections arise, though passing it does not guarantee store approval.
- A launch isn't a valid expedite reason.
- Draft review notes (put into English; adapt to the final build):

> PAWKINS is an original single-player puzzle game. The player matches tiles to push back a rising danger and rescue a bear character in an animated scene. There is no move limit or countdown.
> No account or login. No ads. No in-app purchases. The "Shop" tab uses only stars earned by playing; stars cannot be bought.
> The whole game is inside the app bundle and works in Airplane Mode. No code is downloaded.
> What is different: six worlds, each with its own rescue scene (inflating a float, shovelling sand, patching a rocket…), helper characters, wardrobe, three difficulty levels. All art, sound and code are our own; there is one app and one Bundle ID.
> Native features: haptics, native share sheet, native save storage. To see them: […steps…].
> The interface is in Russian. Main buttons: «Играть» = Play, «Меню» = Menu, «Магазин» = Shop… (attach a short video and translated screenshots).
> Analytics: PostHog (EU), only after consent; switch in Settings → […]. No tracking or advertising.
> General audience, not directed to children. Tested on: […devices, iOS versions, iPad in compatibility mode…].

- If rejected under 4.3: (1) ask which app/part is similar; (2) reply in short numbered points with a gameplay video; (3) book an App Review appointment; (4) strengthen the visible difference in the app and first two screenshots; (5) use the single appeal last, with evidence (commit history, source art code).

### Gaps
- No published success rate for appeals against *rejections* (Apple publishes only removal appeals).

## 7. Name and trademark check

### Takeaway
A free search takes an hour and should be done before submission; databases alone do not prove the name is clear.

### Cited Findings
- [Official] USPTO: a comprehensive search covers the federal database plus WIPO Global Brand Database, EUIPO/TMview, and unregistered uses, because common-law rights can exist without registration — [USPTO comprehensive clearance](https://www.uspto.gov/trademarks/search/comprehensive-clearance-search-similar-trademarks)
- [Secondary] Games are normally filed in class 9 (downloadable software) and class 41 (online gaming/entertainment) — [promise.legal](https://blog.promise.legal/startup-central/trademark-registration-game-studios-3/)
- [Official] Guideline 4.1(c) bars another developer's product name in yours; 5.2.1 bars protected material and misleading names — [Guidelines](https://developer.apple.com/app-store/review/guidelines/)

### Inferences
- Check exact, phonetic and similar spellings in both scripts (class 9, 28, 41), then the App Store, Google Play, Steam and web. Add the Russian register (Rospatent) if distributing in Russia.
- The store name must be unique in App Store Connect; create the app record early to reserve it. Have a fallback such as name + descriptor within 30 characters.

### Gaps
- The actual name was **not** searched (assignment forbids putting it into searches).

## 8. Priority list to minimise rejection

### Takeaway
Five items are blocking; the rest lower risk.

### Cited Findings
- Rules behind each item are cited in sections 1–7.

### Inferences

**Blocking before submission**
1. Analytics: consent before collection + off switch, or no analytics on iOS 1.0 (5.1.1(ii)).
2. Privacy policy and terms finished (no `[placeholders]`), live on the web and linked inside the app (5.1.1(i), 2.1).
3. Decide 13+: keep it and override the rating to 13+, or remove it from the terms and accept 4+/9+.
4. Own `PrivacyInfo.xcprivacy` and an accurate privacy label.
5. Test on a real iPhone and in iPad compatibility mode; bundle all assets, no `server.url`, no debug hooks.

**Strongly advised**

6. Show the non-generic rescue mechanic in the first two screenshots, subtitle and notes (4.3/4.1).
7. English interface, or at least a button glossary and video for the reviewer.
8. Native haptics and share sheet; consider Game Center.
9. Deselect China mainland and Vietnam. Decide on the US/age-signal question before release because of 1 January 2027.
10. Support page with real contact; DSA status; review contact phone.
11. Submit after the late-December slowdown; leave 2–4 weeks before any announced date.

### Gaps
- None of these steps guarantees approval; the 4.3 outcome in particular appears inconsistent in developer reports.
