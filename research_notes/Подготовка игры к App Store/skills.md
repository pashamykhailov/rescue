# Agent Skills, CLIs and MCP servers for getting a Capacitor game through App Review

Checked 2026-12-17. Stars / last push come from the GitHub API that day; installs come from skills.sh pages that day. SKILL.md files were read as raw text (some only in their first part, see Gaps). Nothing was installed or run.

## 1. What is worth installing (ranked)

### Takeaway
Install two things now: the **full devsemih plugin** (repairs the half-installed `appstore-review` and adds a rejection-reply skill) and **`capacitor-apple-review-preflight`**. Add **`capacitor-ci-cd`** when iOS builds start, because there is no Mac, and **`asc` CLI + 2-3 of its skills** only once a paid Apple Developer account exists. Everything else is optional or should be skipped.

### Cited Findings

| # | What | When | Install command | Evidence |
|---|---|---|---|---|
| 1 | `appstore-review-skill` **as a plugin** (appstore-review, appstore-rejection, playstore-review, playstore-rejection) | now | `claude plugin marketplace add devsemih/appstore-review-skill`, then `claude plugin install appstore-review-skill@appstore-review-skill --scope local` | 117 stars, last push 2026-11-27, MIT — [GitHub](https://github.com/devsemih/appstore-review-skill); only 165 installs on [skills.sh](https://www.skills.sh/devsemih/appstore-review-skill) |
| 2 | `capacitor-apple-review-preflight` | now | `npx skills add Cap-go/capgo-skills --skill capacitor-apple-review-preflight --agent claude-code -y` | repo 80 stars, push 2026-12-16, MIT — [GitHub](https://github.com/Cap-go/capgo-skills); 1.1K installs, all three audits Pass — [skills.sh](https://www.skills.sh/cap-go/capgo-skills/capacitor-apple-review-preflight) |
| 3 | `capacitor-ci-cd` | when starting iOS builds without a Mac | `npx skills add Cap-go/capgo-skills --skill capacitor-ci-cd --agent claude-code -y` | 1.1K installs — [skills.sh](https://www.skills.sh/cap-go/capgo-skills) |
| 4 | `asc` CLI, then `asc-cli-usage`, `asc-submission-health`, `asc-metadata-sync` | after the Apple Developer account and the app record exist | CLI: `winget install --id Rorkai.ASC --exact`; each skill: `npx skills add rorkai/app-store-connect-cli-skills --skill <name> --agent claude-code -y` | CLI 8,666 stars, release 7.19.2 on 2026-12-16, MIT — [GitHub](https://github.com/rorkai/App-Store-Connect-CLI); skills 1,196 stars, push 2026-12-16, MIT, 182K installs in total — [skills.sh](https://www.skills.sh/rorkai/app-store-connect-cli-skills) |
| 5 | `metadata-optimization` (optional: name, subtitle, keywords) | when writing the listing | `npx skills add appeeky/aso-skills --skill metadata-optimization --agent claude-code -y` | 2,430 stars, push 2026-12-01, MIT — [GitHub](https://github.com/appeeky/aso-skills) |

**What each one contains**
- **#2 preflight**: text only, no script files. Has per-type checklists including `games.md` and `kids.md`, plus rule files for metadata, privacy, design, entitlements and SDK/UIScene. Contains Capacitor-specific 4.2 advice: a remote `server.url` is the strong "wrapped website" signal, and using a WebView is not in itself. Includes inline `node -e` / `find` read-only commands. `plutil` and Xcode checks need a Mac; the code audit does not — [SKILL.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-apple-review-preflight/SKILL.md), [minimum_functionality.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-apple-review-preflight/references/rules/design/minimum_functionality.md)
- Its kids checklist says: no third-party analytics except limited cases, and "For Kids" wording in metadata is reserved for the Kids Category. This touches the project's open question about PostHog and a children's audience — [kids.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-apple-review-preflight/references/guidelines/by-app-type/kids.md)
- **#3 ci-cd**: text plus a full GitHub Actions template: `macos-26` runner, `cap sync ios`, signing through an App Store Connect API key, archive, export, TestFlight upload. Needs secrets `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8_BASE64`, `APPLE_TEAM_ID` — [github-actions.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-ci-cd/references/github-actions.md), [signing-and-secrets.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-ci-cd/references/signing-and-secrets.md)
- Vendor bias in #3: lists the paid-vendor route "Capgo Cloud Build" as option 1, and the template runs the vendor's scanner `npx @capgo/capgo-sec@latest`. Both can be dropped — [SKILL.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-ci-cd/SKILL.md)
- **#4 asc**: a Windows binary exists (`asc_7.19.2_windows_amd64.exe`) — [release](https://github.com/rorkai/App-Store-Connect-CLI/releases/latest). The README still says WinGet is pending, but the package is already in the [winget-pkgs repo](https://github.com/microsoft/winget-pkgs/tree/master/manifests/r/Rorkai/ASC)
- `asc validate` reports submission blockers; `asc builds upload --ipa` uploads a ready-made IPA — [asc-submission-health](https://raw.githubusercontent.com/rorkai/app-store-connect-cli-skills/HEAD/skills/asc-submission-health/SKILL.md), [README](https://raw.githubusercontent.com/rorkai/App-Store-Connect-CLI/main/README.md)
- `asc metadata pull / validate / push --dry-run` keeps name, subtitle, keywords, description and privacy URL in local files — [asc-metadata-sync](https://raw.githubusercontent.com/rorkai/app-store-connect-cli-skills/HEAD/skills/asc-metadata-sync/SKILL.md)
- The App Privacy "nutrition label" has no full public API; `asc web privacy` automates a logged-in web session, with a manual fallback — [app-privacy.md](https://raw.githubusercontent.com/rorkai/app-store-connect-cli-skills/HEAD/skills/asc-submission-health/references/app-privacy.md)
- **#5 metadata-optimization**: text with field limits and rules. It asks for an App ID and keywords. The repo is marketing for the Appeeky API; the README says it is "powered by" that service — [SKILL.md](https://raw.githubusercontent.com/appeeky/aso-skills/HEAD/plugin/skills/metadata-optimization/SKILL.md), [README](https://github.com/appeeky/aso-skills)

**Safety**
- `asc-cli-usage` has a Snyk **Fail / HIGH** (2026-12-08): its web 2FA guidance could pass one-time codes through the model; it can also change live store data. Gen and Socket pass — [Snyk page](https://www.skills.sh/rorkai/app-store-connect-cli-skills/asc-cli-usage/security/snyk). `asc-submission-health`: Snyk Warn — [skills.sh](https://www.skills.sh/rorkai/app-store-connect-cli-skills/asc-submission-health)
- `asc` sends usage telemetry by default (no credentials or app IDs, per its README); switch off with `asc telemetry disable` or `DO_NOT_TRACK=1` — [README](https://raw.githubusercontent.com/rorkai/App-Store-Connect-CLI/main/README.md)

### Inferences
- #1 and #2 overlap but complement each other: #1 quotes the actual guideline text and re-checks critical findings; #2 knows Capacitor and has game and kids checklists.
- Safe use of `asc`: API key only, the `.p8` file outside the repo (the repo is public), no `asc web auth` with an Apple ID, answer App Privacy by hand, and require a human yes before anything with `--confirm`.
- #5 is a convenience; the already installed `capacitor-app-store` lists the same field limits.

### Gaps
- None of these tools was run, so their quality is judged from their text only.
- Not verified that `asc builds upload` works end-to-end from Windows.

## 2. The broken `appstore-review` install

### Takeaway
Upstream does ship the missing `references/` and `scripts/`, at repo root, outside the skill folder; `npx skills add` copied only the skill folder. Installing as a plugin fixes it. The skill's own checks work on Windows; the binary-inspection script should run in Git Bash but with much weaker checks.

### Cited Findings
- The upstream tree has `references/appstore/` (guideline text by section, plus INDEX), `references/playstore/`, `scripts/inspect-ios-build.sh`, `scripts/inspect-android-build.sh` and four skills — [repo](https://github.com/devsemih/appstore-review-skill)
- The skill calls `../../references/appstore/INDEX.md` the "source of truth for rule wording" — [SKILL.md](https://raw.githubusercontent.com/devsemih/appstore-review-skill/main/skills/appstore-review/SKILL.md). Local check: the project copy has only `SKILL.md` and `checks/`, and is identical to current upstream, so the version is fine and only the files are missing. `playstore-review` uses the same `../../` paths and has the same problem.
- README recommends the plugin route; a git clone into `~/.claude/skills/` is the alternative — [README](https://github.com/devsemih/appstore-review-skill#installation)
- Plugin scopes: `--scope local` enables it in this repo for this user only; default is user scope — [Claude Code docs](https://code.claude.com/docs/en/discover-plugins)
- Guidelines version is the 2026-10-16 revision; v2.0.0 is dated 2026-11-11 and added the rejection skills, `--build` and `--fix` — [CHANGELOG](https://github.com/devsemih/appstore-review-skill/blob/main/CHANGELOG.md)
- `appstore-rejection` takes Apple's message, finds the cause in the code, proposes a fix and drafts the Resolution Center reply; it must not edit files until the user confirms — [SKILL.md](https://raw.githubusercontent.com/devsemih/appstore-review-skill/main/skills/appstore-rejection/SKILL.md)
- `inspect-ios-build.sh` inspects a built `.ipa/.xcarchive/.app` for missing privacy declarations (ITMS-91053/91061), missing purpose strings (90683), old SDK, debug entitlements and insecure network settings. Its header states no network access, nothing installed, input never modified — [script](https://raw.githubusercontent.com/devsemih/appstore-review-skill/main/scripts/inspect-ios-build.sh)
- It requires `unzip` for an IPA; `jq` plus `plutil`/`python3`, `nm`, `strings`, `codesign` are optional with fallbacks (same script). Local check in this machine's Git Bash: `unzip` present; `jq`, `nm`, `strings` absent; `python3` is only the Microsoft Store stub.

### Inferences
- On this PC the script should run but skip structured parsing, so several plist checks (SDK version, purpose-string quality, iPad orientations) would not happen. The best place to run it is the macOS CI runner, right after the IPA is exported.
- The plugin entry's source is `./` (the whole repo), so `references/` and `scripts/` come along and the `../../` paths resolve. This follows from the manifest and README; it was not tested.
- After the plugin works, remove the two old copies (`.claude/skills/appstore-review`, `playstore-review`) to avoid duplicates. This is one small plugin with four skills, not a mega-collection, but it does deviate from the `npx skills add` one-at-a-time habit, so the user should agree.
- Avoid copying the folders by hand into `.claude/references` and `.claude/scripts`: the paths would resolve, but those folders are not git-ignored here and would land in a public repo.

### Gaps
- No published accuracy numbers: the README "Accuracy" section has only an empty results placeholder.

## 3. Other skills in Cap-go/capgo-skills

### Takeaway
All the skills named in the brief exist. Beyond the two recommended above, none is needed now; the `capgo-*` ones mainly serve Capgo's paid cloud.

### Cited Findings
Repo README states the skills are maintained by Capgo, which sells cloud builds, store publishing and live updates — [README](https://github.com/Cap-go/capgo-skills). Installs from [skills.sh](https://www.skills.sh/cap-go/capgo-skills).

| Skill | Installs | What it gives | Verdict |
|---|---|---|---|
| `capacitor-app-store` (installed) | 1.4K | Submission steps, limits, screenshot sizes | Keep; local copy identical to upstream |
| `capacitor-uiscene-migration` | 197 | Moves 8.0-8.4 iOS projects to the scene lifecycle that Xcode 27 requires — [SKILL.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-uiscene-migration/SKILL.md) | Skip for now |
| `capgo-native-builds` | 863 | Builds through Capgo Cloud Build; signing credentials are uploaded for each build; the CLI calls it "limited beta" — [SKILL.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capgo-native-builds/SKILL.md) | Vendor service; only if GitHub Actions fails |
| `safe-area-handling` | 1.6K | Notch and system-bar fixes, including Android WebView <140 vs >=140 — [SKILL.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/safe-area-handling/SKILL.md) | Maybe; relevant to the known Android WebView 140+ issue |
| `capacitor-splash-screen` | 1.3K | Launch screen and icon assets — [SKILL.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-splash-screen/SKILL.md) | Later, if the splash misbehaves |
| `capacitor-testing` | 1.5K | Unit, e2e and device test references | Skip; project has its own smoke test |
| `capacitor-ios-resizability` | not checked | iPad windowing audit; has one read-only scan script — [SKILL.md](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-ios-resizability/SKILL.md) | Only if the game ships on iPad |

### Inferences
- The project is on Capacitor `^8.7.1` and has no `ios/` folder. Capacitor 8.5+ templates already include the scene lifecycle, so a fresh `cap add ios` should not need the migration skill.

### Gaps
- Capgo Cloud Build pricing was not checked.

## 4. Automation, screenshots, ASO, privacy, icons: what else exists and what to skip

### Takeaway
No official Anthropic skill covers the App Store, and one search found no official Apple App Store Connect MCP server. Most alternatives duplicate the shortlist, need a Mac, or push a service.

### Cited Findings
**Skip**
- `truongduy2611/app-store-preflight-skills` (1,447 stars, push 2026-10-17, MIT): good and text-only, but it is the source that Capgo's preflight adapts; it targets Xcode projects and expects `asc` — [repo](https://github.com/truongduy2611/app-store-preflight-skills), [Capgo credit](https://raw.githubusercontent.com/Cap-go/capgo-skills/HEAD/skills/capacitor-apple-review-preflight/SKILL.md). Unlike the Capgo copy, it has separate rules for hidden features (2.5.19) and review notes.
- `RevylAI/greenlight` (2,514 stars, push 2026-08-05, MIT): offline scanner CLI, but its release has macOS and Linux binaries only, its code rules target Swift/ObjC/React Native/Expo, and the `verify` tier uses the Revyl service — [README](https://github.com/RevylAI/greenlight), [release](https://github.com/RevylAI/greenlight/releases/latest)
- `dpearson2699/swift-ios-skills` (1,362 stars): Swift-focused, under the PolyForm Perimeter licence, which is not a standard open-source licence — [LICENSE](https://raw.githubusercontent.com/dpearson2699/swift-ios-skills/HEAD/LICENSE)
- `ElxMaj/app-store-review-skill`: 3 stars — [repo](https://github.com/ElxMaj/app-store-review-skill)
- `github/awesome-copilot` `apple-appstore-reviewer`: a generic reviewer prompt without bundled guideline text — [SKILL.md](https://raw.githubusercontent.com/github/awesome-copilot/HEAD/skills/apple-appstore-reviewer/SKILL.md)
- `tddworks/asc-cli-skills` (5 stars): for a different `asc` tool with the same name; do not mix them — [repo](https://github.com/tddworks/asc-cli-skills)
- `asc-xcode-build`, `asc-shots-pipeline`, `asc-screenshot-resize`, `asc-notarization`: need Xcode, the simulator or macOS `sips` — [README](https://github.com/rorkai/app-store-connect-cli-skills)
- `adamlyttleapps/claude-skill-aso-appstore-screenshots` (1,866 stars, last push 2026-03-30): generates screenshots with an AI image model (Nano Banana Pro) — [SKILL.md](https://raw.githubusercontent.com/adamlyttleapps/claude-skill-aso-appstore-screenshots/HEAD/SKILL.md)
- App Store Connect MCP servers are community projects, some very large: `zelentsov-dev/asc-mcp` (95 stars, 502 tools), `erayendes/app-store-connect-mcp` (76 stars, 786 tools), `JoshuaRileyDev/app-store-connect-mcp-server` (331 stars, last push 2025-09-02), `blitzdotdev/blitz-mac` (1,771 stars, Mac only) — [GitHub search](https://github.com/search?q=app-store-connect+mcp&type=repositories&s=stars)
- `anthropics/skills`: 19 skills, none about app stores — [repo](https://github.com/anthropics/skills/tree/main/skills)

**Optional**
- `ParthJadhav/app-store-screenshots` (8,315 stars, push 2026-12-17, MIT): copies a Next.js editor into a folder and exports PNGs at every Apple and Google size; needs Node 20.9+, no Mac. `npx skills add ParthJadhav/app-store-screenshots --skill app-store-screenshots --agent claude-code -y` — [SKILL.md](https://raw.githubusercontent.com/ParthJadhav/app-store-screenshots/HEAD/skills/app-store-screenshots/SKILL.md)
- `rshankras/claude-code-apple-skills` (952 stars, push 2026-12-06, MIT): `legal/privacy-policy` drafts policies and maps them to Apple's label, but its data-collection checks look mostly for Swift APIs; `security/privacy-manifests` explains the manifest format — [privacy-policy](https://raw.githubusercontent.com/rshankras/claude-code-apple-skills/HEAD/skills/legal/privacy-policy/SKILL.md), [privacy-manifests](https://raw.githubusercontent.com/rshankras/claude-code-apple-skills/HEAD/skills/security/privacy-manifests/SKILL.md)
- fastlane (42,661 stars, push 2026-12-14, MIT): mature; docs list Windows among Ruby install routes but also say it "requires Xcode 16 or newer" — [setup docs](https://docs.fastlane.tools/getting-started/ios/setup/). Its repo has no App Store skill.

### Inferences
- Screenshots: the project already has its own store-art renderer (`design-demos/store-src/render.mjs`) and an approved design, so adding Apple sizes there is simpler than a new Next.js editor.
- fastlane is unnecessary at first: the `capacitor-ci-cd` template builds and uploads without it.
- App icon: no extra skill needed; the installed `capacitor-app-store` covers generation with `@capacitor/assets`.
- Privacy policy: drafts already exist in `public/`; checking them against the App Privacy form is more useful than a generator skill.

### Gaps
- "No official Apple MCP server" rests on a single web search, not on Apple documentation.
- Many SKILL.md files were read only in their first part (the asc, rshankras, ParthJadhav, adamlyttle and appeeky ones), and the two `asc` screenshot/build skills were judged from the repo README. `tddworks`, `ElxMaj`, `dpearson2699` and the MCP servers were judged from metadata, file lists or descriptions.
