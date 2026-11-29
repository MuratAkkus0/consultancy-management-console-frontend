"use client";

import type { ReactNode } from "react";
import { Calendar, Clock, Users } from "lucide-react";
import type { ApiCourse } from "@/types/crm";

interface CourseCardProps {
  course: ApiCourse;
  badge?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
}

export function CourseCard({ course, badge, actions, footer }: CourseCardProps) {
  return (
    <div className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition-all">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-gray-900 break-words">{course.courseName}</h3>
          {course.level && (
            <p className="text-gray-500 text-sm">{course.level}</p>
          )}
          {course.courseDescription && (
            <p className="text-xs text-gray-400 mt-1 line-clamp-1">{course.courseDescription}</p>
          )}
        </div>
        {badge}
      </div>

      <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-500">
        {(course.startDate || course.endDate) && (
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {course.startDate || "–"}{course.endDate ? ` - ${course.endDate}` : ""}
          </span>
        )}
        {course.schedule && (
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {course.schedule}
          </span>
        )}
        {course.consultant ? (
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {course.consultant.firstName} {course.consultant.lastName}
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            <span className="italic text-gray-400">Atanmamış</span>
          </span>
        )}
      </div>

      {footer && <div className="mt-4 border-t border-gray-100 pt-4">{footer}</div>}

      {actions && <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2">{actions}</div>}
    </div>
  );
}
