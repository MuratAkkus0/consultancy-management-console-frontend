# Landing page asset credits

Every third-party image, illustration or font used by the marketing landing
page (`app/(marketing)/`) is listed here with its source and licence. Only
free, commercially usable licences are allowed (Unsplash License, Pexels
License, CC0). The image list and licences come from the approved content
package (AKK-332 `landing-content` §5, verified on the photo pages on
04.12.2026). None of these are Unsplash+ (paid) items.

## Photos

| File | Use (section) | Source URL | Photographer | Licence |
| --- | --- | --- | --- | --- |
| `problem-overwhelmed-paperwork.webp` | Problem | https://www.pexels.com/photo/stressed-woman-sitting-at-the-table-7640436/ | Yan Krukau | [Pexels License](https://www.pexels.com/license/) |
| `before-messy-desk.webp` | Value: "before" side of the split | https://www.pexels.com/photo/messy-work-desk-8386516/ | Tara Winstead | [Pexels License](https://www.pexels.com/license/) |
| `team-one-screen.webp` | Final CTA | https://unsplash.com/photos/a-group-of-people-looking-at-a-laptop-oMtJYEbniH8 | Creatopy (@creatopy) | [Unsplash License](https://unsplash.com/license) |
| `decision-graduates-caps.webp` | How it works, step 6 "Entscheidung" | https://unsplash.com/photos/graduates-throwing-caps-in-celebration-hpRGrfOIybc | RUT MIIT (@rutmiit) | [Unsplash License](https://unsplash.com/license) |
| `student-phone-notification.webp` | Own installation / mobile | https://www.pexels.com/photo/happy-female-student-messaging-on-smartphone-on-gray-couch-3974096/ | Andrea Piacquadio | [Pexels License](https://www.pexels.com/license/) |
| `documents-passport.webp` | Security (vault) | https://unsplash.com/photos/91OAqhtBhVA | Alex Robert (@alexrobert) | [Unsplash License](https://unsplash.com/license) |

Processing: resized and re-encoded to WebP (each ≤ 200 KB). `team-one-screen`
is cropped above the laptop so no brand mark is visible; `documents-passport`
is cropped tightly and shows no readable personal data. Attribution is not
required by either licence; it is kept here for the record. The people shown
do not endorse the product.

## Other assets

- Product screens are rendered React components filled with fictional demo
  data (`components/landing/demo-data.ts`, e.g. "Lea Schneider", "Nordlicht
  Studienberatung"); they are not screenshots and contain no real personal data.
- Icons: `lucide-react` (ISC licence), already a project dependency.
- Font: Geist via `next/font/google` (SIL Open Font License 1.1), already used
  by the app.
- The logo mark and the Open Graph images (`app/og/[file]/route.tsx`) are drawn
  in code (SVG / `next/og`).
