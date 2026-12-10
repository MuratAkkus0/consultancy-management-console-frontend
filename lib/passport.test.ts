import { maskedPassport } from "./passport";
import { apiProfileToPreInterview } from "./mappers";

describe("maskedPassport", () => {
  it("shows the last four characters behind a fixed mask", () => {
    expect(maskedPassport("1234", true)).toBe("•••• ••••1234");
  });

  it("shows a dash when no number is stored", () => {
    expect(maskedPassport(undefined, false)).toBe("—");
    expect(maskedPassport(null, undefined)).toBe("—");
  });

  it("still masks when the flag says set but last4 is missing", () => {
    expect(maskedPassport(null, true)).toBe("•••• ••••");
  });
});

describe("apiProfileToPreInterview and passport numbers", () => {
  const base = {
    nationality: "TR",
    currentEducationLevel: "bachelor",
    targetEducationLevel: "master",
    countryOfResidence: "TR",
  };
  const id = (v: string) => v;

  it("carries last4 and the set flag, never a full number", () => {
    const out = apiProfileToPreInterview(
      { ...base, passportNumberLast4: "5678", passportNumberSet: true, passportNumber: "U12345678" } as never,
      id,
      id
    );
    expect(out.passportNumberLast4).toBe("5678");
    expect(out.passportNumberSet).toBe(true);
    expect(out.passportNumber).toBe("");
  });

  it("defaults to not set", () => {
    const out = apiProfileToPreInterview(base, id, id);
    expect(out.passportNumberSet).toBe(false);
    expect(out.passportNumberLast4).toBeUndefined();
  });
});
