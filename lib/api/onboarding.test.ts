import { apiFetch } from "./client";
import { buildStudentProfile, submitOnboarding, updateOnboarding } from "./onboarding";
import { defaultPreInterview, type PreInterviewData } from "@/types/preInterview";

jest.mock("./client", () => ({ apiFetch: jest.fn() }));
jest.mock("@/lib/site-config", () => ({
  ORG_PRIVACY_URL: "https://agentur.example/datenschutz",
}));

const fetchMock = apiFetch as jest.Mock;

const filled: PreInterviewData = {
  ...defaultPreInterview,
  nationality: "TR",
  country: "DE",
  city: "Berlin",
  educationStatus: "universite_mezunu",
  school: "ODTÜ",
  department: "Informatik",
  graduationYear: "2024",
  gpa: "3,45",
  hasGreenPassport: true,
  passportNumber: "U123",
  targetCountry: "AT",
  targetEducationType: "yuksek_lisans",
  targetStartDate: "2026-10",
  targetField: "Data Science",
  fundingSource: "family",
  monthlyBudget: "1000-1500",
  previousVisaApplication: true,
  currentVisaProcess: false,
  expectations: "Scholarship",
  notes: "Call after 6pm",
  consent: true,
};

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ id: "p1", userId: "u1" });
});

describe("buildStudentProfile", () => {
  it("maps the Turkish form values to backend enums and parses numbers", () => {
    expect(buildStudentProfile(filled)).toEqual({
      nationality: "TR",
      currentEducationLevel: "bachelor",
      targetEducationLevel: "master",
      countryOfResidence: "DE",
      hasGreenPassport: true,
      passportNumber: "U123",
      lastGraduatedEducationLevel: "bachelor",
      currentSchool: "ODTÜ",
      currentFieldOfStudy: "Informatik",
      graduationYear: 2024,
      gpa: 3.45,
      preferedStartDate: "2026-10-01",
      financeSource: "family",
      budgetRange: "1000-1500",
      appliedVisaBefore: true,
      currentlyInVisaProcess: undefined,
      cityOfResidence: "Berlin",
      additionalInfo: "Scholarship\nCall after 6pm",
      targetPrograms: [
        { country: "AT", university: "", program: "Data Science", degreeLevel: "master", intakeTerm: "2026-10" },
      ],
    });
  });

  it("leaves last-graduated empty for current students and defaults the target country to DE", () => {
    const profile = buildStudentProfile({
      ...defaultPreInterview,
      educationStatus: "lise_ogrencisi",
      targetField: "Medizin",
    });
    expect(profile.currentEducationLevel).toBe("high_school");
    expect(profile.lastGraduatedEducationLevel).toBeUndefined();
    expect(profile.targetPrograms).toEqual([
      { country: "DE", university: "", program: "Medizin", degreeLevel: "", intakeTerm: "" },
    ]);
  });

  it("passes unknown education values through unchanged", () => {
    const profile = buildStudentProfile({ ...defaultPreInterview, educationStatus: "doctorate", targetEducationType: "phd" });
    expect(profile.currentEducationLevel).toBe("doctorate");
    expect(profile.targetEducationLevel).toBe("phd");
  });
});

describe("submitOnboarding", () => {
  it("POSTs the profile with TR defaults and the consent flag", async () => {
    await submitOnboarding({ ...defaultPreInterview, consent: true }, "de");

    const [path, init] = fetchMock.mock.calls[0];
    expect(path).toBe("/api/v1/onboarding");
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({ nationality: "TR", countryOfResidence: "TR", isDataProcessingAccepted: true });
  });

  it("sends the privacy-notice acknowledgement: version, shown locale and the organisation's URL", async () => {
    await submitOnboarding({ ...defaultPreInterview, consent: true }, "de");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).privacyNotice).toEqual({
      version: "2026-12-06",
      locale: "de",
      url: "https://agentur.example/datenschutz",
    });
  });

  it("only accepts consent when it is exactly true", async () => {
    await submitOnboarding({ ...filled, consent: "yes" as unknown as boolean }, "tr");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).isDataProcessingAccepted).toBe(false);
  });
});

describe("updateOnboarding", () => {
  it("PATCHes /me with only the filled profile fields", async () => {
    await updateOnboarding({ ...defaultPreInterview, nationality: "TR", city: "Izmir" });

    const [path, init] = fetchMock.mock.calls[0];
    expect(path).toBe("/api/v1/me");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({
      studentProfile: { nationality: "TR", countryOfResidence: "TR", cityOfResidence: "Izmir" },
    });
  });
});
