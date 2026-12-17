# Individual developer living in Ukraine: what is specific (checked 2026-12-17)

Scope: free game, no ads or purchases now, ads later; iPhone available, no Mac. **Not legal or tax advice.**

Labels: **[official]** = Apple, the Rada, a ministry, or the State Language Commissioner; **[press]**; **[anecdote]** = a developer's own forum post; **[inference]** = my reading, no source says it outright. Law quotes marked "raw text" were copied from the zakon.rada.gov.ua print pages; Apple and press pages were mostly read through a page-summarising tool.

## 0. The three things that change the plan

1. **The Russian-only interface is a real legal problem in Ukraine.** The law requires an interface in Ukrainian and/or English or another official EU language. Russian is none of these. Add Ukrainian before release (section 3).
2. **Enrolment can stall on payment or on name spelling.** Two fresh Ukrainian cases are from December 2026. Use exactly the Latin spelling of the passport for foreign travel, pay with your own card, start first (section 1).
3. **Ads later change the status.** They make "trader" under the EU rules likely (address, phone and email become public) and create taxable income (sections 2, 5).

## 1. Apple Developer Program enrolment from Ukraine

### Supported? Yes in practice, no explicit official list
- Apple publishes no list of supported countries, only: "Enrollment may not be supported in certain regions, for example due to sanctions or other restrictions." [official] [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)
- Ukrainian individuals do enrol and get charged in 2026, so it is open [anecdote, below]. Ukraine is not named by Apple as excluded or app-only (India is the only app-only country named).

### Web or app
- Both: "available through the Apple Developer app and on the web". [official] [same page](https://developer.apple.com/help/account/membership/program-enrollment/)
- The app needs an iPhone/iPad with Touch ID, Face ID or passcode, the same device for the whole process, iCloud sign-in, two-factor authentication, up-to-date name/address/phone. [official] [Enrolling in the app](https://developer.apple.com/help/account/membership/enrolling-in-the-app/)
- In the app the membership is an auto-renewing yearly subscription; on the web you choose from the payment methods shown. [official] [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)
- [inference] With an iPhone, the app is the sensible first route: ID check and App Store payment are in one place. But do not start in both places in parallel: forum users report "Duplicate order" errors.

### Identity documents
- "We accept passports in most regions, and some regions can accept additional types of government-issued ID, like a driver's license." No per-country list. [official] [Enrolling in the app](https://developer.apple.com/help/account/membership/enrolling-in-the-app/)
- **Not verified:** whether Apple takes the Ukrainian ID card, driving licence, or Diia documents. The app shows the choices for the region. [inference] Safest: passport for foreign travel (закордонний паспорт): it has the name in Latin letters.
- For comparison only: Google Play does list for Ukraine international passport, internal passport, passport card, driving licence, residence card, plus proof of address not older than 90 days. [official, Google] [Play Console help](https://support.google.com/googleplay/android-developer/answer/15633622?hl=en&co=GENIE.CountryCode%3DUA)

### Name spelling
- Legal name only; a wrong name "will cause a delay". Apple says nothing about Cyrillic or transliteration. [official] [Identity verification](https://developer.apple.com/help/account/membership/identity-verification/)
- For an individual the public developer name is always the legal name; there is no option to change it. [official] [Set your developer name](https://developer.apple.com/help/app-store-connect/create-an-app-record/set-your-developer-name/)
- [anecdote, December 2026] A Ukrainian developer paid on 3 December; the account name did not match the Ukrainian passport because of a transliteration error; no support answer for about 13 days. Apple staff later wrote that it "appears to have been resolved". [forum 864920](https://developer.apple.com/forums/thread/864920)
- Action: before enrolling, make first name and surname in Apple Account identical, letter by letter, to the Latin lines of the passport for foreign travel. Not the spelling used in social networks, email or Git.

### Price, currency, tax, card
- 99 USD a year, "in local currency where available"; final price is shown during enrolment. [official] [Enroll](https://developer.apple.com/programs/enroll/)
- [anecdote] A Ukrainian user reports a charge of $99.00 in March 2026 ([forum 820855](https://developer.apple.com/forums/thread/820855), seen only as a search excerpt; the page itself was blocked).
- VAT: Ukraine has 20% VAT on electronic services sold by non-residents to private individuals (since 2022); Apple added it to App Store prices. [press/official] [AIN, January 2022](https://en.ain.ua/2022/01/14/apple-adds-20-vat-to-app-store-prices-in-ukraine), [PwC tax summary](https://taxsummaries.pwc.com/ukraine/corporate/other-taxes). **Not verified:** whether it is added to the membership fee. Keep about 120 USD on the card in case; the exact sum is visible before payment.
- Must be the person's own card, otherwise delay and a request for ID. [official] [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)
- [anecdote, 4-17 December 2026] Enrolling from Ukraine: status stuck on "Complete your purchase" for 13 days, several attempts, money not charged. Apple staff: contact support, responses delayed by high demand. [forum 865018](https://developer.apple.com/forums/thread/865018)
- [press, 2020, old] Ukrainian cards were not charged for months; what helped some: a card already used for App Store purchases, the same spelling of name in Apple Account and on the card, escalation to a senior adviser. [AIN, 2020-09-30](https://en.ain.ua/2020/09/30/ukrainians-unable-to-register-apple-developer-account/)
- Never buy a ready-made account: the same article describes resale and scams.

### Typical delays
- Official: no confirmation within 24 hours of purchase = contact Apple.
- [anecdote] March 2026: charged, then over two weeks with no reply; phone support not offered in Ukraine, email only ([forum 820855](https://developer.apple.com/forums/thread/820855), excerpt). May 2026 and December 2026: "Pending" or payment stuck. Similar complaints come from many countries, so this is not proven to be a Ukrainian problem; people whose enrolment went smoothly do not post.
- [inference] Plan: a few days if lucky, reserve 2-4 weeks. Save order number and case number; do not pay again before support answers.

### Occupied territories and addresses
- The licence forbids use in "U.S. embargoed countries or regions"; the developer warrants not being located there. It does not name the regions. [official, raw text, section 14.8] [Program License Agreement](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)
- In 2015 Apple terminated agreements of developers registered in Crimea under US/EU sanctions. [press] [TechCrunch 2015-01-18](https://techcrunch.com/2015/01/18/apple-crimea-developers)
- [anecdote] Kyiv resident blocked in 2022, in their opinion because of an old Donetsk address in the account ([forum 709476](https://developer.apple.com/forums/thread/709476)); in 2020 a Kramatorsk developer was activated only after proving a Kyiv address (AIN above).
- Action: the address in Apple Account must be current, on government-controlled territory, and provable (utility bill, bank statement). If the registered address is in Crimea or the Donetsk/Luhansk regions, sort this out with Apple before paying.

## 2. EU trader status (DSA) for a non-EU individual

- It applies by where the app is distributed, not where the developer lives: traders distributing in the EU must be shown with contacts; everybody must declare, "Even if you don't distribute apps in the EU, you'll still need to declare a trader status." [official] [Apple DSA page](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
- **Now (free, no ads):** Apple's example: "if you're a hobbyist and you developed your app with no intention of commercializing it, you may not be considered a trader." No contacts are published for a non-trader; EU users see a note that EU consumer law does not cover contracts with the developer.
- **Weak point:** this user already plans ads, so "no intention of commercializing" is not fully true. Apple does not address "free now, ads later" and says it cannot decide for you. [inference] "Not a trader" is defensible for an ad-free, revenue-free first release, but the status must be reconsidered at the latest in the update that adds ads.
- **With ads:** Apple lists "a paid or ad-sponsored app" among trader factors; registration as a business (in Ukraine, FOP) also "would suggest you may be a trader".
- **What becomes public for a trader-individual** on EU product pages: address or P.O. box, phone, email. Verified by codes; a document proving name and address is needed, also for a P.O. box; payment account details are asked too.
- The **legal name** is public everywhere regardless of this status.
- Options later: a separate phone number, email and P.O. box (абонентська скринька), or not distributing in the 27 EU countries.

## 3. Ukrainian language of the interface (the most important section)

### Official text
Law No. 2704-VIII of 25.04.2019, edition of **13.10.2026**. [official, raw text] [zakon.rada.gov.ua/laws/show/2704-19](https://zakon.rada.gov.ua/laws/show/2704-19)

Art. 27(1), key sentence:
> «Комп'ютерна програма з користувацьким інтерфейсом, що реалізується в Україні, повинна мати користувацький інтерфейс державною мовою та/або англійською мовою, або іншими офіційними мовами Європейського Союзу.»

Art. 27(7), mobile apps:
> «Мобільні застосунки органів державної влади, органів місцевого самоврядування, зареєстрованих в Україні медіа, а також суб'єктів господарювання, що реалізують товари і послуги в Україні, повинні мати версію користувацького інтерфейсу державною мовою.»

Art. 27(2) (Ukrainian not less than other languages) is only about programs **installed on goods** sold in Ukraine (phones, cars, appliances), not downloaded games. Art. 27(6) (Ukrainian site version loading by default) is about **websites and social pages of businesses** registered in Ukraine.

### Dates: the "July 2022" date does not concern apps
Only parts 2 and 6 were delayed: «частин другої та шостої статті 27 цього Закону, які набирають чинності через три роки» (section IX, item 1), i.e. 16 July 2022. Parts 1 and 7 are not in the list of exceptions, so they have applied since the law itself took effect, 16 July 2019.

### Does it reach a free game by a private person?
| Situation | Part 1: Ukrainian and/or English/EU language | Part 7: Ukrainian version required |
|---|---|---|
| Private person, free, no ads | Probably yes. No exception for free programs, games or individuals | Probably no: it names «суб'єкти господарювання» (business entities) that sell goods/services |
| FOP and/or ads, purchases | Yes | Likely yes |

- [inference] The argument against: «реалізується» can be read as "is sold", and nothing is sold here. The law does not define it for free downloads, and I found no clarification by the Commissioner or a court on free apps or games by individuals. Do not build the release on this argument.
- **Russian-only fails part 1 in any reading where the part applies**: Russian is not an official EU language.
- English-only would formally satisfy part 1, but not part 7.
- The Commissioner repeats both rules and does not mention games. [official] [IT and internet page](https://mova-ombudsman.gov.ua/informuvannya/derzhavna-mova-v-riznih-sferah/it-internet-tehnichna-dokumentaciya-dilovodstvo-trudovi-vidnosini), [sites and mobile apps page](https://mova-ombudsman.gov.ua/informaciya-shchodo-vikoristannya-derzhavnoyi-movi-na-veb-sajtah-ta-u-mobilnih-zastosunkah); repeated in March 2026: «мобільні застосунки повинні мати версію користувацького інтерфейсу державною мовою» [press] [Debet-Kredit](https://news.dtkt.ua/society/community/109039-internet-torgivlia-ta-reklama-lise-ukrayinskoiu-poziciia-movnogo-ombudsmena)

### Fines
- Administrative Offences Code art. 188-52 (text inserted by this same law, raw text) names violations «у користувацьких інтерфейсах комп'ютерних програм та веб-сайтів»: «накладення штрафу від двохсот до трьохсот неоподатковуваних мінімумів доходів громадян або попередження, якщо порушення вчинене вперше». With 17 UAH per minimum = **3,400-5,100 UAH or a warning**; repeated within a year 500-700 minimums = **8,500-11,900 UAH**. Same figures in the press in 2026 ([dev.ua](https://dev.ua/news/v-shkilnykh-chatakh-maiut-spilkuvatysia-ukrainskoiu-1788273116)). I could not open a current consolidated edition of the Code (the site gave an old one).
- The larger fine of 300-400 minimums (art. 57) is for art. 30, customer service by businesses; not this case.

### Enforcement in practice
- Commissioner's 2025 report: art. 27 was the most violated article, 318 cases (32.4%); 287 sanctions were under art. 27, 57.5% of 499. [official] [Annual report 2025, PDF](https://mova-ombudsman.gov.ua/storage/app/sites/14/uploaded-files/ricnii-zvit-2025.pdf). "Sanctions" include warnings. The article covers websites and programs together; the statistics do not separate apps.
- Checks often start from complaints; they can be sent online or by email.
- I found **no** published case of a fine or removal for a Russian-only game or app of an individual. Absence of a find is not proof.

### Coming change: bill No. 15412 (not adopted)
- Registered 15.07.2026; on the agenda since 01.09.2026; two committees recommended adopting it as a basis; Rada card on 17.12.2026: «Очікує розгляду». [official] [bill card](https://itd.rada.gov.ua/billInfo/Bills/CardByRn?regNum=15412&conv=9)
- Would require sellers to warn the user **before acquiring** a program that it has no Ukrainian interface; apps of state bodies, media and businesses would load in Ukrainian by default; fines up to 17,000 UAH first time, 20,400-25,500 UAH repeated. [press] [LigaZakon](https://biz.ligazakon.net/news/245248_zyavivsya-zakonoprokt-pro-posilennya-shtrafv-za-porushennya-movnogo-zakonu), [RBC-Ukraine](https://www.rbc.ua/rus/news/shtrafi-25-5-tisyach-griven-novi-vimogi-i-1784290581.html). I did not read the bill text.

### Advertising and promotion
- Art. 32(1): «Мовою реклами в Україні є державна мова.» [official, raw text] So banners, promo posts and paid promotion for Ukraine must be in Ukrainian. [inference] Store screenshots with slogans: make a Ukrainian set too.

### Apple and Google
- No Apple or Google rule was found that requires Ukrainian in the Ukrainian storefront or forbids Russian. Removals found in 2022-2026 were for sanctions and concerned companies (RT, VK, Mail.ru, Max), not the language of an interface. [press] [Kyiv Independent](https://kyivindependent.com/apple-removes-vk-other-popular-russian-apps-from-app-store)
- [inference] Separate from law, a Russian-only game from a Ukrainian author risks bad reviews and complaints in Ukraine.

### Recommendation
1. **Add Ukrainian to the game before release**, full volume, not just the menu. It removes the question under parts 1 and 7, now and when ads come.
2. Choose by phone language; in Ukraine or when the language is unknown, start in Ukrainian; keep a switch in settings.
3. Add English at the same time if affordable: it opens other countries and the store default for Ukraine is English (section 6).
4. Translate also privacy policy, terms, the statistics-consent window, store texts, and screenshots.
5. The weaker fallback is not to release in the Ukraine storefront until Ukrainian is ready. The website is a separate matter: it is already public.
- Scope in the project: strings are mostly in `src/config/strings.ts`; pictures with text and `index.html` (`lang="ru"`) must be checked too. The name needs a Ukrainian form chosen by the user.

## 4. Personal data

- In force: Law No. 2297-VI «Про захист персональних даних» (edition on the Rada site: 14.06.2025). [official, raw text] [zakon.rada.gov.ua/laws/show/2297-17](https://zakon.rada.gov.ua/laws/show/2297-17)
  - Art. 11: grounds include «згода суб'єкта персональних даних на обробку його персональних даних» and legitimate interest.
  - Art. 12(2): the person must be told at collection who the owner of the data is, what is collected, why, their rights, and who receives it.
- No special rule on cookies or analytics banners was found in it. [press] [sense.pro, 2026-11-03](https://sense.pro/blog/personal-data-ua/)
- **Bill 8153 (GDPR-like) is not in force**: first reading 20.11.2024; Rada card on 17.12.2026: «Готується на друге читання». [official] [bill card](https://itd.rada.gov.ua/billInfo/Bills/Card/40707)
- [inference] A window "Allow statistics? Yes / No", off until Yes, a switch in settings, and a policy naming the responsible person, the service, the purpose and the retention time covers the Ukrainian law and is what the stricter EU rules need anyway. For ads later: separate consent for ads, plus Apple's tracking prompt (see `app_review_rules.md`).

## 5. Income from ads later (brief; not tax advice, ask an accountant)

- **Now:** no income, so nothing to register for tax reasons.
- **Apple:** the Paid Apps Agreement is for paid apps and In-App Purchases; free apps go under the base licence. [official] [Agreements](https://developer.apple.com/help/app-store-connect/manage-agreements/sign-and-update-agreements/) Ad money comes from the ad network, not Apple, so it is not needed for ads. [inference] If trader status is declared, Apple still asks for payment account details.
- **FOP or not:** regular, profit-seeking income looks like business activity, which normally means FOP. No tax-service document about AdMob or game ads was found; the nearest analogy is YouTube:
  - As a private person: foreign income, 18% income tax + 5% military levy = 23%. [press]
  - FOP group 3: 5% single tax + 1% military levy in 2026, plus social contribution. [press] [Debet-Kredit](https://news.dtkt.ua/simple/corporate-single-tax/111576-fop-3-grupi-jep-nadaje-poslugi-cerez-inozemnu-onlain-platformu-iaki-naslidki-z-opodatkuvannia-u-2026-roci) (the social contribution is my general knowledge, not checked)
  - The tax service **changed position twice**: letter of 29.10.2025 said YouTube monetisation is not FOP income ([press](https://borgexpert.com/news/monetyzatsiia-youtube-bilshe-ne-vvazhaietsia-dokhodom-fop-podatkova-zminyla-pozytsiiu)); the consultation of 01.06.2026 No. 3168 says it is, if paid to a business account in a Ukrainian bank ([press](https://news.dtkt.ua/simple/individual-single-tax/112481-ci-moze-fop-na-jep-otrimuvati-viplati-vid-youtube-u-2026-roci-ta-iakii-potriben-kved-analiz-roziasnennia-dpsu)). Get an individual consultation for game ads.
- From 1 January 2027 there is a 10% regime for private persons' income through digital platforms. [official] [Cabinet of Ministers](https://www.kmu.gov.ua/news/novi-pravyla-opodatkuvannia-dokhodiv-cherez-tsyfrovi-platformy-shcho-vzhe-zrobleno-dlia-zapusku-z-1-sichnia-2027-roku) It is written for sellers of goods and services; whether ad-network income counts is **not stated**. Do not count on it.
- **What changes when ads arrive:** FOP question and bank account -> ad network account and its identity check -> EU trader status and public contacts -> consents and tracking prompt -> App Privacy answers, age rating, privacy policy -> Ukrainian interface clearly required (part 7).
- FOP does not change the Apple account: a sole proprietor stays "individual" and the personal name stays public. [official] [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment/)

## 6. Store page in Ukraine

- Apple supports both Ukrainian and Russian metadata. Row for Ukraine: **default language English (U.K.)**, additional: Russian, Ukrainian. [official] [App Store localizations](https://developer.apple.com/help/app-store-connect/reference/app-store-localizations/)
- The user sees the localisation matching the phone's language; if none, "the next most relevant localization is used"; elsewhere the primary language. [official] [Localize app information](https://developer.apple.com/help/app-store-connect/manage-app-information/localize-app-information/)
- So if only Russian metadata exists, everyone in Ukraine (and the world) sees a Russian page.
- [inference] Set: primary language English (U.S. or U.K.), plus Ukrainian, plus Russian. List as game languages only those really in the game.

## 7. Not verified

- Exact ID types Apple accepts in Ukraine; whether 20% VAT is added to the 99 USD; which Ukrainian banks' cards work.
- Real average approval time for Ukraine (only complaints are visible).
- Any official position on free games by individuals under art. 27; any fine for one.
- Text of bill 15412; current consolidated edition of art. 188-52.
- Full page of forum 820855 (blocked by a browser check); it was used only through search excerpts.
- Tax treatment of game ad income specifically.
- No Ukrainian-language developer write-up (DOU and similar) of a 2025-2026 enrolment was found; one DOU post of 30 July 2026 only confirms the $99 price.
