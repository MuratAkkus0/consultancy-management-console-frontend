"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import { GraduationCap, Clock, Calendar, Users, ExternalLink, Link as LinkIcon, Loader2 } from "lucide-react";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import EmptyState from "@/app/dashboard/_component/EmptyState";
import { loadMyCourses } from "@/lib/courseStore";
import { ApiError } from "@/lib/api/client";
import type { ApiCourse } from "@/types/crm";

export default function CoursesPage() {
  const t = useTranslations("coursePage");
  const [courses, setCourses] = useState<ApiCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadMyCourses(1, 100)
      .then((res) => setCourses(res.data))
      .catch((e) => setError(e instanceof ApiError ? e.message : "Kurslar yüklenemedi."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle namespace="coursePage" helpKey="memberCourses" />

      {error && (
        <div className="bg-red-50 text-red-700 text-sm font-medium px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {courses.length === 0 ? (
        <EmptyState message={t("empty")} />
      ) : (
        <div className="space-y-4">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition-all"
            >
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{course.courseName}</h3>
                  {course.level && (
                    <p className="text-gray-500 text-sm">{course.level}</p>
                  )}
                  {course.courseDescription && (
                    <p className="text-xs text-gray-400 mt-1">{course.courseDescription}</p>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 bg-green-100 text-green-700 rounded-full">
                  <GraduationCap className="w-3 h-3" />
                  Aktif
                </span>
              </div>

              <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-500">
                {course.startDate && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {course.startDate}{course.endDate ? ` - ${course.endDate}` : ""}
                  </span>
                )}
                {course.schedule && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {course.schedule}
                  </span>
                )}
                {course.consultant && (
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {course.consultant.firstName} {course.consultant.lastName}
                  </span>
                )}
              </div>

              {course.meetingLink && (
                <div className="mt-3">
                  <a
                    href={course.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg px-3 py-1.5 transition-colors"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    Toplantıya Katıl
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
