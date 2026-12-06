import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PreInterviewModal from "./PreInterviewModal";
import { defaultPreInterview } from "@/types/preInterview";
import { getPreInterviewFromBackend, submitPreInterviewToAdmin } from "@/lib/preInterviewStore";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const de = jest.requireActual("@/i18n/locales/de.json");
  return {
    useTranslations: (ns?: string) => createTranslator(de, ns),
    useLocale: () => ({ locale: "de" }),
  };
});
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/lib/auth-client", () => ({ signOut: jest.fn() }));
jest.mock("@/hooks/useSocket", () => ({ resetSocket: jest.fn() }));
jest.mock("@/lib/preInterviewStore", () => ({
  getPreInterviewFromBackend: jest.fn(),
  submitPreInterviewToAdmin: jest.fn(),
}));
jest.mock("@/lib/site-config", () => ({
  ORGANIZATION: { name: "Agentur Beispiel GmbH" },
  ORG_PRIVACY_URL: "https://agentur.example/datenschutz",
}));

const saved = {
  ...defaultPreInterview,
  firstName: "Ada",
  lastName: "L",
  email: "ada@example.test",
  phone: "1",
  birthDate: "2000-01-01",
  nationality: "TR",
  educationStatus: "universite_mezunu",
  targetCountry: "DE",
  targetEducationType: "yuksek_lisans",
  consent: false,
};

const next = () => fireEvent.click(screen.getByRole("button", { name: /weiter/i }));

async function openAtAcknowledgementStep() {
  (getPreInterviewFromBackend as jest.Mock).mockResolvedValue(saved);
  render(<PreInterviewModal open onClose={jest.fn()} required />);
  await waitFor(() => expect(screen.getByDisplayValue("Ada")).toBeInTheDocument());
  for (let i = 0; i < 5; i++) next();
  return screen.getByRole("checkbox");
}

describe("PreInterviewModal privacy-notice acknowledgement (AKK-541)", () => {
  beforeEach(() => jest.clearAllMocks());

  it("names the organisation and links its privacy notice in a new tab", async () => {
    await openAtAcknowledgementStep();

    expect(screen.getByText(/von Agentur Beispiel GmbH zur Kenntnis genommen/)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Datenschutzhinweise" });
    expect(link).toHaveAttribute("href", "https://agentur.example/datenschutz");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.queryByText(/Einwilligung|stimme .* zu/)).not.toBeInTheDocument();
  });

  it("requires the checkbox before moving on", async () => {
    const box = await openAtAcknowledgementStep();
    expect(box).toBeRequired();

    next();
    expect(
      screen.getByText("Bitte bestätigen Sie, dass Sie die Datenschutzhinweise zur Kenntnis genommen haben."),
    ).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).toBeInTheDocument();

    fireEvent.click(box);
    next();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("submits with the active locale", async () => {
    (submitPreInterviewToAdmin as jest.Mock).mockResolvedValue(undefined);
    const box = await openAtAcknowledgementStep();
    fireEvent.click(box);
    next();

    fireEvent.click(screen.getByRole("button", { name: /absenden|senden|abschließen/i }));

    await waitFor(() =>
      expect(submitPreInterviewToAdmin).toHaveBeenCalledWith(expect.objectContaining({ consent: true }), "de"),
    );
  });
});
