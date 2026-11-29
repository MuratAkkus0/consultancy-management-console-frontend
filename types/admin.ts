export interface AdminInfo {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface AdminStats {
  totalStudents: number;
  totalAdvisors: number;
  unassignedStudents: number;
  pendingApplications: number;
  upcomingAppointments: number;
}

export interface MonthlyEarnings {
  month: string;
  revenue: number;
  pending: number;
}
