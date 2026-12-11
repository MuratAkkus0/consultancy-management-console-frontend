import {
  Archive,
  CalendarCheck,
  CreditCard,
  FileText,
  GraduationCap,
  Globe,
  LayoutDashboard,
  MessageSquare,
  Receipt,
  Upload,
  UserCog,
  Users,
} from "lucide-react";

export type NavRole = "admin" | "consultant" | "student";
export type NavGroupKey =
  | "overview"
  | "clients"
  | "scheduling"
  | "schedulingComms"
  | "finance"
  | "content"
  | "account"
  | "myCase";

export type BadgeKey =
  | "unassignedStudents"
  | "pendingApplications"
  | "unreadMessages"
  | "missingDocuments"
  | "pendingPayments";

export interface MenuItem {
  key: string;
  href: string;
  icon: React.ElementType;
  group: NavGroupKey;
  label?: string;
  translationNs?: string;
  badgeKey?: BadgeKey;
}

export interface NavGroup {
  group: NavGroupKey;
  items: MenuItem[];
}

const siteContentItem: MenuItem = {
  key: "siteContent",
  href: "/dashboard/site-content",
  icon: Globe,
  group: "content",
};

const adminMenu: MenuItem[] = [
  { key: "dashboard", href: "/dashboard/admin", icon: LayoutDashboard, group: "overview" },
  { key: "adminStudents", href: "/dashboard/admin/ogrenciler", icon: Users, group: "clients", badgeKey: "unassignedStudents" },
  { key: "adminApplications", href: "/dashboard/admin/basvurular", icon: FileText, group: "clients", translationNs: "applications", badgeKey: "pendingApplications" },
  { key: "adminAdvisors", href: "/dashboard/admin/danismanlar", icon: UserCog, group: "clients" },
  { key: "kurslarim", href: "/dashboard/admin/courses", icon: GraduationCap, group: "clients" },
  { key: "adminAppointments", href: "/dashboard/admin/randevular", icon: CalendarCheck, group: "scheduling", label: "Randevular" },
  { key: "adminPayments", href: "/dashboard/admin/payments", icon: CreditCard, group: "finance" },
  { key: "kassenbuch", href: "/dashboard/admin/kassenbuch", icon: Receipt, group: "finance", translationNs: "kassenbuch" },
  { key: "rechnung", href: "/dashboard/admin/rechnung", icon: FileText, group: "finance", label: "Rechnung" },
  siteContentItem,
  { key: "adminRetention", href: "/dashboard/admin/retention", icon: Archive, group: "content" },
  { key: "profilim", href: "/dashboard/profile", icon: UserCog, group: "account" },
];

const studentMenu: MenuItem[] = [
  { key: "dashboard", href: "/dashboard", icon: LayoutDashboard, group: "overview" },
  { key: "basvurularim", href: "/dashboard/applications", icon: FileText, group: "myCase" },
  { key: "belgelerim", href: "/dashboard/documents", icon: Upload, group: "myCase", badgeKey: "missingDocuments" },
  { key: "kurslarim", href: "/dashboard/courses", icon: GraduationCap, group: "myCase" },
  { key: "randevularim", href: "/dashboard/appointments", icon: CalendarCheck, group: "schedulingComms" },
  { key: "mesajlarim", href: "/dashboard/messages", icon: MessageSquare, group: "schedulingComms" },
  { key: "odemelerim", href: "/dashboard/payments", icon: CreditCard, group: "finance", badgeKey: "pendingPayments" },
  { key: "profilim", href: "/dashboard/profile", icon: UserCog, group: "account" },
];

function advisorMenu(contentAllowed: boolean): MenuItem[] {
  return [
    { key: "dashboard", href: "/dashboard/danisman", icon: LayoutDashboard, group: "overview" },
    { key: "advisorStudents", href: "/dashboard/danisman-ogrenciler", icon: Users, group: "clients" },
    { key: "advisorApplications", href: "/dashboard/basvurular", icon: FileText, group: "clients", translationNs: "applications", badgeKey: "pendingApplications" },
    { key: "kurslarim", href: "/dashboard/advisor-courses", icon: GraduationCap, group: "clients" },
    { key: "advisorAppointments", href: "/dashboard/danisman-randevular", icon: CalendarCheck, group: "schedulingComms" },
    { key: "advisorMessages", href: "/dashboard/danisman-mesajlar", icon: MessageSquare, group: "schedulingComms", badgeKey: "unreadMessages" },
    ...(contentAllowed ? [siteContentItem] : []),
    { key: "profilim", href: "/dashboard/profile", icon: UserCog, group: "account" },
  ];
}

export function getMenuItems(role: string | undefined, contentAllowed: boolean): MenuItem[] {
  if (role === "admin") return adminMenu;
  if (role === "consultant") return advisorMenu(contentAllowed);
  return studentMenu;
}

export function groupMenu(items: MenuItem[]): NavGroup[] {
  const groups: NavGroup[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.group === item.group) last.items.push(item);
    else groups.push({ group: item.group, items: [item] });
  }
  return groups;
}

const ROOT_EXACT = new Set(["/dashboard", "/dashboard/admin", "/dashboard/danisman"]);

export function isItemActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (ROOT_EXACT.has(href)) return false;
  return pathname.startsWith(href + "/");
}

/** Longest-href match, so exactly one item is active even on nested routes. */
export function findActiveItem(pathname: string, items: MenuItem[]): MenuItem | undefined {
  return items
    .filter((i) => isItemActive(pathname, i.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

export function isMessagePath(pathname: string): boolean {
  return pathname === "/dashboard/messages" || pathname === "/dashboard/danisman-mesajlar";
}

export const MESSAGES_ROUTE: Partial<Record<NavRole, string>> = {
  consultant: "/dashboard/danisman-mesajlar",
  student: "/dashboard/messages",
};
