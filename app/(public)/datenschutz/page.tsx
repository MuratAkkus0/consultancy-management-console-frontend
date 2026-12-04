import type { Metadata } from "next";
import LegalContentPage, { legalPageMetadata } from "@/components/site-content/LegalContentPage";

// Published text from the admin panel (AKK-322), cached for 60 s; falls back
// to the bundled locale text.
export const revalidate = 60;

export function generateMetadata(): Promise<Metadata> {
  return legalPageMetadata("datenschutz");
}

export default function DatenschutzPage() {
  return <LegalContentPage pageKey="datenschutz" />;
}
