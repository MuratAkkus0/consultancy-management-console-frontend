# AKK-706 QA report

Sweep: 40 routes × de/en/tr = 120 page loads (Playwright + Chrome, dev server with `NEXT_PUBLIC_SITE_NAME=Akkus Studio`, backend unreachable so bundled content is shown; dashboard roles use a mocked session).
Checked per load: old brand strings, placeholder/TODO text, raw i18n keys, empty pages, HTTP status, console errors, title, footer legal links.

| Route | Locale | Finding | Status |
|---|---|---|---|
| Landing, header/footer/JSON-LD/OG | all | Brand came from `landing.brand` (hard-coded "Akkus Studio") while all other surfaces used `SITE_NAME` ("Consultancy Console" when env unset) | Fixed: `landing.brand` and `landing.footer.copyright` use `{{siteName}}`; deploy workflow defaults `NEXT_PUBLIC_SITE_NAME` to "Akkus Studio" |
| `/agb` | all | Only a "supplied by the organisation" placeholder | Fixed: draft 12-section text (de/en/tr), **needs legal review** |
| `/agb`, `/impressum`, `/datenschutz` | all | Published-but-empty CMS page would override bundled text | Fixed: bundled text used when published content has no sections |
| `/impressum`, `/datenschutz` | all | Placeholder check | OK: real content already present; now covered by the same locale test as AGB |
| `/onboarding/success` | de, en | Hard-coded Turkish text | Fixed: new `onboardingSuccess` i18n section |
| `/onboarding/contract` | all | Redirects to `/onboarding/success` (intended) | OK |
| Footer legal links (all public pages) | all | `/impressum`, `/datenschutz`, `/agb` present and resolve 200 | OK |
| Auth pages (login/register/forgot/reset) | all | Title "<page> — Akkus Studio", no old brand | OK |
| Dashboard shell (admin/consultant/student, 23 routes) | all | Title and sidebar/header brand "Akkus Studio" | OK |
| `/about`, `/blog`, `/contact`, `/pricing`, `/services`, `/success-stories` | all | "Content cannot be loaded" because no backend in the QA environment | Not a bug here; re-check on staging with CMS content |
| `/nonexistent-page` | all | 404 page and 404 console line | OK (expected) |
| `/impressum`, `/datenschutz`, `/agb` | all | `<title>` has no brand suffix (e.g. "Impressum") | Open, low: cosmetic, left as is |
| Consultant dashboard routes | all | Console error "Failed to initialize advisor store" | Not reproduced as product bug: caused by the empty mock API (`{data:[]}`); needs a real-backend check |
| `/dashboard/profile` (student) | all | `languageOptions.map is not a function` with the mock API | Same cause (mock shape); real-backend check recommended |
| Production | – | Deploy not performed (not authorised by this task) | Open: build with the new workflow default to show the fix live |
