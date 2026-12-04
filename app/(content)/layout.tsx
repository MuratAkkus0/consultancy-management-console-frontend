import PublicShell from "@/components/PublicShell";

// Site content pages and the blog (AKK-324). Same shell as (public), but this
// group deliberately has NO loading.tsx: a route-level Suspense boundary makes
// Next.js send the 200 shell before the page runs, so a draft or missing page
// would answer 200 + noindex instead of a real 404 (staging finding AKK-375).
// Without the boundary, notFound() is thrown before anything is streamed.
export default function ContentLayout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
