import "./landing.css";
import { ProvideSections } from "@/i18n/ProvideSections";

/**
 * Layout of the public marketing pages. It has its own header (inside the
 * page, because it depends on the session cookie) and ships only the
 * dictionary sections the landing page renders.
 */
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProvideSections sections={["landing", "footer"]}>{children}</ProvideSections>
  );
}
