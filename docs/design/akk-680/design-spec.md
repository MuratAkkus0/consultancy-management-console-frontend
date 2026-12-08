# AKK-680 / AKK-681 — Left-sidebar dashboard shell + overview pages (design-spec)

Product: Consultancy Management console (`consultancy-management-console-frontend`)
Base: `master` @ `216ec63` (AKK-459 merged) · Design branch: `design/akk-680-sidebar-dashboard`
Mockup: `docs/design/akk-680/mockup.html` (self-contained, synthetic data; open in a browser)
Screenshots: `docs/design/akk-680/screenshots/*.png` (1440 / 1024 / 900 / 390)
Implementation: Loom · Review: Probe · Independent verification: Axiom

Mockup query params: `?role=admin|consultant|student|student-waiting`, `&state=ready|loading|empty|error`,
`&collapsed=1` (desktop rail), `&drawer=1` (open the drawer below 1024 px), `&controls=0` (hide the mockup toolbar).
The toolbar in the bottom-right corner is only part of the mockup. Do not ship it.

---

## 1. Goals and non-goals

**Goals.** Replace the top-bar shell with a fixed left sidebar. The result should be calm and professional: neutral content surfaces, the petrol brand used only on the sidebar and the primary accent, and a clear hierarchy. Each role gets an overview page with a KPI row and work lists.

**Must not change:** routes and URLs, role detection and the role-to-menu mapping (`app/dashboard/_component/Sidebar.tsx`), auth, logout behaviour (`resetSocket` → `detachPushSubscriptionOnLogout` → `signOut` → `/`), the `useContentAccess` gate for Site Content, the "student without consultant" gate, `DashboardGuard`, the message-page full-screen behaviour on mobile (`[data-message-page]`), and existing i18n keys. **No new dependencies.** Use only Tailwind v4, `lucide-react` and `recharts`, which are already installed.

**Non-goals:** dark mode, a new search backend, and a new notifications backend.

## 2. Files affected (guidance for Loom)

| File | Change |
|---|---|
| `app/dashboard/layout.tsx` | Shell grid: `<DashboardSidebar/>`, then a content column containing `<DashboardHeader/>` and `<main id="main">`. Add a skip link. |
| `app/dashboard/_component/Sidebar.tsx` | Rewrite as a vertical sidebar. Keep the menu arrays, gates and logout handler, and add `group` to each item. |
| `app/dashboard/_component/DashboardHeader.tsx` | **New.** Contains the menu trigger, breadcrumb, search slot, notifications and user menu. |
| `app/dashboard/_component/nav.ts` | **New (optional).** Shared nav model, so the header breadcrumb and the sidebar use the same data. |
| `app/dashboard/_component/{StatTile,Panel,StatusPill,EmptyState,Skeleton,ErrorBanner}.tsx` | New or updated presentational primitives (§7). Keep `EmptyState`'s current `message` prop working. |
| `app/dashboard/page.tsx`, `admin/page.tsx`, `danisman/page.tsx` | Overview layouts (§8). Data fetching stays where it is. |
| `app/globals.css` | Add the tokens in §3. Replace `.dashboard-shell`, `.dashboard-navigation` and `.dashboard-navigation-links` (around lines 1815–1840) with the new sidebar rules. Keep the focus-visible rules. |
| `i18n/locales/{tr,en,de}.json` | Add only the new keys in §9. Do not rename or remove any key. |
| `e2e/redesign.spec.ts` | Must still pass unchanged. Extend it with the checks in §11. |

## 3. Tokens (extend `@theme` in `app/globals.css`)

The existing tokens stay as they are (`--color-primary #0f766e`, `--color-primary-dark #115e59`, `--color-primary-light #ccfbf1`, `--color-primary-soft #f0fdfa`, `--color-ink #1f2937`, `--color-muted #4b5563`, `--color-line #e5e7eb`, `--color-surface #fff`). Add:

```css
@theme {
  /* app canvas & lines */
  --color-canvas-app: #f5f7f6;      /* dashboard background (replaces #f1f5f2) */
  --color-line-strong: #d1d5db;     /* input borders, hover borders */
  --color-muted-2: #6b7280;         /* placeholder / tertiary text; 4.83:1 on white */

  /* sidebar */
  --color-sidebar: #0f2a26;
  --color-sidebar-raised: #1b3d37;  /* active item, avatar, badge */
  --color-sidebar-text: #d6e4e1;    /* 11.6:1 on sidebar */
  --color-sidebar-muted: #8fb3ab;   /* section labels, role line; 6.7:1 */
  --color-sidebar-accent: #5eead4;  /* active indicator + active icon; 10.3:1 */
  --color-sidebar-focus: #99f6e4;   /* focus ring inside sidebar */

  /* status tones (bg / fg); every pair is AA for 12px+ text */
  --color-success-bg: #ecfdf5; --color-success-fg: #047857;  /* 5.21:1 */
  --color-warning-bg: #fffbeb; --color-warning-fg: #b45309;  /* 4.84:1 */
  --color-danger-bg:  #fef2f2; --color-danger-fg:  #b91c1c;  /* 5.91:1 */
  --color-info-bg:    #eff6ff; --color-info-fg:    #1d4ed8;  /* 6.16:1 */
  --color-neutral-bg: #f3f4f6; --color-neutral-fg: #374151;  /* 9.37:1 */

  /* charts (validated: CVD ΔE 12.5, ≥3:1 vs surface) */
  --color-chart-paid: #0d9488;
  --color-chart-pending: #d97706;

  --radius-panel: 0.75rem;   /* 12px: cards, panels, KPI tiles */
  --radius-control: 0.5rem;  /* 8px: buttons, inputs, nav items */
  --shadow-panel: 0 1px 2px 0 rgb(0 0 0 / 0.05);
}
:root { --sidebar-w: 256px; --sidebar-rail-w: 72px; --header-h: 64px; }
```

Rules:
- `--color-subtle (#9ca3af)` is only for decoration such as dividers and disabled icons. **It must never be used for text**, because it is 2.54:1 on white.
- The existing `--color-success/warning/danger` hues (`#10b981`, `#f59e0b`, `#ef4444`) fail as text on white. Use them only for dots and fills, and always next to a label.
- Status is never shown by colour alone. Every pill has a text label, and warning or danger pills also carry an icon.
- The dashboard uses one accent only: primary teal. Drop the rainbow KPI accents (`bg-blue-500`, `bg-purple-500`, `bg-rose-500` …). Every KPI icon uses `primary-soft` / `primary`.

**Typography** (Geist, already loaded). Use only weights 400, 500 and 600. Remove `font-bold` (700) from the dashboard.

| Role | Size / line-height | Weight |
|---|---|---|
| Page title `h1` | 24/32 (20/28 below 768) | 600, tracking −0.01em |
| Panel title `h2` | 16/24 | 600 |
| KPI value | 28/36 (24/32 below 768), `tabular-nums` | 600 |
| Body / nav item / table cell | 14/20 | 400 (nav and names 500) |
| Secondary / meta | 13/18 `text-muted` | 400 |
| Section label (sidebar) | 11/16, uppercase, tracking 0.06em | 600 |
| Caption / pill | 12/16 | 500 |

**Spacing.** Use a 4/8 px rhythm. Content padding is 16 px below 768, 24 px from 768 to 1279, and 32 px at 1280 and above. The gap between sections is 24 px (16 px below 768). Panel padding is 20 px horizontally (16 px below 768). The KPI grid gap is 16 px (12 px below 768).

## 4. Layout and responsive behaviour

```
≥1024  ┌────────────┬───────────────────────────────────────────┐
       │  SIDEBAR   │ HEADER 64px (sticky, white/92 + blur)      │
       │  256px     ├───────────────────────────────────────────┤
       │  sticky,   │ main#main  max-w 1440px, centered          │
       │  100vh     │   page head · KPI row · panels             │
       └────────────┴───────────────────────────────────────────┘
```

| Breakpoint | Sidebar | Header |
|---|---|---|
| **≥1024 (lg)** | Fixed and sticky, 256 px. The user can collapse it to a **72 px icon rail** with the "Daralt / Genişlet" button above the user block. The choice is stored in `localStorage["cm.sidebar.collapsed"]` and read after mount, so SSR does not cause a hydration mismatch (default is expanded). | Breadcrumb, then search (320 px), bell, and user menu with name and role. |
| **768–1023 (md)** | Always shown as the 72 px icon rail; the collapse button is hidden. The hamburger opens the full 288 px sidebar as an overlay drawer over the rail, with a scrim. | Hamburger, breadcrumb, search (shrinks to 32vw), bell, and avatar only. |
| **<768** | Hidden off-canvas. The drawer is 288 px (max 85vw) and slides in from the left, with a scrim of `rgb(15 23 42 / .5)`. | Hamburger, brand name, search icon button, bell, avatar. No breadcrumb, because the page `h1` gives the context. |

Implementation notes:
- Grid: `grid-template-columns: var(--sidebar-w) minmax(0,1fr)`. Fill the sidebar column background so it reaches the full page height: `linear-gradient(to right, var(--color-sidebar) var(--sidebar-w), transparent 0)` on the shell, or make the aside `sticky top-0 h-dvh`.
- The width animates over 200 ms `cubic-bezier(.4,0,.2,1)` and the drawer transform over 250 ms. Under `prefers-reduced-motion: reduce`, all transitions and the skeleton shimmer stop.
- The `md` and `lg` thresholds use the Tailwind defaults (768 / 1024). Close the drawer when the viewport crosses up to ≥1024 (`matchMedia`). This replaces the current resize listener.
- On message pages (`/dashboard/messages`, `/dashboard/danisman-mesajlar`) below 768, the current behaviour stays: the hamburger is not rendered there, and `[data-message-page]` remains full-screen.
- Content column: `min-w-0`. **No horizontal page scroll** at any width from 360 px up. Wide tables scroll inside their panel (`overflow-x:auto`) or collapse into stacked rows (§7.5).

### 4.4 Drawer and keyboard behaviour
- The trigger is `<button aria-controls="dashboard-navigation" aria-expanded="false|true" aria-label={t('sidebar.openMenu')}>`. It is 44×44, sits in the header, and is visible below 1024. **The selector `button[aria-controls="dashboard-navigation"]` must keep working**, because e2e depends on it.
- The sidebar root is `<aside id="dashboard-navigation">`. While it is open as a drawer it also gets `role="dialog" aria-modal="true" aria-label`.
- On open: lock body scroll, move focus to the drawer close button, and trap Tab / Shift+Tab inside the drawer.
- Close happens on Esc, a scrim click, the close button, or choosing a nav link. On close, focus returns to the trigger.
- Rail mode: labels stay in the DOM visually hidden (sr-only), so every link keeps its accessible name. A tooltip with the label appears to the right on hover **and on keyboard focus**. Group labels become 1 px dividers. Badges become an 8 px accent dot, and the count stays available as sr-only text.

## 5. Sidebar anatomy

From top to bottom (mockup: `aside.sidebar`):
1. **Brand row**, 64 px tall with a bottom border: a 32 px logo square (`bg-primary`, white initials), then `SITE_NAME` (15/600, white, truncated), linking to `/`. In drawer mode the row also has a 44 px close button (X).
2. **`<nav aria-label={t('sidebar.mainNav')}>`**. Its groups are listed in §5.1. Each group has a label (`<span id>`), followed by a `<ul aria-labelledby>` of links.
   - Item: `min-h-11` (44 px), `px-3`, `rounded-[--radius-control]`, `gap-3`, 18 px icon, 14/500 label, text `--color-sidebar-text`.
   - Hover: `bg-white/6`, text white.
   - **Active** (`aria-current="page"`): `bg-sidebar-raised`, white text, icon in `--color-sidebar-accent`, plus a 3 px accent bar on the left edge (inset 10 px from top and bottom). The active rule is the same as today: `pathname === href || (href !== '/dashboard' && pathname.startsWith(href + '/'))`. For the admin and advisor dashboard roots (`/dashboard/admin`, `/dashboard/danisman`), use **exact match only**, so the admin "Gösterge Paneli" item is not active on `/dashboard/admin/courses`. Exactly one item is active at a time.
   - Focus: a 2 px `--color-sidebar-focus` outline with a 2 px offset.
   - **Badge** (optional count): a pill with min-width 22 px and height 20 px, `bg-sidebar-raised` with `text-primary-light`, 12/600, tabular. Render it only when the count is above 0, and cap the display at `99+`. The visible number is `aria-hidden`; an sr-only suffix provides the meaning, e.g. ", 3 okunmamış".
3. **Collapse row** (≥1024 only): a nav-style button with the `PanelLeftClose` / `PanelLeftOpen` icon and the label "Daralt" or "Genişlet", using `aria-pressed`.
4. **User block**, with a top border: a 36 px avatar (initials, `bg-sidebar-raised`, `text-primary-light`), the name (14/500, white, truncated) and the role label (12, `--color-sidebar-muted`). Next to it is a 44 px **logout icon button** with `aria-label={t('sidebar.logout')}`. The `data-dashboard-logout` attribute stays on it.

Loading (`isPending`): show 6 skeleton rows in the nav, not a spinner. Student without a consultant: keep the current behaviour (no menu, only the waiting message), styled as a `bg-sidebar-raised` note with `role="status"`. The hard-coded text moves to the i18n key `sidebar.waitingForAdvisor`, keeping the same Turkish copy.

The student "quick tip" widget moves out of the sidebar and onto the student overview as a tip card. It reuses the existing `dashboard.quickTip` and `dashboard.quickTipText` keys.

### 5.1 Navigation per role (routes and label keys unchanged; only grouping is new)

**Admin** (`role === "admin"`):
| Group (`sidebar.groups.*`) | Items: key → href |
|---|---|
| overview — "Genel" | dashboard → `/dashboard/admin` |
| clients — "Müşteriler ve Dosyalar" | adminStudents → `/dashboard/admin/ogrenciler` (badge: `unassignedStudents`) · adminApplications → `/dashboard/admin/basvurular` (badge: `pendingApplications`) · adminAdvisors → `/dashboard/admin/danismanlar` · kurslarim → `/dashboard/admin/courses` |
| scheduling — "Planlama" | adminAppointments → `/dashboard/admin/randevular` |
| finance — "Finans" | adminPayments → `/dashboard/admin/payments` · kassenbuch → `/dashboard/admin/kassenbuch` · rechnung → `/dashboard/admin/rechnung` |
| content — "İçerik" | siteContent → `/dashboard/site-content` |
| account — "Hesap" | profilim → `/dashboard/profile` |

**Consultant** (`role === "consultant"`):
| Group | Items |
|---|---|
| overview | dashboard → `/dashboard/danisman` |
| clients | advisorStudents → `/dashboard/danisman-ogrenciler` · advisorApplications → `/dashboard/basvurular` (badge: `pendingApplications`) · kurslarim → `/dashboard/advisor-courses` |
| scheduling — "Planlama ve İletişim" (`groups.schedulingComms`) | advisorAppointments → `/dashboard/danisman-randevular` · advisorMessages → `/dashboard/danisman-mesajlar` (badge: `unreadMessages`) |
| content | siteContent → `/dashboard/site-content`, **only when `contentAccess.status === "allowed"`**. When the item is missing, the whole group is omitted. |
| account | profilim → `/dashboard/profile` |

**Student** (any other role, as today):
| Group | Items |
|---|---|
| overview | dashboard → `/dashboard` |
| myCase — "Dosyam" | basvurularim → `/dashboard/applications` · belgelerim → `/dashboard/documents` (badge: missing documents) · kurslarim → `/dashboard/courses` |
| schedulingComms | randevularim → `/dashboard/appointments` · mesajlarim → `/dashboard/messages` |
| finance | odemelerim → `/dashboard/payments` (badge: pending payments) |
| account | profilim → `/dashboard/profile` |

Badge data comes only from sources that already exist: `getAdminStats()`, `getAdvisorStats()`, and the student overview's existing calls. If a count is not available for a role, show no badge, and **never show a placeholder number**. The labels "Randevular" and "Rechnung" are currently hard-coded in admin. Keep them as they are, or move them to new keys with the same values; that is optional.

## 6. Header (content area)

`<header>` is sticky at top 0, 64 px tall, `bg-white/92 backdrop-blur`, with a bottom border in `--color-line` and `z-30`. From left to right:
1. Menu trigger (below 1024), see §4.4.
2. Brand name (below 768 only).
3. **Breadcrumb**, `<nav aria-label="Breadcrumb"><ol>`: the group label, then the current page label with `aria-current="page"` (14 px; the current item is ink/500 and the others are muted, separated by "/"). It is derived from the same nav model, so no new strings are needed. For pages with a detail level (e.g. `/dashboard/admin/ogrenciler/[id]`), the second crumb links to the list and the third crumb is plain "Detay" (new key `sidebar.detail`).
4. **Search slot** (`role="search"`): an input 40 px tall and 320 px wide with a visible-on-focus label (`sr-only` label plus placeholder), a search icon and a ⌘K hint. The slot is a component with a `enabled` prop that is **false by default**. Until a search feature exists it renders nothing, so there is no dead UI. Turning it on needs no layout change. Below 768 it becomes a 44 px icon button.
5. **Notifications**: a 44 px bell button with `aria-label` that includes the unread count. Show the dot only when the count is above 0. The data source is the unread messages count (advisor: `stats.unreadMessages`; student: existing conversations unread if available). Clicking it navigates to the role's messages route. For admins, where no source exists, the bell is not rendered.
6. **User menu**: a button (avatar, plus name and role at ≥1024, plus a chevron) with `aria-haspopup="menu"` and `aria-expanded`. The popover menu has two items: Profilim (`/dashboard/profile`) and Çıkış Yap (the same logout handler, also marked `data-dashboard-logout`). The menu closes on Esc, on an outside click, or after an item is chosen. On open, focus moves to the first item.

A **skip link** ("İçeriğe geç", key `sidebar.skipToContent`) is the first focusable element and targets `main#main` (`tabindex="-1"`).

## 7. Components

### 7.1 Page head
`h1` (one per page) with a subtitle (13–14 px, muted: the greeting and the localized date). An optional primary action sits on the right. Below 768 the action is full width. `PageHelp` stays next to the `h1`.

### 7.2 StatTile (KPI)
Built as an `<a>` to the related list, or a `<div>` if it has no link. Styling: white surface, 1 px `--color-line` border, radius 12, 20 px padding (16 px below 768), min-height 132 px, `shadow-panel`. Hover changes the border to `line-strong` and adds a small shadow.
- Row 1: the label (13/500, muted), then a 32 px icon square (`bg-primary-soft text-primary`, 16 px icon, `aria-hidden`). The icon is hidden below 480.
- Row 2: the value (28/600, tabular).
- Row 3: meta (13, muted), optionally with a StatusPill such as "+12" (success) or "İşlem gerekli" (warning with an icon).
- Grid: 4 columns at ≥1280, 2 columns below 1280 (including mobile).
- The accessible name is the whole tile text (label, value, meta).

### 7.3 Panel
White card with radius 12 and a 1 px border.
- The header is at least 60 px tall with a bottom border. It contains the `h2` (16/600) and an optional 13 px subtitle. The "Tümünü Gör →" link sits on the right; it is a 44 px tall target in `text-primary-dark` with a `primary-soft` hover.
- The body has 8 px vertical padding. Rows are at least 64 px tall with 20 px horizontal padding, separated by a 1 px `#f1f2f4` divider.
- Grids: `grid-2-1` (2fr / 1fr) and `grid-1-1` (2fr / 3fr) at ≥1280. Both stack to one column below 1280.

### 7.4 List rows
- **Appointment row**: a time block (64 px wide; time 14/600 tabular, day 12 muted), then the title (14/500, a link to the item), then a subline (`student · duration · mode`, 13 muted, truncated), then the type pill (neutral).
- **Task / attention row**: the whole row is a link. It shows a 32 px tone icon square, the title and subline, the count (14/600 tabular) and a chevron.

### 7.5 Data table (recent applications)
`<table>` with a `caption` (sr-only) and `th scope="col"` headers (12/500, muted). Cells have 12×20 px padding. Columns: Student (32 px initials avatar and name, nowrap), Institution / Program (two lines), Status pill, Updated.
- Below 1280 the "Updated" column is hidden.
- Below 768 the table becomes stacked rows. The `thead` is visually hidden. Each row is a grid of name and status, with the program on a second line, indented 44 px.
- The row hover background is `#fafbfa`.

### 7.6 StatusPill
22 px tall, 8 px horizontal padding, fully rounded, 12/500, using the tone pairs from §3. Application status mapping: approved → success "Kabul", interview → warning "Mülakat", pending → info "İnceleniyor", rejected → danger "Red". Appointment types use **neutral** pills, so the content does not turn into a rainbow.

### 7.7 Chart (admin monthly earnings)
Keep `EarningsChart` (recharts) and restyle it:
- Stacked bars: paid uses `--color-chart-paid` and pending uses `--color-chart-pending`, with a 2 px surface gap between segments and 4 px rounded tops.
- Gridlines in `#eef0f2`. Y-axis labels formatted like "10k €" (12 px, muted).
- A legend above the chart (2 series). Hover tooltip: month, plus paid and pending formatted with `Intl.NumberFormat(locale, {style:'currency', currency:'EUR'})`.
- A "Tablo olarak göster" `<details>` with a data table, for screen readers and for users with colour-vision deficiency.
- `role="img"` with a descriptive `aria-label` on the chart wrapper.

### 7.8 States (each panel and the KPI row handle their own)
- **Loading**: skeleton blocks that match the final layout: KPI tiles get 3 bars, lists get 4–5 rows. Set `aria-busy="true"` on the page container. The shimmer is disabled under reduced motion. Do not use a full-page spinner for overview pages. `app/dashboard/loading.tsx` can keep its spinner for route transitions.
- **Empty**: a 40 px neutral icon square, a title (14/500) and one helpful sentence (13, muted, max 32ch), with an optional action. KPI values show `0` with the meta text "Henüz veri yok".
- **Error**: an inline `role="alert"` banner at the top of the page, using danger-bg with a `#fecaca` border, an icon, the title "Veriler yüklenemedi", one line of explanation, and a secondary "Tekrar dene" button that re-runs the fetch. Panels whose fetch failed keep their last data or show the empty state. **Swallowed errors** (`.catch(() => {})` in `app/dashboard/page.tsx`) should set an error flag instead of failing silently.

## 8. Overview pages

All numbers and lists come from functions that are **already used** (`getAdminStats`, `getAdminEarnings`, `getUnassignedStudents`, `getAdvisorStats`, `getAllStudentData`, `getMyApplications`, `getMyRequiredDocuments`, `getMyAppointments`, `getMyCourses`, `getMyPayments`) or from the list endpoints the target pages already call. **If a row has no data source, leave it out. Never hard-code a number.** The `today` label uses the existing `toLocaleDateString` logic.

### 8.1 Admin — `app/dashboard/admin/page.tsx` (screenshot `admin-desktop-1440.png`)
1. Page head: `h1` from `adminOverviewPage.title`, subtitle "{greeting} {firstName} · {date}". Primary action "Öğrenci ata" → `/dashboard/admin/ogrenciler`.
2. KPI row (4 tiles):
   - totalStudents, with meta "{totalAdvisors} danışman"
   - pendingApplications → `/dashboard/admin/basvurular`
   - upcomingAppointments → `/dashboard/admin/randevular`
   - unassignedStudents → `/dashboard/admin/ogrenciler`, with a warning pill "İşlem gerekli" when above 0
3. `grid-2-1`:
   - Left: **Aylık Kazanç**, the restyled `EarningsChart`, with "Tümünü Gör" → payments.
   - Right: **İlgilenilmesi gerekenler** (attention list):
     - unassigned students (count, link to students)
     - pending applications (link)
     - overdue payments (only if derivable from the existing payments data, otherwise omitted)
     - invoices to issue (only if derivable, otherwise omitted)
4. `grid-1-1`:
   - **Yaklaşan Randevular**: the next 5, using the source of `/dashboard/admin/randevular`.
   - **Son Başvurular**: a table of the last 5, using the source of `/dashboard/admin/basvurular`. "Updated" means `updatedAt` as relative time via `Intl.RelativeTimeFormat`.

### 8.2 Consultant — `app/dashboard/danisman/page.tsx` (`consultant-desktop-1440.png`)
1. Page head: "{greeting} {firstName}", subtitle `advisorOverviewPage.subtitle` · date.
2. KPI row: statStudents, statAppointments, statApplications, statMessages (label "Okunmamış Mesaj" via the existing `unreadMessages` key). Each tile links to its list route.
3. `grid-2-1`:
   - Left: **Yaklaşan Randevular**, the current `allAppointments` logic (5 items) restyled as appointment rows.
   - Right: **Görevler**: review applications (pendingApplications), reply to messages (unreadMessages), and students with missing documents (derived from `getAllStudentData()` documents if available, otherwise omitted).
4. Full width: **Son Başvurular**, the current `recentApplications` logic restyled as a data table.

### 8.3 Student — `app/dashboard/page.tsx` (`student-desktop-1440.png`, `student-mobile-390.png`)
1. Page head: `dashboard.welcome`, with the primary action "Belge yükle" → `/dashboard/documents` when missing documents are above 0.
2. `AdvisorCard`, restyled as a panel: avatar, "Danışmanınız: {name}", and a secondary "Mesaj gönder" → `/dashboard/messages`.
3. KPI row:
   - applications (applicationCount)
   - missing documents (missingDocumentCount; warning pill when above 0)
   - upcoming appointments (upcomingAppointmentCount)
   - pending payments (pendingPaymentCount)

   The existing badge calculations are reused as tile values, and the course count moves into the nav.
4. `grid-2-1`:
   - **Sonraki adımlar**: one row per unfulfilled required document, plus the pending payments. The empty state reads "Her şey yolunda".
   - **Yaklaşan Randevular**: the next 1–3.
5. Quick tip card (`dashboard.quickTip` / `quickTipText`).
6. The current 6 "menu cards" grid is **removed**. The sidebar now provides that navigation.

Student without a consultant (`student-waiting-1440.png`): the existing gate stays. The content area shows a single empty-state panel "Danışman atanması bekleniyor".

## 9. New i18n keys (add to tr, en and de; existing keys untouched)

`dashboard.sidebar.groups.{overview, clients, scheduling, schedulingComms, finance, content, account, myCase}`, `dashboard.sidebar.{mainNav, openMenu, closeMenu, collapse, expand, userMenu, notifications, search, searchPlaceholder, skipToContent, waitingForAdvisor, detail}`, `dashboard.states.{loadError, loadErrorText, retry, emptyGeneric, allClear, allClearText}`, and the overview strings used in §8 under the existing page namespaces (`adminOverviewPage.*`, `advisorOverviewPage.*`, `overviewPage.*`). TR values: see the mockup copy. Make sure any new namespace is listed in `DASHBOARD_SECTIONS` in `app/dashboard/layout.tsx`. `adminOverviewPage` is loaded wherever admin pages load it today, so verify this.

## 10. Accessibility checklist (WCAG 2.2 AA)

- Contrast pairs from §3 were computed: all text is at least 4.5:1, and UI boundaries and chart marks are at least 3:1.
- Every interactive element is at least 44×44 px: nav items, icon buttons, "Tümünü Gör", menu items and table-row links.
- Focus is always visible: a 2 px `primary` outline with offset in content, and `--color-sidebar-focus` in the sidebar. Focus is never hidden under the sticky header (`scroll-padding-top: 72px` on `html`).
- Landmarks: skip link, `aside` (complementary) with `nav` (labelled), `header`, `main#main`, breadcrumb `nav`. Each page has one `h1` and panels use `h2`.
- `aria-current="page"` on the active sidebar link (exactly one) and on the current breadcrumb item.
- Keyboard: Tab order is skip link, sidebar, header, main. The drawer traps focus, Esc closes it, and focus returns to the trigger. The user menu supports Esc. Rail tooltips appear on focus.
- Badges and status are never colour-only. Counts have sr-only meaning text.
- `prefers-reduced-motion` and `forced-colors` are respected (the active item gets an outline in forced colours).
- Zoom: at 200% and at a 320 px CSS width there is no loss of content and no two-dimensional scroll.

## 11. Acceptance criteria

**Shell and layout**
- **AC1** At ≥1024 px, every `/dashboard/**` route renders a left sidebar 256 px wide (±1) for its full height, with the content to its right. There is no horizontal top navigation bar any more.
- **AC2** At ≥1024 px the collapse button switches the sidebar between 256 px and a 72 px icon rail. The state survives a reload via `localStorage["cm.sidebar.collapsed"]`, and there is no hydration warning in the console.
- **AC3** Between 768 and 1023 px the sidebar is a 72 px icon rail. The hamburger opens the full sidebar as an overlay with a scrim.
- **AC4** Below 768 px the sidebar is hidden. `button[aria-controls="dashboard-navigation"]` is visible with `aria-expanded="false"`, and activating it opens a drawer (max 85vw) and sets `aria-expanded="true"`. The existing `e2e/redesign.spec.ts` passes unchanged.
- **AC5** Drawer: focus moves into the drawer on open and Tab stays inside it. Esc, a scrim click, the close button or choosing a link closes it, and focus returns to the trigger. Body scroll is locked while it is open.
- **AC6** At widths 360, 390, 768, 1024, 1280 and 1440 there is no horizontal page overflow (`scrollWidth <= innerWidth`) on the three overview pages and on one list page per role.
- **AC7** The sticky header (64 px) shows the breadcrumb at ≥768, the bell (when a source exists) and the user menu. The user menu offers Profilim and Çıkış Yap and closes on Esc or an outside click.

**Navigation and roles**
- **AC8** Admin sees exactly 11 nav links in the groups and order of §5.1. Consultant sees 7, or 8 with content access. Student sees 8. No role sees an item from another role's menu (verified with mocked sessions for all three roles in e2e).
- **AC9** Every nav `href` is identical to the href in `master` @ `216ec63`. No route file is added, moved or removed under `app/dashboard`.
- **AC10** Exactly one sidebar link has `aria-current="page"` on every dashboard route, including nested routes such as `/dashboard/admin/courses/123`, where "Kurslar" is active and "Gösterge Paneli" is not.
- **AC11** Site Content shows for consultants only when `useContentAccess().status === "allowed"`. A student without a consultant sees no menu, only the waiting message.
- **AC12** Logout from the sidebar button and from the user menu runs the same handler (socket reset, push detach, signOut, redirect to `/`). Both carry `data-dashboard-logout`.
- **AC13** Badges render only for counts above 0 from existing data sources. They show `99+` above 99 and include sr-only meaning text. In rail mode they appear as a dot.

**Visual system**
- **AC14** The tokens in §3 exist in `@theme`. Dashboard components use tokens or Tailwind token utilities, with no new ad-hoc hex values outside `globals.css`. Dashboard pages contain no `font-bold` and no rainbow KPI accents (`bg-blue-500`, `bg-purple-500`, `bg-rose-500`, `bg-amber-500` stripes).
- **AC15** KPI tiles, panels, pills and tables match §7 (radius 12, 1 px line border, 20 px padding, type scale). Probe compares them against the screenshots at 1440, 1024 and 390, allowing ±4 px.
- **AC16** The admin, consultant and student overview pages implement the section order in §8. No widget shows hard-coded or invented numbers; rows without a data source are left out.
- **AC17** Each overview panel has loading (skeleton plus `aria-busy`), empty and error (`role="alert"` with retry) states. Simulating a failed fetch shows the banner instead of failing silently.

**Accessibility**
- **AC18** axe-core (via `@axe-core/playwright` if it is already present, otherwise a manual check with the browser's axe extension) reports 0 serious or critical violations on the three overview pages at 1440 and 390.
- **AC19** All text and background pairs used meet WCAG AA (4.5:1 normal text, 3:1 large text and UI). No `--color-subtle` is used as text.
- **AC20** All interactive elements in the sidebar, header and overview panels are at least 44×44 px.
- **AC21** Keyboard only: skip link to `main`, then the sidebar, header and content are all reachable in a logical order, with a visible focus indicator on every element. Rail-mode links expose their label as the accessible name and as a tooltip on focus.
- **AC22** With `prefers-reduced-motion: reduce`, the sidebar, drawer and skeletons do not animate.

**Integrity**
- **AC23** `npm run lint`, `npm run build`, unit tests and `npx playwright test` pass. The i18n locale tests pass, every new key exists in tr, en and de, and no existing key is removed or renamed.
- **AC24** No new runtime or dev dependency appears in `package.json`.
- **AC25** The mobile message pages (`/dashboard/messages`, `/dashboard/danisman-mesajlar`) still render full-screen below 768, with no hamburger overlapping the conversation.

## 12. Review checklist (Nielsen heuristics, for Probe and Axiom)
- **Visibility of system status:** active nav item, badges, skeletons, error banner.
- **Match with the real world:** domain words already in i18n (Öğrenci, Başvuru, Randevu).
- **User control:** collapse is reversible and persisted; the drawer has an obvious close.
- **Consistency:** one accent, one radius scale, one pill system.
- **Error prevention and recovery:** retry button, no silent catches.
- **Recognition over recall:** grouped labels, a tooltip on the rail.
- **Minimalist design:** the student menu-card grid is removed, and no dead search UI is shown.
