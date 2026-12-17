# Apple account, building, signing, TestFlight and submission from Windows without a Mac (checked 2026-12-17)

Labels: **[tested]** = run locally in a scratch folder on this Windows PC, 2026-12-17; **[third-party]** = not Apple/GitHub/Capacitor's own word; **[unverified]** = could not confirm. Unless dated otherwise, pages were read 2026-12-17 (mostly through a page-summarising tool; quotes are from those summaries).

## 1. Apple Developer Program: price, identity checks, enrolling without an Apple device

### Takeaway
99 USD/year; an individual's legal name is shown publicly as the seller. Web enrollment officially exists (except India) and is the first thing to try from Windows, but Apple's app-based route with ID photo needs an iPhone/iPad/recent Mac, so a borrowed iPhone is the safe backup.

### Cited Findings
- 99 USD per membership year, local currency/price varies by region; individuals need an Apple Account with two-factor authentication and legal age of majority; P.O. boxes not accepted — [Apple: Enroll](https://developer.apple.com/programs/enroll/)
- Individual: "Your name will be displayed as the seller name". Use the legal name, not a nickname, or approval is delayed — [Apple: Enroll](https://developer.apple.com/programs/enroll/)
- A sole proprietor/single-person business must also enroll as an individual and shows the personal legal name; only a recognised legal entity can show a company name — [Apple: Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)
- Organization: legal entity (no DBA/trade name), D-U-N-S number, authority to sign, work email on own domain, working website; notarised documents may be asked — [Enroll](https://developer.apple.com/programs/enroll/), [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)
- Enrollment "is available through the Apple Developer app and on the web"; India: app only; some regions unsupported (sanctions etc.) — [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)
- On the web, an individual must pay with their OWN credit card, otherwise delay and a request for a copy of government photo ID — [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)
- App route: iPhone/iPad with Touch ID/Face ID/passcode, or a Mac with T2/Apple silicon; same device for the whole process; photo of ID (passport accepted in most regions, driver's licence in some); membership then is an auto-renewing subscription — [Apple: Enrolling in the app](https://developer.apple.com/help/account/membership/enrolling-in-the-app/), [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)
- Timing: individuals can pay immediately; no confirmation within 24 hours of purchase -> contact Apple with the Enrollment ID — [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)
- Outliers: forum complaints of enrollment blocked for 2 months and longer (self-selected anecdotes, not a typical time) — [forum 841372](https://developer.apple.com/forums/thread/841372), [forum 856846](https://developer.apple.com/forums/thread/856846)
- An Apple Account can be created in a browser (account.apple.com) with email + phone — [Apple Support 108647](https://support.apple.com/en-us/108647). [third-party, undated] 2FA can use a trusted phone number by SMS/call, though setup without an Apple device may cause delays — [AppFueled](https://appfueled.com/help/apple-developer-account-without-an-apple-device)
- [third-party, 2026-10-04] A Windows-only team enrolled through the Apple Developer app on a rented AWS cloud Mac; they were not asked for ID, but warn this is not guaranteed — [Pivenor Labs](https://pivenorlabs.com/blog/apple-developer-enrollment-without-owning-a-mac)
- Free game: membership alone is enough, distribution is under the Program License Agreement. The Paid Apps Agreement is only for paid apps or In-App Purchases and is signed by the Account Holder — [Apple: agreements](https://developer.apple.com/help/app-store-connect/manage-agreements/sign-and-update-agreements/)

### Inferences
- For a free game by one person, "individual" is the sensible type; "organization" only if the user has a registered legal entity and wants the name hidden.
- What depends on the user's country (ask, do not guess): whether enrollment is supported at all; web or app-only; local price, tax and accepted payment cards; age of majority; which ID is accepted; EU trader rules matter wherever the developer lives if the game is sold in the EU; later banking/tax forms if purchases are added; mainland China has separate rules/pages.

### Gaps
- Apple gives no official typical approval time and no explicit statement that web enrollment can be completed with zero Apple devices. Its device-requirement page describes only the app route. Test by trying the web route; if it refuses or demands app verification, borrow an iPhone.

## 2. EU DSA trader status

### Takeaway
A hobby game with no ads, purchases or revenue, unrelated to a business, may be declared "not a trader", and then no contact details are published. The declaration itself is mandatory; the judgement is the developer's own.

### Cited Findings
- Factors: revenue (IAP, paid, ad-sponsored), commercial practices/advertising, VAT registration, whether made in connection with trade/business/profession. A hobbyist "with no intention of commercializing it … may not be considered a trader"; a business legal status suggests trader. "Apple can't determine whether you're a trader" — [Apple: DSA](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
- Non-trader: no contact information required; EU customers are told that EU consumer-protection rights don't apply to contracts with the developer. The status must be declared even when not distributing in the EU — [same](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
- Trader (individual): address or P.O. box, phone and email are shown on the EU product page; phone/email are verified by code and documents proving name/address are required — [same](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
- Without a status: no EU app updates (since 2024-10-16) and removal from EU stores (since 2025-02-17) — [Apple: upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)

### Inferences
- The answer probably flips to "trader" once ads or purchases are added, or if the user is a registered entrepreneur. "I plan to monetise soon" already weakens the hobby argument. A P.O. box and separate phone/email protect the home address.

### Gaps
- Not legal advice; borderline case (free now, monetised later) is not addressed by Apple.

## 3. Requirements in force and coming

### Takeaway
Today: Xcode 26+/iOS 26 SDK. From April 2027: iOS 27 SDK, i.e. Xcode 27, which needs UIScene; a fresh Capacitor 8.7.1 iOS project already has it. Build with Xcode 27 from the start.

### Cited Findings
- Since 2026-04-28: built with Xcode 26+ and iOS 26 SDK. Since 2026-09-09: minimum target iOS 13+ — [Apple: upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)
- "Starting April 2027" iOS/iPadOS apps must be built with the iOS 27 SDK or later (announced 2026-09-09; no day of month) — [Apple news](https://developer.apple.com/news/?id=k1mtkt1k)
- Xcode 27 needs the scene lifecycle in the app project. Capacitor 8.5 added it; existing projects run `npx cap migrate`; builds with Xcode 26 and already published apps keep working — [Capacitor 8.5 guide](https://capacitorjs.com/docs/v8/updating/8-5), [Ionic blog 2026-07-31](https://ionic.io/blog/capacitor-8-5-released)
- [tested] `npx cap add ios` with 8.7.1 creates `SceneDelegate.swift` and the `UIApplicationSceneManifest` entry: no migration needed. Deployment target is iOS 15.0.
- Capacitor 8: Xcode 26.0 minimum, Node 22+, Swift Package Manager default — [Capacitor 8 environment](https://capacitorjs.com/docs/v8/getting-started/environment-setup)
- Capacitor 9 is now `latest` on npm (9.0.0 2026-11-30; 9.2.0 2026-12-11), 8.7.1 is tagged `latest-8`; CLI 9 requires Node >= 24 — [tested: npm registry](https://www.npmjs.com/package/@capacitor/core?activeTab=versions). The unversioned docs now describe v9 (Xcode 27+, iOS 16+) — [Capacitor iOS docs](https://capacitorjs.com/docs/ios)

### Inferences
- Pin installs: `npm i @capacitor/ios@^8.7.1`. A plain `npm i @capacitor/ios` would pull v9 and mismatch core/android 8. Read only `/docs/v8/` pages.

### Gaps
- Forum pages with Apple staff wording on UIScene returned HTTP 429; not quoted. Whether Xcode 27 has its own higher minimum deployment target than iOS 15 was not checked; the first cloud build will show it.

## 4. What works on Windows, what needs a Mac

### Takeaway
Creating and syncing the iOS project works on Windows. Only compile/sign needs macOS, and that can be a cloud machine. All project settings can be changed as text.

### Cited Findings
- [tested, Windows 10, Node 22.21.1, Capacitor 8.7.1 with app, filesystem, preferences, share plugins] `npx cap add ios` and `npx cap sync ios` both exit 0, no CocoaPods, all four plugins written to `ios/App/CapApp-SPM/Package.swift` with forward-slash paths.
- Official docs say macOS is required for BUILDING iOS apps — [Capacitor 8 environment](https://capacitorjs.com/docs/v8/getting-started/environment-setup)
- Editable as text [tested: contents of the generated project]:
  - `ios/App/App.xcodeproj/project.pbxproj`: `MARKETING_VERSION`, `CURRENT_PROJECT_VERSION`, `PRODUCT_BUNDLE_IDENTIFIER`, `CODE_SIGN_STYLE = Automatic`, `TARGETED_DEVICE_FAMILY = "1,2"` (iPhone+iPad), no team ID set.
  - `ios/App/App/Info.plist`: template allows landscape, so a portrait game must remove landscape entries; no `ITSAppUsesNonExemptEncryption`; `armv7` device capability.
  - Icon: one file `Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`; splash images; `LaunchScreen.storyboard`.
- [tested] No shared `.xcscheme` is generated and no app-level `PrivacyInfo.xcprivacy`. In the installed packages only Capacitor core and Cordova contain privacy manifests; the app/filesystem/preferences/share plugins contain none.
- Required-reason API declarations have been mandatory since 2024-05-01 — [Apple: upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)

### Inferences
- An app-level `PrivacyInfo.xcprivacy` must be added AND registered in `project.pbxproj` (text edit or a small Ruby `xcodeproj` step on the cloud Mac). Likely reasons: UserDefaults (Preferences) and file timestamps (Filesystem) — confirm codes in the plugins' docs.
- Missing shared scheme: xcodebuild normally auto-creates scheme "App"; committing a shared scheme file is safer. [unverified]
- iPhone-only (`TARGETED_DEVICE_FAMILY = "1"`) saves iPad layouts and screenshots, but iPad users still run it in compatibility mode and review may use an iPad.
- The cloud job must run `npm ci`, `npm run build`, `npx cap sync ios` first, since `public/` and the generated config are git-ignored and SPM points into `node_modules`.

### Gaps
- No real cloud build was run (needs an account and repository changes).

## 5. Where to build: comparison

### Takeaway
GitHub Actions is the best match: the repository is public, so standard macOS runners are free, and a finished Xcode 27 image exists. Codemagic (250 free minutes/month) is the easiest fallback.

### Cited Findings
| Option | Cost / free tier | Notes |
|---|---|---|
| **GitHub Actions** | Standard runners free in public repos; private: macOS $0.062/min, Free plan includes $12/month — [GitHub billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) | `macos-26` = `macos-latest`, default Xcode 26.6, fastlane 2.242.0, Node 24 default, 22 cached, image 2026-12-07 — [image readme](https://raw.githubusercontent.com/actions/runner-images/main/images/macos/macos-26-arm64-Readme.md). Label `xcode-27` generally available since mid-October 2026, runs macOS 27 — [GitHub changelog](https://github.blog/changelog/2026-10-16-xcode-27-runner-image-generally-available/), [labels](https://github.com/actions/runner-images) |
| **Codemagic** | Individuals: 250 free macOS M2 min/month; then $0.095/min (M2), $0.114 (M4); no collaborators — [pricing](https://docs.codemagic.io/billing/pricing/) | Generates the Apple Distribution certificate in its web UI from an App Store Connect API key, fetches profiles — [signing docs](https://docs.codemagic.io/yaml-code-signing/signing-ios/) |
| **Capgo Cloud Build** | Solo $14/mo ($12 yearly) incl. 1 build hour; pay-as-you-go $5 credits, first 100 min at $0.08/min — [pricing](https://capgo.app/pricing/); 14-day trial — [docs](https://capgo.app/docs/cli/cloud-build/ios/) | Made for Capacitor, runs from Windows; can make unsigned builds and install them from Windows to an iPhone with a FREE Apple ID (7-day signature, max 3 apps) — [docs](https://capgo.app/docs/cli/cloud-build/ios/) |
| **Capawesome Cloud** | from $19/month with 200 min (vendor page, Nov 2026) — [Capawesome](https://capawesome.io/blog/alternative-to-appflow/) | Competitor comparison page: biased |
| **Bitrise** | Hobby: free, 500 min/month Linux or macOS, 1 private app, unlimited public, 90-min build limit, card verification — [pricing](https://bitrise.io/pricing) | More complex |
| **Xcode Cloud** | 25 compute hours/month included in membership — [Apple](https://developer.apple.com/xcode-cloud/) | First workflow is configured in Xcode, so in practice needs a Mac once — [get started](https://developer.apple.com/xcode-cloud/get-started/) |
| **Ionic Appflow** | Closed to new customers (Feb 2025); ends 2027-12-31 — [third-party quoting Ionic: Capawesome](https://capawesome.io/blog/alternative-to-appflow/) | Not an option. Ionic's own article returned 403 |
| **MacinCloud** | about $1/hour or from $4/day; managed about $25+/month [third-party] — [comparison](https://rentamac.io/macincloud-alternatives/) | No admin rights; Xcode 27 availability unverified |
| **Scaleway Mac mini M4** | from €0.22/hour — [Scaleway](https://scaleway.com/en/mac-mini-m4/); 24-hour minimum [third-party] — [Green Mini](https://www.greenmini.nl/compare/scaleway-alternative/), i.e. about €5.3 per rental | Full remote Mac; needs an admin-capable user |
| **Used Mac mini M1** | about $464-488 on Back Market, Oct-Nov 2026 [third-party aggregator] — [RefurbMe](https://www.refurb.me/blog/mac-mini) | Only worth it for steady iOS work |

### Inferences
- If the repo becomes private, $12/$0.062 is about 190 macOS minutes a month before paying.
- Avoid `-large`/`-xlarge` labels: they are not "standard" runners, so not free.

### Gaps
- Codemagic's current Xcode 27 image and duration of one build for this game were not measured.

## 6. Signing without a Mac, and secrets in a public repository

### Takeaway
Most predictable: make the certificate with OpenSSL on Windows, create an App Store profile in the browser, store both plus an API key as GitHub environment secrets. Apple's automatic cloud signing is simpler on paper but has reported permission errors.

### Cited Findings
- Apple's standard CSR instructions use Keychain Access on a Mac, though Apple itself documents OpenSSL for some certificate types — [Apple CSR](https://developer.apple.com/help/account/certificates/create-a-certificate-signing-request)
- [tested] Git Bash's OpenSSL 3.5.6 creates a valid RSA-2048 CSR on this PC (`MSYS_NO_PATHCONV=1` needed so `-subj` is not mangled). Uploading it to Apple was not tested.
- GitHub's official recipe: secrets `BUILD_CERTIFICATE_BASE64`, `P12_PASSWORD`, `BUILD_PROVISION_PROFILE_BASE64`, `KEYCHAIN_PASSWORD`, imported into a temporary keychain — [GitHub docs](https://docs.github.com/en/actions/how-tos/deploy/deploy-to-third-party-platforms/sign-xcode-applications)
- Cloud signing: developers report "Cloud signing permission error" with non-Admin API keys — [forum 698117](https://developer.apple.com/forums/thread/698117); and one Admin-role case needed an Apple backend fix — [forum 810658](https://developer.apple.com/forums/thread/810658)
- Capgo needs an API key with App Manager access — [Capgo](https://capgo.app/docs/cli/cloud-build/ios/). At most 3 Apple Distribution certificates — [Codemagic](https://docs.codemagic.io/yaml-code-signing/signing-ios/)
- fastlane match stores encrypted certificates in a separate PRIVATE git repo; read-only mode advised on CI; can use an API key — [fastlane match](https://docs.fastlane.tools/actions/match/)
- Secrets are not passed to workflows triggered from forks; `pull_request_target` running untrusted code is dangerous — [GitHub events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)
- Log masking of secrets is "not guaranteed"; environment secrets can require manual approval — [GitHub secrets](https://docs.github.com/en/actions/concepts/security/secrets)

### Inferences
- Rules for this public repo: run only by manual button (`workflow_dispatch`), never `pull_request_target`; protected environment limited to `main` with the user as approver; third-party actions pinned to a commit; do not publish the .ipa or logs of signing as artifacts (public repo); keep `.p12`, `.key`, `.p8` outside the project with a backup; App Manager key for uploading rather than Admin.
- `match` is overkill for one developer with one app.
- OpenSSL 3 `.p12` files may need `-legacy` to import into the macOS keychain. [unverified, common known problem]

### Gaps
- Full Windows-made certificate -> GitHub build was not run end to end.

## 7. Uploading the build

### Takeaway
Upload from the same cloud Mac job; uploading from Windows is unnecessary and awkward.

### Cited Findings
- Apple's methods: Xcode, `xcrun altool`, Transporter (macOS app), App Store Connect API (`POST /v1/buildUploads`), Xcode Cloud. The app record must exist first — [Apple: upload builds](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/)
- Command-line Transporter 4.2 supports Windows 11+ (not Windows 10), macOS, RHEL; on Windows `-assetDescription` with an AppStoreInfo.plist exported by Xcode is mandatory; works with API key — [Transporter guide](https://help.apple.com/itc/transporteruserguide/en.lproj/static.html)
- A Windows user reported "Client configuration failed" in Feb 2026, unanswered — [forum 814769](https://developer.apple.com/forums/thread/814769)

### Inferences
- This PC runs Windows 10, so official Transporter is unsupported here. The REST API is OS-independent in principle, but Apple does not document a Windows flow. `altool` or fastlane `pilot` on the runner is the way.

### Gaps
- Build-upload API details page returned 404.

## 8. TestFlight and App Review timing

### Takeaway
Internal testing is immediate after processing; friends need external testing with a one-time beta review. Plan days, not hours, for the first App Store review.

### Cited Findings
- Internal: up to 100 App Store Connect users; external: up to 10,000, by email or public link; first build goes to App Review, later ones may not need a full review; builds live 90 days — [TestFlight overview](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/)
- App Review: at least 50% under 24 h, 90% under 48 h; over 40% of unresolved issues are guideline 2.1 (completeness); support link and privacy policy link required for all apps — [Apple: App Review](https://developer.apple.com/distribute/app-review/)
- In 2026 many first apps reported waiting 8-12+ days (anecdotes) — [forum 841699](https://developer.apple.com/forums/thread/841699), [forum 841592](https://origin-devforums.apple.com/forums/thread/841592)

### Inferences
- Do not add friends as internal testers: that gives them App Store Connect access. Use external testing/public link.
- TestFlight needs an iPhone/iPad; with none, friends with iPhones are the testers.

### Gaps
- No official beta-review duration; the 30-devices-per-tester figure was not confirmed.

## 9. Testing and debugging on iPhone from Windows

### Takeaway
A real iPhone (own or borrowed) is strongly advisable. Debugging from Windows is possible but current iOS support is unconfirmed, so build good in-app error reporting and start by testing the site in iPhone Safari.

### Cited Findings
- `ios-webkit-debug-proxy`: free, Windows through scoop, needs iTunes; no statement on iOS 26/27 — [GitHub](https://github.com/google/ios-webkit-debug-proxy)
- inspect.dev (commercial): physical iPhones from Windows, Safari and WebViews; versions not stated — [inspect.dev](https://inspect.dev/)
- [tested: source of Capacitor iOS 8.7.1] WebView inspection (`isInspectable`) is controlled by `ios.webContentsDebuggingEnabled`; if unset, Capacitor falls back to its debug-build check. A TestFlight (Release) build therefore needs it set to true temporarily; switch off for the store build.
- BrowserStack App Live: real iPhones in a browser, accepts .ipa — [BrowserStack](https://www.browserstack.com/ios-app-testing); price conflicts between listings, $39/month yearly ([G2](https://www.g2.com/it/products/browserstack/pricing)) vs $49/month ([Capterra](https://www.capterra.com/p/162900/BrowserStack/pricing/)); official price not visible
- Capgo unsigned build can be installed from Windows before paying Apple (free Apple ID, 7 days) — [Capgo](https://capgo.app/docs/cli/cloud-build/ios/)

### Inferences
- A cloud runner can also boot the iOS Simulator, run the game and save screenshots/video: useful for crash checks and store screenshots, but not for sound, vibration, touch feel or true speed. Artifacts in the public repo are visible to others.

### Gaps
- No evidence found for debugging iOS 26/27 WebViews from Windows; test before paying.

## 10. Recommended path and fallback

### Takeaway
Recommended: web enrollment as an individual -> GitHub Actions (`xcode-27`) with manual signing -> TestFlight -> App Store. Minimum cash cost 99 USD/year. Fallback: Codemagic for building; borrowed iPhone (or one-day rented Mac) for enrollment.

### Cited Findings
- Sources for each step are in sections 1-9; core facts: [price/seller](https://developer.apple.com/programs/enroll/), [free public runners](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [Xcode 27 image](https://github.blog/changelog/2026-10-16-xcode-27-runner-image-generally-available/), [signing recipe](https://docs.github.com/en/actions/how-tos/deploy/deploy-to-third-party-platforms/sign-xcode-applications), [review times](https://developer.apple.com/distribute/app-review/).

### Inferences
1. User: decide individual/organization, create Apple Account with 2FA, enroll on the web with own card. Waiting: from immediate to days; rare cases weeks+. Start this first.
2. Meanwhile: add `@capacitor/ios@^8.7.1`, `cap add ios` on Windows, portrait, version, icon, splash, encryption flag, privacy manifest; check the site on any iPhone in Safari.
3. Without any Apple account: unsigned simulator build on GitHub Actions proves that the project compiles (screenshot too).
4. After approval: register the bundle ID (cannot be changed after a build is uploaded — [unverified here]), create the app record (reserves the name), DSA status, API key (the `.p8` downloads once), certificate from OpenSSL CSR, App Store profile, GitHub secrets.
5. Press the workflow button: build, sign, upload. Expect several failed first attempts over signing/validation.
6. Internal TestFlight -> external TestFlight for friends (first beta review).
7. Fill privacy, age rating, screenshots, support and privacy links; submit. Review usually 1-2 days, allow 1-2 weeks for the first app including a rejection round.
- Planning range once the account is active: about 2-4 weeks calendar to release with a friends' test; estimate, not sourced.
- Switch to Codemagic if GitHub signing is still failing after a few attempts: same API key, certificate made in its UI, 250 free minutes.

### Gaps
- Decisions only the user can give: country, legal status (private person or registered business), whether an iPhone is available, consent to legal name being public, plans for ads/purchases (affects DSA).
