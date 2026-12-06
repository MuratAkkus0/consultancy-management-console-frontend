import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ContentPermissionSwitch from "./ContentPermissionSwitch";
import * as siteContentApi from "@/lib/api/siteContent";
import { ApiError } from "@/lib/api/client";

const translate = (key: string) => key;
jest.mock("@/i18n/client", () => ({ useTranslations: () => translate }));
jest.mock("@/lib/api/siteContent", () => ({ setConsultantContentPermission: jest.fn() }));

const api = siteContentApi as jest.Mocked<typeof siteContentApi>;

beforeEach(() => jest.resetAllMocks());

describe("ContentPermissionSwitch", () => {
  it("is hidden from non-admins", () => {
    const { container } = render(
      <ContentPermissionSwitch consultantUserId="u2" viewerRole="consultant" viewerUserId="u1" checked={false} onChange={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("is hidden on the viewer's own account", () => {
    const { container } = render(
      <ContentPermissionSwitch consultantUserId="u1" viewerRole="admin" viewerUserId="u1" checked onChange={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("lets an admin grant the permission", async () => {
    api.setConsultantContentPermission.mockResolvedValue({ canManageContent: true });
    const onChange = jest.fn();
    render(<ContentPermissionSwitch consultantUserId="u2" viewerRole="admin" viewerUserId="u1" checked={false} onChange={onChange} />);
    const toggle = screen.getByRole("switch", { name: "contentPermission" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(true));
    expect(api.setConsultantContentPermission).toHaveBeenCalledWith("u2", true);
  });

  it("keeps the state and shows the error when the request fails", async () => {
    api.setConsultantContentPermission.mockRejectedValue(new ApiError(403, "Forbidden"));
    const onChange = jest.fn();
    render(<ContentPermissionSwitch consultantUserId="u2" viewerRole="admin" viewerUserId="u1" checked onChange={onChange} />);
    fireEvent.click(screen.getByRole("switch"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Forbidden");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows its own message instead of a network error's text", async () => {
    api.setConsultantContentPermission.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<ContentPermissionSwitch consultantUserId="u2" viewerRole="admin" viewerUserId="u1" checked onChange={() => {}} />);
    fireEvent.click(screen.getByRole("switch"));
    expect(await screen.findByRole("alert")).toHaveTextContent("contentPermissionError");
  });
});
