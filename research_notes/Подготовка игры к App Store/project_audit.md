# App Store Review audit: «Лапкинс» (Pawkins)

Audit date: 2026-12-17. Commit: `cc341bc`. Read-only static review, plus runs of the existing `dist/` build in desktop Chrome.

- **Rules used:** the App Store Review Guidelines page, "Last Updated: October 16, 2026" (https://developer.apple.com/app-store/review/guidelines/), and all three check files of the `appstore-review` skill.
- **How the runs were done:** `dist/` was served to headless Chrome as `https://localhost/` with an iPhone user agent. All outside traffic was intercepted, so nothing reached PostHog. No source in `src/`, `public/` or `index.html` is newer than `dist/`.
- **Not tested:** real iPhone or iPad, Safari/WKWebView, any iOS build. There is no `ios/` folder yet.

## Project facts

| | |
|---|---|
| Framework | Capacitor 8 (`@capacitor/core ^8.7.1`), Phaser 4.3.0, Vite 6, TypeScript |
| Name / ID | «Лапкинс» (8 characters) / `com.pawkins.game` (`capacitor.config.json:2-3`) |
| Version | `0.1.0` (`package.json:4`); Android `versionCode 1` |
| Plugins | app, filesystem, preferences, share. `@capacitor/ios` and `@capacitor/haptics` are not installed |
| Third-party SDK | `posthog-js` 1.461.1, bundled locally, sends to the EU host |
| Features absent | login, accounts, in-app purchases, ads, push, camera/photos/location, chat, WebView browsing |
| Language | Russian only (`src/config/strings.ts`, `index.html:2`) |

## Verdict

**HIGH RISK if submitted as is**, by the skill's rule (a high-confidence CRITICAL from the top-10 list). There are 2 CRITICALs, and both are small text/UI jobs. The main decision behind them is who the game is for (W2), because it determines whether analytics can stay.

| Severity | Count |
|---|---|
| CRITICAL | 2 |
| WARNING | 7 |
| INFO | 8 |

---

## A. Real violations in the current code and content

### [CRITICAL] C1. Guideline 5.1.1(i): no privacy policy link inside the game
**Confidence:** High
**Rule:** "All apps must include a link to their privacy policy in the App Store Connect metadata field and within the app in an easily accessible manner."
**Evidence:** "not found", checked two ways:
1. `src/`: searched `privacy`, `terms.html`, `политик`, `услови`, `поддержк`, `window.open`, `location.href`. No link or button (the only `поддержк`/`почт` hits are code comments).
2. Built `dist/assets/*.js`: searched `privacy.html`, `terms.html`, `политик`. 0 hits.

The files are in the bundle (`dist/privacy.html`, `dist/terms.html`), but nothing opens them.
**Location:** natural places are the map's top row of toggles (`src/game/view/ui.ts:553`) or the pause screen.
**Fix:** add a small "О игре" panel with privacy policy, terms, support email and the analytics switch (W1). In the app, open the policy in the system browser (`@capacitor/browser`) or in an in-game panel. Do not navigate the game's WebView to `privacy.html`: the page links only to terms, PostHog and Vercel, with no way back to the game, and iOS has no Back button.

### [CRITICAL] C2. Guidelines 2.1(a), 5.1.1(i), 1.5: placeholders in the privacy policy and terms
**Confidence:** High
**Rule 2.1(a):** "placeholder text, empty websites, and other temporary content should be scrubbed before submission."
**Evidence:**
- `public/privacy.html:16`: `Разработчик: [имя разработчика]. Почта: [почта поддержки].`
- `public/privacy.html:35`: `напишите нам: [почта поддержки]`
- `public/terms.html:16`: `Разработчик: [имя разработчика]. Почта: [почта поддержки].`

Second check: `dist/privacy.html` is identical to the source, and the live page https://minty-rescue.vercel.app/privacy.html returns 200 with the same placeholders. It is already public, while the live site is built to send analytics.
**Fix:** the user supplies the legal/developer name and a support email. A Support URL with the same contact is also needed (1.5).

### [WARNING] W1. Guideline 5.1.1(ii): analytics without consent and without a way to switch it off
**Confidence:** High that the rule applies, Medium on how strictly review enforces it. That is why it is not CRITICAL.
**Rule:** "Apps that collect user or usage data must secure user consent for the collection, even if such data is considered to be anonymous… Apps must also provide the customer with an easily accessible and understandable way to withdraw consent."
**Evidence:**
- `src/game/analytics/index.ts:26`: `setTimeout(() => void analytics.connect(loadPostHog), ANALYTICS.loadDelayMs);` runs unconditionally, 3 s after launch (`src/config/analytics.ts:9`).
- `src/storage/SettingsStore.ts:6-13`: settings are only `sfx`, `music`, `vibration`, `effects`.
- In the run, `game_opened` was sent on first launch with no tap.

The guideline has a separate path for GDPR "legitimate interest", but the policy names no legal basis.
**Fix:** ask once on first launch («Помочь сделать игру лучше?», with an equal "no"), and start PostHog only after "yes". Add a permanent switch that stops sending and clears the random ID. This would also cover EU storage/consent rules.

### [WARNING] W2. Guidelines 5.1.4(a), 1.3, 2.3.8: the game looks made for children, but has third-party analytics
**Confidence:** Medium (depends on a decision the user has not made)
**Rule 5.1.4(a):** "Apps intended primarily for kids should not include third-party analytics or third-party advertising."
**Evidence:**
- `public/privacy.html:38`: `Игра рассчитана на людей от 13 лет.`
- The look says otherwise: cartoon bear, toy letters, play-mat map, plush tiles (`design-demos/store/play-1.png` to `play-6.png`).
- `src/game/analytics/postHog.ts:11` loads PostHog; a persistent identifier is sent.
- `CLAUDE.md:155` records the question as open.

**Fix, pick one:**
- **General audience (simplest):** do not choose the Kids Category. Keep "для детей/малышей" and similar out of the name, subtitle, icon, screenshots and description (2.3.8 and 5.1.4 both cover this). Keep analytics behind consent.
- **Kids Category:** remove PostHog or strip all identifiers, and put a parental gate in front of sharing and any outside link.

The "13+" sentence does not replace either choice. The App Store age rating will probably come out lower than 13+, so the policy and the listing should not contradict each other.

### [WARNING] W3. Guideline 5.1.1(i): the policy is incomplete and partly impractical
**Confidence:** High for the mismatches below
**Evidence, policy versus actual data:**

| Policy text | Reality |
|---|---|
| `privacy.html:35` "укажите модель устройства и примерное время игры — так мы сможем найти записи" | On iPhone the payload has only `$device: "iPhone"`, not the model. Records cannot be reliably found this way |
| `privacy.html:35` "удалите данные приложения или сайта" | iOS has no "clear app data"; the way is to delete the app |
| `privacy.html:20` mentions only Android backup to Google | Progress on iOS sits in UserDefaults, which can be part of an iCloud/computer backup. Add an iOS sentence |
| `privacy.html:23` "случайный номер" | Also sent: session ID, window ID, device ID (same value as the random number) and the full user agent |
| `privacy.html:35` "не дольше 12 месяцев" | Not verifiable from code; check the PostHog project's retention |

**Missing for Apple:** confirmation that third parties give "the same or equal protection of user data"; how to withdraw consent.
**Also useful:** the legal basis, and an English version for reviewers and non-Russian stores.
**Fix:** show the random ID in the "О игре" panel with a copy button, so a deletion request can be fulfilled.

### [WARNING] W4. Guideline 2.1(a): the vibration button does nothing on iPhone
**Confidence:** High
**Evidence:**
- `src/game/haptics/WebHaptics.ts:32`: `return canVibrate() ? new WebHaptics(isEnabled) : new NoopHaptics();` (iOS WebView has no `navigator.vibrate`).
- `src/game/view/ui.ts:553`: `const keys: SettingKey[] = [ 'sfx', 'music', 'vibration', 'effects' ];` always shows the button.
- `design-demos/store/play-6.png` also shows it.

**Fix:** install `@capacitor/haptics` and plug it in at `src/game/services.ts:27`, as the comment there plans. Otherwise hide the button where vibration is unsupported. Real haptics also helps with W5.

### [WARNING] W5. Guideline 4.2: risk of being seen as a "repackaged website"
**Confidence:** Medium
**Rule:** "Your app should include features, content, and UI that elevate it beyond a repackaged website."
**Evidence:** the same game is public at `https://minty-rescue.vercel.app/` (`src/config/app.ts:2`), and shared challenges send people there.
**In its favour:** it is a full game, all content is in the bundle, it starts offline, it uses native storage and the native share sheet, and it does not load the site.
**Fix:** add haptics; say in the review notes that everything is bundled and works offline. Optional later: Universal Links, Game Center.

### [WARNING] W6. Challenge links bypass the installed app
**Confidence:** High on behaviour; this is a product gap, not a clear rule violation
**Evidence:**
- `src/game/view/tabbar/SocialScreen.ts:125`: `const base = Capacitor.isNativePlatform() ? SITE_URL : …`
- `src/game/invite.ts:10` reads the challenge only from `window.location.search`. A search for `appUrlOpen` finds nothing.

**Effect:** a friend who has the app still lands on the website, with separate progress. The app itself can send a challenge but can never show «Друг бросил вызов!».
**Is the link allowed?** Nothing in the guidelines reviewed here forbids it: the site is free and sells nothing. In the Kids Category, links out would need a parental gate.
**Fix:** for 1.0, describe it honestly in the review notes. Better: Universal Links (`apple-app-site-association` on the site, the Associated Domains capability, an `appUrlOpen` handler). The address still says `minty-rescue`, not Pawkins; consider a proper domain first, since links and store URLs will be tied to it.

### [WARNING] W7. Guidelines 2.3.3, 2.3: the store pictures are for Google Play only
**Confidence:** High
**Evidence:** `design-demos/store/play-1..6.png` are 1080×1920, which is not in Apple's accepted list. `feature-1024x500.png` is a Google Play format.

| Needed (portrait) | Pixels |
|---|---|
| iPhone medium, required | 1179×2556 or 1206×2622 |
| iPhone large (one of these two classes) | 1260×2736 / 1290×2796 / 1320×2868, or 1284×2778 / 1242×2688 |
| iPad 13", only if the app supports iPad | 2064×2752 or 2048×2732 |

JPEG or PNG, no transparency. Source: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/

**Content, all six images and the banner viewed:**
- No Google or Android marks; the phone is a generic drawn frame. No prices, rankings or "№1" claims.
- `play-3.png` («6 миров. 30 нарядов!») shows only characters, not the game in use. Do not put it first. The numbers are true: 6 worlds, 30 outfits.
- `play-6.png` shows the vibration button (W4).
- For Apple, re-capture real iPhone-shaped screens rather than stretching these.

---

## B. Not violations: missing only because iOS is not added yet

- **Privacy manifest.** None of the four installed plugins ships a `PrivacyInfo.xcprivacy`, and the one in `@capacitor/ios` is empty (`NSPrivacyAccessedAPITypes` = empty array). The app needs its own:
  - UserDefaults, reason `CA92.1`: used by `@capacitor/preferences` (`Preferences.swift:19`).
  - File timestamps, probably `C617.1`: `@capacitor/filesystem` returns `ctime`/`mtime` (`IONFileStructures+Converters.swift:45-46`). Confirm the code when adding.
  - Collected data types matching section E. `NSPrivacyTracking` = false.
- **Orientation.** The Capacitor template `Info.plist` allows iPhone landscape. Android is locked to portrait (`AndroidManifest.xml`, `android:screenOrientation="portrait"`), so iOS must be restricted by hand.
- **iPad.** At 1032×1376, 1376×1032 and 375×1376 the production build filled the screen without errors, and the screens viewed (map, «Общение») were usable, with wide empty margins in landscape. Rule 2.4.1 says iPhone apps "should run on iPad whenever possible". Choosing iPad support adds the 13" screenshots and the iPad orientation requirement (ITMS-90474).
- **App icon.** The largest file is `design-demos/store/icon-512.png` (512×512, RGB, no alpha). 1024×1024 does not exist yet, but the source is vector (`index.html:10`), and `scripts/android-icons.mjs` already draws a square version on a solid `#0F4A50`. Render it at 1024, without rounded corners.
- **Purpose strings.** The code asks for no permissions. The share sheet can offer "Save Image", which needs `NSPhotoLibraryAddUsageDescription`: add it and test saving a postcard.
- **Export compliance.** Only HTTPS is used, so the usual `ITSAppUsesNonExemptEncryption = false` should apply.
- **Scripts.** There is no `ios:sync` script. `.gitignore` has no rules for `.p8`, `.p12`, `.mobileprovision`, `.ipa`.

---

## C. INFO

1. **Debug code is not reachable.** `debugSurprise` and `debugCollect` remain in the bundle as class methods, but the globals are set only in dev builds (`src/game/main.ts:49`, `Level.ts:221`, `Menu.ts:242`). In the production run `__game`, `__level`, `__audio`, `__settings` were all `undefined`.
2. **"Магазин", "Купить", "purchase" are only about earned stars.** Prices show a star, never money (`src/core/goods.ts`, `STRINGS.shop`); `terms.html:22` says stars have no cash value. Tell the reviewer in the notes that there are no in-app purchases.
3. **Version `0.1.0`** looks like a test build. Use 1.0.0 for the store (2.2 sends betas to TestFlight).
4. **Russian-only UI.** Allowed. Set Russian as the language, write review notes in English, and explain the rules briefly.
5. **Progress gating.** Shop, talents and later worlds open gradually. The reviewer may not reach them: list the unlock rules, or attach a video. Do not add a hidden reviewer mode (2.5.19).
6. **Android wording in the policy** (`privacy.html:20`). Rule 2.3.10 bans other platforms' names "in your app or metadata". If the policy is shown inside the app, use neutral wording such as "резервное копирование телефона".
7. **Test builds will pollute statistics.** `analytics/index.ts:18` blocks sending only in dev or when the address has a port. Simulator, TestFlight and reviewer sessions will send real events with `platform: ios`.
8. **Public repository.** It exposes design notes, including children-focused research (`reports/Спокойный темп и внимание детей.md`) and reference names such as Butterbear in `CLAUDE.md`. Not a review rule, but relevant if the repo stays public next to a "13+, not for kids" position.

---

## D. Already fine, with evidence

- **No remote code (2.5.2).** PostHog is the `module.slim.no-external` build, imported from the bundle, with `disable_external_dependency_loading: true` and `advanced_disable_flags: true` (`postHog.ts:11-25`). In five production runs the only outside request was `POST https://eu.i.posthog.com/e/`. No scripts, fonts or config were fetched.
- **Offline launch.** With the network cut, the game still reached the map with no page errors; only failed analytics requests were logged, and they were retried. `QueuedAnalytics.ts:26-29` switches itself off if the library fails.
- **Safe areas.** With insets of 59 px top and 34 px bottom simulated, the map, shop and «Общение» kept their controls clear. `style.css:36-37` falls back to `env(safe-area-inset-*)`, which iOS uses; `viewport-fit=cover` is set (`index.html:5`).
- **Flashes and motion.** At most 3 bright flashes per second (`src/core/comfort.ts`, `gameConfig.ts:132-138`) and a user switch for shake and flashes. The system "Reduce Motion" setting is not read; optional.
- **Sharing on iOS.** The share plugin anchors the iPad popover (`SharePlugin.swift:83-86`) and reports "Share canceled", which `share.ts:22` recognises.
- **Back button code is harmless on iOS** (`backButton.ts:24-32`): the iOS plugin source emits no `backButton` event. Screens have their own buttons.
- **Interruptions.** A level pauses on hide/blur (`Level.ts:200-202`); Phaser resumes audio from iOS's `interrupted` state.
- **Loot boxes: none.** Surprise tiles are random but never bought. Shop items are named and fixed-price.
- **No ad/tracking SDK**, so no App Tracking Transparency prompt is needed for what the code does now.
- **User-generated content: none.** Players cannot type or upload. Postcards are three fixed pictures, and a challenge carries only a level number and stars.
- **Third-party characters.** All 30 outfits were rendered and viewed. They are generic archetypes (pirate, wizard, agent, superhero and so on) with the game's own paw and mint-leaf marks; no recognisable film or game character and no third-party logos. Texts contain no brand names. This is an impression, not a legal clearance.
- **Secrets.** In tracked files and the full history (41 commits), searches for private keys, keystores, `.p8`/`.p12`, `phx_`, GitHub/AWS/Stripe tokens and passwords found nothing. Only the public `phc_` key and an empty `.env.example` exist. Android signing is read from an outside file. For iOS, keep signing keys in CI secrets only; commit author emails are public in history.

---

## E. Facts for App Store Connect forms

### Network hosts
| Host | When | What |
|---|---|---|
| `eu.i.posthog.com` | from 3 s after launch, then per event | analytics and errors |
| `minty-rescue.vercel.app` | never contacted by the app; only placed in shared links | — |

### Events and their own properties (`src/game/analytics/Analytics.ts:36-55`)
| Event | Properties |
|---|---|
| `game_opened` | level, difficulty, balance, invited |
| `level_started` | level, world, difficulty, challenge |
| `level_won` | run fields*, stars, first_time |
| `level_lost` | run fields* |
| `level_left` | run fields*, by (restart / menu) |
| `tour_finished` | tour, how, step |
| `difficulty_changed` | difficulty |
| `purchase` (stars, not money) | kind, item, price, balance |
| `tab_opened` | tab |
| `setting_changed` | setting, on |
| `challenge_shared` | level, stars, how |
| `challenge_accepted` | level, friend_stars |
| `postcard_shared` | postcard, how |
| `$exception` (max 5 per launch) | error type, message, level, stack |

\* Run fields: level, world, difficulty, challenge, seconds, moves, seconds_per_move, threat, paw_charged, paw_used, second_chance, helper_seen/used, rainbow_seen/used, leak_seen/caught, sticky_seen/caught, bully_seen/caught, lines_made, bombs_made, hints_shown.

### Added to every event by PostHog (captured from the production build)
- **Identifiers:** `distinct_id` and `$device_id` (same random value), `$session_id`, `$window_id`, `$insert_id`, event `uuid`.
- **Device:** `$os`, `$os_version`, `$device`, `$device_type`, `$browser`, `$browser_version`, `$raw_user_agent`, `$browser_language`, `$browser_language_prefix`, `$timezone`, `$timezone_offset`, screen and viewport sizes.
- **Page:** `$current_url`, `$host`, `$pathname`, `$referrer`, `$referring_domain`, `$session_entry_*`.
- **Service:** `platform`, `$lib`, `$lib_version`, timestamps, `$is_identified: false`, `$process_person_profile: false`, and technical fields.
- The IP address reaches PostHog with every request. Whether it is stored is a PostHog project setting.

### Suggested App Privacy answers (to be confirmed by the user)
| Data type | Why | Purpose |
|---|---|---|
| Identifiers: Device ID (or User ID) | persistent random ID | Analytics |
| Usage Data: Product Interaction | all game events | Analytics |
| Diagnostics: Crash Data (and Other Diagnostic Data) | `$exception` with stack | App functionality / Analytics |
| Coarse Location | only if PostHog stores IP or GeoIP data | Analytics |

- **Tracking:** No.
- **Linked to the user:** no account, name or email exists, and person profiles are off. But Apple treats data as linked unless it is de-identified, and the events share one persistent ID. "Not linked" is arguable, "linked" is the cautious answer.

### Storage on the device
- Native storage (UserDefaults on iOS): `minty.progress`, `minty.settings`, `minty.player`.
- WebView localStorage: `ph_<public key>_posthog`. sessionStorage: the same name plus `_window_id` and `_primary_window_exists`. No cookies.
- Temporary cache file when sharing a postcard: `lapkins-fine.png`, `lapkins-help.png` or `lapkins-hug.png`.

### Age-rating facts
Definitions: https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/

| Question | Fact in the game |
|---|---|
| Cartoon or Fantasy Violence | A bear is in comic danger every level: shark, lava, sand, avalanche, river, leaking rocket. No fighting or blood. If judged "infrequent", the rating is 9+; if "frequent", 13+ |
| Horror/Fear Themes | Panic face and rising threat, always comic |
| Death | Never shown or named. Losses are jokes: «Круг сдулся!», «Подкоптился!», «Засыпало!», «Плюх в реку!» (`strings.ts:314-321`) |
| Guns or weapons | None seen in the outfits |
| Unrestricted web access | No |
| User-generated content, messaging, social media | No: only the system share sheet with fixed content |
| Contests | Friendly star comparison by link, no ranking or prize |
| Gambling, simulated gambling, loot boxes | None |
| Advertising, purchases | None |
| Alcohol, profanity, sexual content, medical | None found in the texts |

---

## F. Manual checks

- [ ] Decide the audience: general or Kids Category (W2). Everything about analytics follows from it.
- [ ] Provide developer name, support email and Support URL.
- [ ] PostHog: is IP capture/GeoIP off, and what is the retention period?
- [ ] Search the App Store and trademark databases for «Лапкинс» / Pawkins (4.1(c), 5.2.1). Not done in this audit.
- [ ] Real iPhone: sound with the silent switch, sound after a call, haptics, safe areas, frame rate, heat, memory, sharing, saving a postcard.
- [ ] Progress survives closing and updating the app.
- [ ] Confirm on the final build that the privacy manifest covers all plugins; run the skill's checks again after archiving (its build-inspection script is missing locally).
- [ ] English review notes: no login, no purchases, stars are earned, works offline, how features unlock, how challenge links work.

**Skipped checks (feature absent):** login and account deletion, in-app purchases and subscriptions, ads, user content moderation, health, location, VPN, crypto, gambling, extensions, widgets, background modes, Apple Pay, MusicKit, macOS.
**Not available:** the skill's bundled guideline text and build-inspection script; the official page was used instead.
