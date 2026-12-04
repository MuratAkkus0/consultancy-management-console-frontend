import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PageEditor, { loadForEditing } from "./PageEditor";
import { ContentSubjectContext } from "./ui";
import { ApiError } from "@/lib/api/client";
import * as siteContentApi from "@/lib/api/siteContent";
import type { ContentAccessSubject } from "@/lib/site-content/access";

const translate = (key: string) => key;
jest.mock("@/i18n/client", () => ({ useTranslations: () => translate }));
jest.mock("next/navigation", () => ({ usePathname: () => "/dashboard/site-content/pages/about" }));
jest.mock("@/lib/api/siteContent", () => ({
  getPage: jest.fn(),
  savePage: jest.fn(),
  publishPage: jest.fn(),
  unpublishPage: jest.fn(),
}));

const api = siteContentApi as jest.Mocked<typeof siteContentApi>;

const row = (status: "draft" | "published", title = "About us") => ({
  id: "r1",
  pageKey: "about" as const,
  locale: "tr" as const,
  status,
  content: { header: { title } },
  updatedBy: null,
  createdAt: "2026-12-04T00:00:00.000Z",
  updatedAt: "2026-12-04T00:00:00.000Z",
});

function renderAs(subject: ContentAccessSubject, pageKey = "about") {
  return render(
    <ContentSubjectContext.Provider value={subject}>
      <PageEditor pageKey={pageKey} />
    </ContentSubjectContext.Provider>,
  );
}

beforeEach(() => jest.resetAllMocks());

describe("PageEditor access", () => {
  it("does not open legal pages for a permitted consultant", () => {
    renderAs({ role: "consultant", canManageContent: true }, "impressum");
    expect(screen.getByRole("alert")).toHaveTextContent("403");
    expect(api.getPage).not.toHaveBeenCalled();
  });

  it("opens legal pages for an admin", async () => {
    api.getPage.mockResolvedValue({ ...row("published", "Impressum"), pageKey: "impressum" as never });
    renderAs({ role: "admin", canManageContent: true }, "impressum");
    expect(await screen.findByDisplayValue("Impressum")).toBeInTheDocument();
    expect(api.getPage).toHaveBeenCalledWith("impressum", "tr");
  });

  it("shows the retired home page read-only, without editor or save/publish (AKK-369)", () => {
    renderAs({ role: "admin", canManageContent: true }, "home");
    expect(screen.getByRole("note")).toHaveTextContent("pages.retiredHome");
    expect(screen.queryByText("actions.saveDraft")).not.toBeInTheDocument();
    expect(screen.queryByText("actions.publish")).not.toBeInTheDocument();
    expect(api.getPage).not.toHaveBeenCalled();
    expect(api.savePage).not.toHaveBeenCalled();
  });

  it("rejects unknown page keys", () => {
    renderAs({ role: "admin", canManageContent: true }, "nope");
    expect(screen.getByRole("alert")).toHaveTextContent("errors.unknownPage");
  });
});

describe("PageEditor actions", () => {
  it("saves edits and publishes in one request", async () => {
    api.getPage.mockResolvedValue(row("draft"));
    api.savePage.mockResolvedValue(row("published", "Über uns"));
    renderAs({ role: "consultant", canManageContent: true });
    fireEvent.change(await screen.findByDisplayValue("About us"), { target: { value: "Über uns" } });
    expect(screen.getByText("editor.unsaved")).toBeInTheDocument();
    fireEvent.click(screen.getByText("actions.publish"));
    await waitFor(() =>
      expect(api.savePage).toHaveBeenCalledWith("about", "tr", { header: { title: "Über uns" } }, "published"),
    );
    expect(await screen.findByText("editor.published")).toBeInTheDocument();
  });

  it("unpublishes a published page", async () => {
    api.getPage.mockResolvedValue(row("published"));
    api.unpublishPage.mockResolvedValue(row("draft"));
    renderAs({ role: "admin", canManageContent: true });
    fireEvent.click(await screen.findByText("actions.unpublish"));
    await waitFor(() => expect(api.unpublishPage).toHaveBeenCalledWith("about", "tr"));
  });

  it("previews the saved version from the management GET", async () => {
    api.getPage.mockResolvedValue(row("draft", "Draft title"));
    renderAs({ role: "admin", canManageContent: true });
    await screen.findByDisplayValue("Draft title");
    fireEvent.click(screen.getByText("actions.preview"));
    expect(await screen.findByRole("heading", { name: "Draft title" })).toBeInTheDocument();
    expect(api.getPage).toHaveBeenCalledTimes(2);
  });

  it("switches locale and loads that locale's row", async () => {
    api.getPage.mockResolvedValue(row("draft"));
    renderAs({ role: "admin", canManageContent: true });
    await screen.findByDisplayValue("About us");
    fireEvent.click(screen.getByRole("tab", { name: "DE" }));
    await waitFor(() => expect(api.getPage).toHaveBeenCalledWith("about", "de"));
  });
});

describe("loadForEditing", () => {
  it("returns the saved row", async () => {
    api.getPage.mockResolvedValue(row("draft"));
    await expect(loadForEditing("about", "tr")).resolves.toEqual({ row: row("draft"), draft: { header: { title: "About us" } } });
  });

  it("starts a missing locale from another locale's emptied shape", async () => {
    api.getPage
      .mockRejectedValueOnce(new ApiError(404, "Page not found."))
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce(row("published"));
    await expect(loadForEditing("about", "tr")).resolves.toEqual({ row: null, draft: { header: { title: "" } } });
  });

  it("rethrows errors other than 404", async () => {
    api.getPage.mockRejectedValue(new ApiError(403, "Forbidden"));
    await expect(loadForEditing("about", "tr")).rejects.toThrow("Forbidden");
  });
});
