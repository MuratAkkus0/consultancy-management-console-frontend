export interface Application {
  id: number;
  institution: string;
  program: string;
  location: string;
  status: "approved" | "interview" | "pending" | "rejected";
  applicationDate: string;
  nextInterview?: { date: string; time: string; platform: string; link?: string };
  lastUpdate?: string;
}

export interface Appointment {
  id: number;
  title: string;
  type: "consulting" | "visa" | "language" | "application";
  advisorName: string;
  advisorAvatar: string;
  advisorRole: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  locationType: "zoom" | "meet" | "face-to-face" | "phone";
  status: "upcoming" | "completed" | "cancelled";
  meetingLink?: string;
  notes?: string;
}

export interface Document {
  id: number;
  name: string;
  nameKey?: string;
  category: "identity" | "academic" | "language" | "other";
  uploadDate: string;
  status: "approved" | "pending" | "missing";
  icon: string;
  fileName?: string;
  required: boolean;
  templateId?: string;
  documentTypeId?: string;
  advisorNote?: string;
}

export interface Payment {
  id: number;
  description: string;
  amount: number;
  currency: string;
  date: string;
  status: "paid" | "pending" | "failed" | "refunded";
  invoiceUrl?: string;
  category: "application" | "course" | "consulting" | "visa";
}

export interface Translation {
  id: string;
  documentName: string;
  sourceLanguage: string;
  targetLanguage: string;
  status: "pending" | "in-progress" | "completed";
  assignedDate: string;
  completionDate?: string;
  notes?: string;
  fileUrl?: string;
}

export interface Course {
  id: number;
  language: string;
  level: string;
  institution: string;
  startDate: string;
  endDate: string;
  schedule: string;
  instructor: string;
  progress?: number;
  status: "active" | "completed" | "pending";
  certificate?: string;
  color: string;
  maxStudents: number;
  studentIds: string[];
  advisorId: string;
  meetingLink?: string;
  description?: string;
}

export interface ApiCourse {
  id: string;
  courseName: string;
  courseDescription?: string;
  consultantId?: string;
  consultant?: {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  startDate?: string;
  endDate?: string;
  schedule?: string;
  level?: string;
  consultantNotes?: string;
  meetingLink?: string;
  enrollments?: CourseEnrollment[];
}

export interface CourseEnrollment {
  studentId: string;
  student?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface CreateCourseBody {
  courseName: string;
  consultantId?: string;
  courseDescription?: string;
  startDate?: string;
  endDate?: string;
  schedule?: string;
  level?: string;
}

export interface UpdateCourseBody {
  courseName?: string;
  consultantId?: string;
  courseDescription?: string;
  startDate?: string;
  endDate?: string;
  schedule?: string;
  level?: string;
  consultantNotes?: string;
  meetingLink?: string;
}

export interface ApiPayment {
  id: string;
  studentId: string;
  amount: number;
  currency: string;
  method?: string;
  note?: string;
  status: "pending" | "paid";
  paidAt?: string | null;
  createdAt: string;
}

export interface CreatePaymentBody {
  studentId: string;
  amount: number;
  currency?: string;
  method?: string;
  note?: string;
  status?: "pending" | "paid";
  paidAt?: string;
}

export interface UpdatePaymentBody {
  status?: "pending" | "paid";
  paidAt?: string | null;
}

export interface ChatMessage {
  id: number;
  text: string;
  sender: "me" | "other";
  timestamp: string;
  status: "sent" | "delivered" | "read";
}

export interface Chat {
  id: number;
  name: string;
  avatar: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  isOnline: boolean;
  phoneNumber?: string;
  messages: ChatMessage[];
}
