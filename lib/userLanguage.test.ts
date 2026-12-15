import { saveUserLanguage } from "./userLanguage";
import { updateMe } from "@/lib/api/me";

jest.mock("@/lib/api/me", () => ({ updateMe: jest.fn() }));
const mocked = updateMe as jest.Mock;

describe("saveUserLanguage", () => {
  beforeEach(() => mocked.mockReset());

  it("patches the user's preferredLanguage", async () => {
    mocked.mockResolvedValue({});
    await expect(saveUserLanguage("de")).resolves.toBe(true);
    expect(mocked).toHaveBeenCalledWith({ user: { preferredLanguage: "de" } });
  });

  it("swallows a failure such as 401 for a signed-out visitor", async () => {
    mocked.mockRejectedValue(new Error("401"));
    await expect(saveUserLanguage("en")).resolves.toBe(false);
  });
});
