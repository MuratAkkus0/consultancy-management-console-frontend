import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminAdvisors from "./page";
import { ApiError } from "@/lib/api/client";
import * as adminStore from "@/lib/adminStore";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return { useTranslations: (ns?: string) => createTranslator(en, ns) };
});
jest.mock("@/app/dashboard/_component/PageTitle", () => ({
  __esModule: true,
  default: ({ action }: { action?: React.ReactNode }) => <div>{action}</div>,
}));
jest.mock("@/components/site-content/admin/ContentPermissionSwitch", () => ({ __esModule: true, default: () => null }));
jest.mock("@/lib/auth-client", () => ({ useSession: () => ({ data: null }) }));
jest.mock("@/lib/api/consultants", () => ({ getConsultantById: jest.fn().mockRejectedValue(new Error("offline")) }));
jest.mock("@/lib/adminStore", () => ({
  loadAdvisors: jest.fn(),
  addAdvisor: jest.fn(),
  deleteAdvisor: jest.fn(),
  updateAdvisor: jest.fn(),
  toggleAdvisorActive: jest.fn(),
  setCachedAdvisorContentPermission: jest.fn(),
}));

const store = adminStore as jest.Mocked<typeof adminStore>;

const ADVISOR = {
  id: "a1",
  firstName: "Grace",
  lastName: "Hopper",
  email: "grace@example.com",
  phone: "",
  avatar: "GH",
  isActive: true,
  studentCount: 0,
} as unknown as Awaited<ReturnType<typeof adminStore.loadAdvisors>>[number];

beforeEach(() => {
  jest.clearAllMocks();
  store.loadAdvisors.mockResolvedValue([ADVISOR]);
});

describe("AdminAdvisors create form", () => {
  async function openCreate() {
    render(<AdminAdvisors />);
    await screen.findByText("Grace Hopper");
    fireEvent.click(screen.getByRole("button", { name: /Create New Advisor/ }));
  }

  const create = () => fireEvent.click(screen.getByRole("button", { name: "Create" }));

  it("marks missing and too short values before sending anything", async () => {
    await openCreate();
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: "short" } });

    create();

    expect(await screen.findByText("Must be at least 12 characters.")).toBeInTheDocument();
    expect(screen.getByLabelText(/First Name/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Please correct the highlighted fields.")).toBeInTheDocument();
    expect(store.addAdvisor).not.toHaveBeenCalled();
  });

  it("shows API field errors under their fields", async () => {
    store.addAdvisor.mockRejectedValue(
      new ApiError(400, "Please correct the following fields: ...", [], [
        { field: "email", rule: "invalid_email", message: "Enter a valid email address." },
        { field: "phone", rule: "too_long", params: { max: 20 }, message: "Must be at most 20 characters." },
      ])
    );
    await openCreate();
    fireEvent.change(screen.getByLabelText(/First Name/), { target: { value: "Ada" } });
    fireEvent.change(screen.getByLabelText(/Last Name/), { target: { value: "Lovelace" } });
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: "ada@x" } });
    fireEvent.change(screen.getByLabelText(/^Phone/), { target: { value: "0".repeat(25) } });
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: "correct horse battery" } });
    fireEvent.change(screen.getByLabelText(/Confirm password/), { target: { value: "correct horse battery" } });

    create();

    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Must be at most 20 characters.")).toBeInTheDocument();
    expect(screen.getByText("Please correct the highlighted fields.")).toBeInTheDocument();
    expect(screen.queryByText("Validation failed")).not.toBeInTheDocument();
  });
});

describe("AdminAdvisors edit form", () => {
  it("maps nested API paths (user.email) to the edit inputs", async () => {
    store.updateAdvisor.mockRejectedValue(
      new ApiError(400, "Please correct the following fields: ...", [], [
        { field: "user.email", rule: "invalid_email", message: "Enter a valid email address." },
      ])
    );
    render(<AdminAdvisors />);
    await screen.findByText("Grace Hopper");
    fireEvent.click(screen.getByTitle("Düzenle"));
    await waitFor(() => expect(screen.getByLabelText(/E-posta/)).toHaveValue("grace@example.com"));

    fireEvent.click(screen.getByRole("button", { name: "Kaydet" }));

    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByLabelText(/E-posta/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Please correct the highlighted fields.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/E-posta/), { target: { value: "grace@navy.mil" } });
    expect(screen.queryByText("Enter a valid email address.")).not.toBeInTheDocument();
  });
});
