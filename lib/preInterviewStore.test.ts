import { getMe, updateMe } from "@/lib/api/me";
import { submitOnboarding, updateOnboarding } from "@/lib/api/onboarding";
import { ApiError } from "@/lib/api/client";
import {
  getPreInterviewFromBackend,
  isPreInterviewCompleted,
  submitPreInterviewToAdmin,
} from "./preInterviewStore";
import { defaultPreInterview } from "@/types/preInterview";

jest.mock("@/lib/api/me", () => ({ getMe: jest.fn(), updateMe: jest.fn() }));
jest.mock("@/lib/api/onboarding", () => ({ submitOnboarding: jest.fn(), updateOnboarding: jest.fn() }));

const getMeMock = getMe as jest.Mock;
const updateMeMock = updateMe as jest.Mock;
const submitMock = submitOnboarding as jest.Mock;
const updateOnboardingMock = updateOnboarding as jest.Mock;

const user = {
  id: "u1",
  firstName: "Ada",
  lastName: "Yilmaz",
  email: "ada@example.com",
  phone: "+49 1",
  birthDate: "2000-05-06T00:00:00.000Z",
};

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
});

describe("getPreInterviewFromBackend", () => {
  it("prefills only the user fields when there is no student profile yet", async () => {
    getMeMock.mockResolvedValue(user);

    await expect(getPreInterviewFromBackend()).resolves.toEqual({
      ...defaultPreInterview,
      firstName: "Ada",
      lastName: "Yilmaz",
      email: "ada@example.com",
      phone: "+49 1",
      birthDate: "2000-05-06",
    });
  });

  it("maps a stored profile back to form values", async () => {
    getMeMock.mockResolvedValue({
      ...user,
      studentProfile: {
        nationality: "TR",
        currentEducationLevel: "bachelor",
        targetEducationLevel: "master",
        countryOfResidence: "DE",
        gpa: 3.5,
        graduationYear: 2024,
        preferedStartDate: "2026-10-01",
        targetPrograms: [{ country: "AT", program: "CS" }],
      },
    });

    const data = await getPreInterviewFromBackend();

    expect(data).toMatchObject({
      firstName: "Ada",
      email: "ada@example.com",
      phone: "+49 1",
      birthDate: "2000-05-06",
      nationality: "TR",
      country: "DE",
      educationStatus: "universite_mezunu",
      targetEducationType: "yuksek_lisans",
      gpa: "3.50",
      graduationYear: "2024",
      targetStartDate: "2026-10",
      targetCountry: "AT",
      targetField: "CS",
      consent: true,
    });
  });

  it("returns null when /me fails, so the caller treats the interview as missing", async () => {
    getMeMock.mockRejectedValue(new ApiError(401, "Unauthorized"));
    await expect(getPreInterviewFromBackend()).resolves.toBeNull();
    await expect(isPreInterviewCompleted()).resolves.toBe(false);
  });
});

describe("submitPreInterviewToAdmin", () => {
  const data = { ...defaultPreInterview, firstName: "Ada", lastName: "Y", phone: "1", birthDate: "2000-05-06" };

  it("creates the onboarding profile for a new student and patches the user fields", async () => {
    getMeMock.mockResolvedValue(user);

    await submitPreInterviewToAdmin(data);

    expect(submitMock).toHaveBeenCalledWith(data);
    expect(updateOnboardingMock).not.toHaveBeenCalled();
    expect(updateMeMock).toHaveBeenCalledWith({
      user: { firstName: "Ada", lastName: "Y", phone: "1", birthDate: "2000-05-06T00:00:00.000Z" },
    });
  });

  it("updates the existing profile instead of creating one", async () => {
    getMeMock.mockResolvedValue({ ...user, studentProfile: { id: "p1" } });

    await submitPreInterviewToAdmin({ ...defaultPreInterview });

    expect(updateOnboardingMock).toHaveBeenCalled();
    expect(submitMock).not.toHaveBeenCalled();
    expect(updateMeMock).not.toHaveBeenCalled();
  });

  it("treats a 409 from onboarding as already done", async () => {
    getMeMock.mockRejectedValue(new Error("offline"));
    submitMock.mockRejectedValue(new ApiError(409, "exists"));

    await expect(submitPreInterviewToAdmin(data)).resolves.toBeUndefined();
    expect(updateMeMock).toHaveBeenCalled();
  });

  it("propagates other onboarding errors and skips the user patch", async () => {
    getMeMock.mockResolvedValue(user);
    submitMock.mockRejectedValue(new ApiError(422, "invalid"));

    await expect(submitPreInterviewToAdmin(data)).rejects.toMatchObject({ status: 422 });
    expect(updateMeMock).not.toHaveBeenCalled();
  });
});
