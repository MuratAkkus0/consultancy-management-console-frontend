import type { Metadata } from "next";
import ContentPage from "@/components/site-content/ContentPage";
import { contentPageMetadata } from "@/lib/site-content/server";

// Content comes from the backend (site content, AKK-322); fetches are cached
// for 60 s (REVALIDATE_SECONDS in lib/site-content/public.ts).
export const revalidate = 60;

export function generateMetadata(): Promise<Metadata> {
  return contentPageMetadata("success-stories", "/success-stories");
}

export default function SuccessStoriesPage() {
  return <ContentPage pageKey="success-stories" />;
}
