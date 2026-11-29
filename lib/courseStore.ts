import type { ApiCourse } from "@/types/crm";
import {
  getCourses as apiGetCourses,
  getCourseById as apiGetCourseById,
  getMyCourses as apiGetMyCourses,
} from "./api/courses";

let coursesCache: ApiCourse[] = [];
let cachePage = 1;
let cacheLimit = 100;

export async function loadCourses(
  page = 1,
  limit = 20,
  consultantId?: string
): Promise<{ data: ApiCourse[]; total: number }> {
  const res = await apiGetCourses(page, limit, consultantId);
  coursesCache = res.data;
  cachePage = res.pagination.page;
  cacheLimit = res.pagination.limit;
  return { data: res.data, total: res.pagination.total };
}

export function getAllCourses(): ApiCourse[] {
  return coursesCache;
}

export async function loadCourseById(id: string): Promise<ApiCourse> {
  return apiGetCourseById(id);
}

export async function loadMyCourses(
  page = 1,
  limit = 20
): Promise<{ data: ApiCourse[]; total: number }> {
  const res = await apiGetMyCourses(page, limit);
  return { data: res.data, total: res.pagination.total };
}

export function clearCourseCache(): void {
  coursesCache = [];
}
