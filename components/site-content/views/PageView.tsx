import type { PageKey } from "@/lib/site-content/constants";
import { str } from "@/lib/site-content/read";
import type { PageContent } from "@/lib/site-content/types";
import AboutView from "./AboutView";
import { BlogListView } from "./BlogViews";
import ContactView from "./ContactView";
import HomeView from "./HomeView";
import LegalView from "./LegalView";
import PricingView from "./PricingView";
import ServicesView from "./ServicesView";
import { SiteFooterContent, SiteNav, navLinksFrom } from "./SiteChrome";
import SuccessStoriesView from "./SuccessStoriesView";

/**
 * Renders any page key with the same components the public site uses. The
 * admin preview calls it with the draft content from the management GET.
 */
export default function PageView({
  pageKey,
  content,
  locale,
}: {
  pageKey: PageKey;
  content: PageContent;
  locale: string;
}) {
  switch (pageKey) {
    case "home":
      return <HomeView content={content} />;
    case "services":
      return <ServicesView content={content} />;
    case "pricing":
      return <PricingView content={content} />;
    case "about":
      return <AboutView content={content} />;
    case "contact":
      return <ContactView content={content} />;
    case "success-stories":
      return <SuccessStoriesView content={content} />;
    case "impressum":
    case "datenschutz":
    case "agb":
      return <LegalView content={content} />;
    case "blog-page":
      return (
        <BlogListView page={content} posts={[]} categories={[]} pagination={null} locale={locale} allLabel="" />
      );
    case "header":
      return (
        <div className="border-b border-line bg-white">
          <div className="container flex h-16 items-center justify-between">
            <span className="text-2xl font-black text-orange-600">
              {str(content, "brand")}
              <span className="text-primary">{str(content, "brandHighlight")}</span>
            </span>
            <SiteNav links={navLinksFrom(content)} />
          </div>
        </div>
      );
    case "footer":
      return <SiteFooterContent content={content} />;
    case "global-seo":
      return (
        <div className="container py-10">
          <div className="max-w-xl rounded-xl border border-line bg-white p-5">
            <p className="text-xl text-blue-700">{str(content, "title")}</p>
            <p className="mt-1 text-sm text-muted">{str(content, "description")}</p>
          </div>
        </div>
      );
    default:
      return null;
  }
}
