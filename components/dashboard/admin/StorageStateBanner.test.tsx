import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import StorageStateBanner from "./StorageStateBanner";
import * as api from "@/lib/api/storage-status";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return { useTranslations: (ns?: string) => createTranslator(en, ns) };
});
jest.mock("@/lib/api/storage-status");

const get = api.getStorageStatus as jest.MockedFunction<typeof api.getStorageStatus>;
const status = (over: Partial<api.StorageStatus>): api.StorageStatus => ({
  mode: "firm",
  state: "ok",
  reason: null,
  since: "2026-12-10T10:00:00.000Z",
  pendingDeletions: 0,
  ...over,
});

beforeEach(() => jest.clearAllMocks());

it("shows nothing when storage is healthy", async () => {
  get.mockResolvedValue(status({}));
  const { container } = render(<StorageStateBanner />);
  await waitFor(() => expect(get).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});

it("shows nothing when the status cannot be read", async () => {
  get.mockRejectedValue(new Error("offline"));
  const { container } = render(<StorageStateBanner />);
  await waitFor(() => expect(get).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});

it("shows the revoked banner with the number of waiting deletions", async () => {
  get.mockResolvedValue(status({ state: "revoked", reason: "assume_denied", pendingDeletions: 3 }));
  render(<StorageStateBanner />);
  const banner = await screen.findByTestId("storage-state-banner");
  expect(banner).toHaveAttribute("data-state", "revoked");
  expect(banner).toHaveTextContent("Document storage is not reachable");
  expect(banner).toHaveTextContent("Deletions waiting for storage: 3");
});

it("shows the degraded banner without a pending line when nothing waits", async () => {
  get.mockResolvedValue(status({ state: "degraded", reason: "transient" }));
  render(<StorageStateBanner />);
  const banner = await screen.findByTestId("storage-state-banner");
  expect(banner).toHaveAttribute("data-state", "degraded");
  expect(banner).toHaveTextContent("Document storage is having problems");
  expect(banner).not.toHaveTextContent("Deletions waiting");
});

it("never renders an ARN, bucket name or account id", async () => {
  // Even if a misbehaving API sent extra fields, only known fields are drawn.
  get.mockResolvedValue({
    ...status({ state: "revoked", reason: "assume_denied" }),
    bucket: "firm-docs-bucket",
    roleArn: "arn:aws:iam::123456789012:role/x",
  } as api.StorageStatus);
  const { container } = render(<StorageStateBanner />);
  await screen.findByTestId("storage-state-banner");
  for (const s of ["firm-docs-bucket", "arn:aws", "123456789012"]) {
    expect(container.textContent).not.toContain(s);
  }
});
