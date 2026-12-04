import type { PreInterviewData } from "./preInterview";
import type { Application, Appointment, Document, Payment, Translation } from "./crm";

export interface AdvisorInfo {
  id: string;
  userId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatar: string;
  assignedDate: string;
  password: string;
  isActive?: boolean;
  /** Site content permission (AKK-322). */
  canManageContent?: boolean;
}

export interface AdvisorNote {
  id: string;
  studentId: string;
  text: string;
  createdAt: string;
  isPrivate: boolean;
}

export interface AdvisorStats {
  totalStudents: number;
  pendingApplications: number;
  upcomingAppointments: number;
  unreadMessages: number;
}

export interface StudentSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  targetCountry: string;
  targetEducationType: string;
  applicationCount: number;
  latestStatus: string;
  lastActivity: string;
  assignedDate: string;
}

export interface StudentData {
  id: string;
  userId: string;
  preInterview: PreInterviewData;
  applications: Application[];
  documents: Document[];
  appointments: Appointment[];
  payments: Payment[];
  translations: Translation[];
  notes: AdvisorNote[];
  assignedAdvisorId: string;
  lastUpdated: string;
}
