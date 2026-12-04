This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Environment

See [`.env.example`](.env.example) for every variable. Two URLs matter most:

| Variable | Used for | Production |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | App host; also the auth and API base (`lib/auth-client.ts`, `lib/api/client.ts`). | `https://app.akkusstudio.com` |
| `NEXT_PUBLIC_PUBLIC_SITE_URL` | Public marketing host: canonical, `og:url`, `metadataBase`, hreflang, `sitemap.xml`, robots.txt `Sitemap:`. Optional; unset falls back to `NEXT_PUBLIC_SITE_URL`. | `https://akkusstudio.com` (default in `.github/workflows/deploy_vps.yml`, overridable with a repository variable) |

Do not point `NEXT_PUBLIC_SITE_URL` at the public host: login and API calls would break.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
