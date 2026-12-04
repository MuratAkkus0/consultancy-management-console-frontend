import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import SiteContentGuard, { useContentSubject } from "./SiteContentGuard";

const mockSession = { data: null as unknown, isPending: false };
const mockGetMe = jest.fn();

const translate = (key: string) => key;
jest.mock("@/i18n/client", () => ({ useTranslations: () => translate }));
jest.mock("@/lib/auth-client", () => ({ useSession: () => mockSession }));
jest.mock("@/lib/api/me", () => ({ getMe: (...args: unknown[]) => mockGetMe(...args) }));

function session(role: string) {
  return { user: { id: `${role}-1`, role } };
}

function Protected() {
  const subject = useContentSubject();
  return <p>protected content for {subject?.role}</p>;
}

function renderGuard() {
  return render(
    <SiteContentGuard>
      <Protected />
    </SiteContentGuard>,
  );
}

beforeEach(() => {
  mockGetMe.mockReset();
  mockSession.data = null;
  mockSession.isPending = false;
});

describe("SiteContentGuard", () => {
  it("lets an admin in without asking the backend", () => {
    mockSession.data = session("admin");
    renderGuard();
    expect(screen.getByText("protected content for admin")).toBeInTheDocument();
    expect(mockGetMe).not.toHaveBeenCalled();
  });

  it("lets a consultant with canManageContent in", async () => {
    mockSession.data = session("consultant");
    mockGetMe.mockResolvedValue({ role: "consultant", canManageContent: true });
    renderGuard();
    expect(await screen.findByText("protected content for consultant")).toBeInTheDocument();
    expect(mockGetMe).toHaveBeenCalledTimes(1);
  });

  it("shows a 403 page to a consultant without the permission", async () => {
    mockSession.data = session("consultant");
    mockGetMe.mockResolvedValue({ role: "consultant", canManageContent: false });
    renderGuard();
    expect(await screen.findByRole("alert")).toHaveTextContent("403");
    expect(screen.queryByText(/protected content/)).not.toBeInTheDocument();
  });

  it("denies a consultant when the permission check fails", async () => {
    mockSession.data = session("consultant");
    mockGetMe.mockRejectedValue(new Error("network"));
    renderGuard();
    expect(await screen.findByRole("alert")).toHaveTextContent("title");
    expect(screen.queryByText(/protected content/)).not.toBeInTheDocument();
  });

  it("shows a 403 page to a student, even if the API claimed otherwise", async () => {
    mockSession.data = session("student");
    mockGetMe.mockResolvedValue({ role: "student", canManageContent: true });
    renderGuard();
    expect(screen.getByRole("alert")).toHaveTextContent("403");
    await waitFor(() => expect(mockGetMe).not.toHaveBeenCalled());
  });

  it("shows a 403 page without a session", () => {
    renderGuard();
    expect(screen.getByRole("alert")).toHaveTextContent("403");
    expect(screen.queryByText(/protected content/)).not.toBeInTheDocument();
  });

  it("renders nothing protected while the session is loading", () => {
    mockSession.isPending = true;
    renderGuard();
    expect(screen.queryByText(/protected content/)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
