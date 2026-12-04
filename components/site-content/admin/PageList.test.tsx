import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import PageList from "./PageList";
import { ContentSubjectContext } from "./ui";
import * as siteContentApi from "@/lib/api/siteContent";

const translate = (key: string) => key;
jest.mock("@/i18n/client", () => ({ useTranslations: () => translate }));
jest.mock("next/navigation", () => ({ usePathname: () => "/dashboard/site-content" }));
jest.mock("@/lib/api/siteContent", () => ({ listPages: jest.fn() }));

const api = siteContentApi as jest.Mocked<typeof siteContentApi>;

describe("PageList", () => {
  it("hides the retired home page but lists the other pages for an admin (AKK-369)", async () => {
    api.listPages.mockResolvedValue({ data: [] } as never);
    render(
      <ContentSubjectContext.Provider value={{ role: "admin", canManageContent: true }}>
        <PageList />
      </ContentSubjectContext.Provider>,
    );
    expect(await screen.findByText("pageNames.services")).toBeInTheDocument();
    expect(screen.getByText("pageNames.impressum")).toBeInTheDocument();
    expect(screen.queryByText("pageNames.home")).not.toBeInTheDocument();
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs).not.toContain("/dashboard/site-content/pages/home");
    expect(hrefs).toContain("/dashboard/site-content/pages/services");
  });
});
