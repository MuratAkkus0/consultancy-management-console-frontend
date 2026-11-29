import { getConsultants as getConsultantsApi } from "./consultants";
import type { ConsultantProfile } from "./consultants";

export interface ConsultantUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: string;
}

export async function getConsultants(): Promise<ConsultantUser[]> {
  try {
    const response = await getConsultantsApi(1, 100);
    return response.data.map((c: ConsultantProfile) => ({
      id: c.id,
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      role: "consultant",
      status: c.isActive !== false ? "active" : "inactive",
    }));
  } catch {
    return [];
  }
}
