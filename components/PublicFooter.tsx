import Link from "next/link";
import { SITE_NAME } from "@/lib/site-config";
import { SiteFooterContent } from "@/components/site-content/views/SiteChrome";
import type { PageContent } from "@/lib/site-content/types";

const LEGAL_LINKS = [
  { href: "/impressum", label: "Impressum" },
  { href: "/datenschutz", label: "Datenschutz" },
  { href: "/agb", label: "AGB" },
];

export default function PublicFooter({ content }: { content?: PageContent | null }) {
  return (
    <footer className="border-t border-gray-200 bg-white">
      {content && <SiteFooterContent content={content} />}
      <div className="container py-6 flex flex-col items-center justify-between gap-3 text-sm text-gray-500 sm:flex-row">
        <p>&copy; {new Date().getFullYear()} {SITE_NAME}</p>
        <ul className="flex gap-5">
          {LEGAL_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="hover:text-gray-900">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
