import "@testing-library/jest-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import PageList from "./PageList";
import { ContentSubjectContext } from "./ui";
import * as siteContentApi from "@/lib/api/siteContent";
import { ApiError } from "@/lib/api/client";

const translate = (key: string) => key;
jest.mock("@/i18n/client", () => ({ useTranslations: () => translate }));
jest.mock("next/navigation", () => ({ usePathname: () => "/dashboard/site-content" }));
jest.mock("@/lib/api/siteContent", () => ({ listPages: jest.fn() }));

const renderAsAdmin = () =>
  render(
    <ContentSubjectContext.Provider value={{ role: "admin", canManageContent: true }}>
      <PageList />
    </ContentSubjectContext.Provider>,
  );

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

  it("shows each page's per-locale status from the API", async () => {
    api.listPages.mockResolvedValue({
      data: [
        { pageKey: "about", locale: "en", status: "published", updatedAt: "2026-12-04T10:00:00Z" },
        { pageKey: "about", locale: "de", status: "draft", updatedAt: "2026-12-04T11:00:00Z" },
      ],
    } as never);
    renderAsAdmin();
    const row = (await screen.findByText("pageNames.about")).closest("tr")!;
    await waitFor(() => expect(within(row).getByText("published")).toBeInTheDocument());
    expect(within(row).getByText("draft")).toBeInTheDocument();
    expect(within(row).getByText("missing")).toBeInTheDocument();
    expect(within(row).getByRole("link")).toHaveAttribute("href", "/dashboard/site-content/pages/about");
  });

  it("still lists every editable page when the API answers 404 (AKK-455)", async () => {
    api.listPages.mockRejectedValue(new ApiError(404, "Not found"));
    renderAsAdmin();
    expect(await screen.findByRole("alert")).toHaveTextContent("errors.listUnavailable");
    for (const key of ["services", "pricing", "about", "contact", "success-stories", "blog-page", "header", "footer", "global-seo", "impressum", "datenschutz", "agb"]) {
      expect(screen.getByText(`pageNames.${key}`)).toBeInTheDocument();
    }
    expect(screen.queryByText("pageNames.home")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(12);
    expect(screen.queryByText("…")).not.toBeInTheDocument();
  });

  it("shows the generic load error for a network failure but keeps the pages", async () => {
    api.listPages.mockRejectedValue(new TypeError("Failed to fetch"));
    renderAsAdmin();
    expect(await screen.findByRole("alert")).toHaveTextContent("errors.load");
    expect(screen.getByText("pageNames.about")).toBeInTheDocument();
  });
});
