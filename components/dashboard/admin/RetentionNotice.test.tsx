import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import RetentionNotice from "./RetentionNotice";
import * as api from "@/lib/api/retention";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return { useTranslations: (ns?: string) => createTranslator(en, ns) };
});
jest.mock("@/lib/api/retention");

const get = api.getRetentionUpcoming as jest.Mock;
const entry = (id: string) => ({
  studentId: id,
  firstName: "A",
  lastName: "B",
  documentsPurgeAt: null,
  accountDataPurgeAt: null,
});

beforeEach(() => jest.clearAllMocks());

it("shows nothing when nobody is due", async () => {
  get.mockResolvedValue({ data: [] });
  const { container } = render(<RetentionNotice />);
  await waitFor(() => expect(get).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});

it("shows nothing when the list cannot be read", async () => {
  get.mockRejectedValue(new Error("offline"));
  const { container } = render(<RetentionNotice />);
  await waitFor(() => expect(get).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});

it("shows the count and a link to the retention page", async () => {
  get.mockResolvedValue({ data: [entry("1"), entry("2")] });
  render(<RetentionNotice />);
  const notice = await screen.findByTestId("retention-notice");
  expect(notice).toHaveTextContent("within 14 days: 2");
  expect(screen.getByRole("link", { name: "Open retention" })).toHaveAttribute(
    "href",
    "/dashboard/admin/retention",
  );
});
