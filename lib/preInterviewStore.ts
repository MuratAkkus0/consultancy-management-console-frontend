import type { PreInterviewData } from "@/types/preInterview";
import { defaultPreInterview } from "@/types/preInterview";
import { submitOnboarding, updateOnboarding } from "@/lib/api/onboarding";
import { getMe, updateMe } from "@/lib/api/me";
import type { UpdateMeBody } from "@/lib/api/me";
import { apiProfileToPreInterview } from "./mappers";

const REVERSE_EDUCATION_MAP: Record<string, string> = {
  high_school: "lise_mezunu",
  bachelor: "universite_mezunu",
  master: "yuksek_lisans",
  associate: "kolej_foundation",
  apprentice: "berufskolleg_ausbildung",
  primary: "lise_ogrencisi",
  secondary: "lise_ogrencisi",
};

function reverseMapEducation(level: string): string {
  return REVERSE_EDUCATION_MAP[level] ?? level;
}

const REVERSE_TARGET_EDUCATION_MAP: Record<string, string> = {
  associate: "almanca_kursu_b1_b2",
  bachelor: "lisans",
  master: "yuksek_lisans",
  apprentice: "berufskolleg_ausbildung",
  secondary: "almanca_kursu_a1_a2",
};

function reverseMapTargetEducation(level: string): string {
  return REVERSE_TARGET_EDUCATION_MAP[level] ?? level;
}

export async function getPreInterviewFromBackend(): Promise<PreInterviewData | null> {
  try {
    const me = await getMe();
    console.log("[me]", me);

    if (!me.studentProfile) {
      return {
        ...defaultPreInterview,
        firstName: me.firstName ?? "",
        lastName: me.lastName ?? "",
        email: me.email ?? "",
        phone: me.phone ?? "",
        birthDate: me.birthDate ? me.birthDate.slice(0, 10) : "",
      };
    }

    const profile = {
      ...me.studentProfile,
      firstName: me.firstName,
      lastName: me.lastName,
      email: me.email,
    } as unknown as Parameters<typeof apiProfileToPreInterview>[0];

    const mapped = apiProfileToPreInterview(
      profile,
      reverseMapEducation,
      reverseMapTargetEducation
    );

    return {
      ...mapped,
      phone: me.phone ?? "",
      birthDate: me.birthDate ? me.birthDate.slice(0, 10) : "",
    };
  } catch (e) {
    console.error("[getPreInterviewFromBackend]", e);
    return null;
  }
}

export async function isPreInterviewCompleted(): Promise<boolean> {
  return (await getPreInterviewFromBackend()) !== null;
}

export async function submitPreInterviewToAdmin(
  data: PreInterviewData
): Promise<void> {
  let hasProfile = false;
  try {
    const me = await getMe();
    hasProfile = !!me.studentProfile;
  } catch {
    hasProfile = false;
  }

  if (hasProfile) {
    await updateOnboarding(data);
  } else {
    try {
      await submitOnboarding(data);
    } catch (e: unknown) {
      if (!(e && typeof e === "object" && "status" in e && (e as { status: number }).status === 409)) {
        throw e;
      }
    }
  }

  const userPatch: UpdateMeBody["user"] = {};
  if (data.firstName) userPatch.firstName = data.firstName;
  if (data.lastName) userPatch.lastName = data.lastName;
  if (data.phone) userPatch.phone = data.phone;
  if (data.birthDate) {
    userPatch.birthDate = new Date(data.birthDate + "T00:00:00Z").toISOString();
  }

  if (Object.keys(userPatch).length > 0) {
    await updateMe({ user: userPatch });
  }
}
