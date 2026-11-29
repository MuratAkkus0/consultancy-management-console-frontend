import Link from "next/link";
import { SITE_NAME } from "@/lib/site-config";

const LEGAL_LINKS = [
  { href: "/impressum", label: "Impressum" },
  { href: "/datenschutz", label: "Datenschutz" },
  { href: "/agb", label: "AGB" },
];

export default function PublicFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white py-6">
      <div className="container flex flex-col items-center justify-between gap-3 text-sm text-gray-500 sm:flex-row">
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
