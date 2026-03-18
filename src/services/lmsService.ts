import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function callLMS<T>(method: string, resource: string, params?: Record<string, string>, body?: unknown): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`https://${PROJECT_ID}.supabase.co/functions/v1/lms`);
  url.searchParams.set("resource", resource);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v) url.searchParams.set(k, v);
    }
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export interface Course {
  id: string;
  title: string;
  description: string | null;
  department_id: string | null;
  skill_category: string;
  difficulty_level: string;
  duration_hours: number;
  instructor: string | null;
  thumbnail_url: string | null;
  is_published: boolean;
  is_mandatory: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  departments?: { name: string } | null;
  course_modules?: CourseModule[];
}

export interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  sort_order: number;
  course_lessons?: CourseLesson[];
}

export interface CourseLesson {
  id: string;
  module_id: string;
  title: string;
  content_type: string;
  content_url: string | null;
  content_text: string | null;
  duration_minutes: number;
  sort_order: number;
}

export interface CourseAssignment {
  id: string;
  course_id: string;
  employee_id: string;
  assigned_by: string;
  due_date: string | null;
  status: string;
  completed_at: string | null;
  created_at: string;
  courses?: { title: string; skill_category: string; difficulty_level: string; duration_hours: number };
  employees?: { name: string };
}

export interface CourseCertificate {
  id: string;
  course_id: string;
  employee_id: string;
  certificate_number: string;
  issued_at: string;
  courses?: { title: string; skill_category: string };
  employees?: { name: string };
}

export interface EmployeeSkill {
  id: string;
  employee_id: string;
  skill_name: string;
  proficiency_level: string;
  acquired_from_course_id: string | null;
  acquired_at: string;
  courses?: { title: string } | null;
}

export interface LMSDashboard {
  total_courses: number;
  total_assignments: number;
  completed_assignments: number;
  completion_rate: number;
  active_learners: number;
  total_certificates: number;
  overdue_assignments: number;
}

export interface CourseProgress {
  total_lessons: number;
  completed_lessons: number;
  completion_pct: number;
  lessons: Array<{ lesson_id: string; status: string; completed_at: string | null }>;
}

export const lmsService = {
  // Courses
  getCourses: (params?: Record<string, string>) =>
    callLMS<{ data: Course[]; total: number }>("GET", "courses", params),
  getCourse: (id: string) =>
    callLMS<Course>("GET", "courses", { id }),
  createCourse: (body: Partial<Course>) =>
    callLMS<Course>("POST", "courses", undefined, body),
  updateCourse: (id: string, body: Partial<Course>) =>
    callLMS<Course>("PUT", "courses", { id }, body),
  deleteCourse: (id: string) =>
    callLMS<{ success: boolean }>("DELETE", "courses", { id }),

  // Modules
  getModules: (courseId: string) =>
    callLMS<{ data: CourseModule[]; total: number }>("GET", "modules", { course_id: courseId }),
  createModule: (body: Partial<CourseModule>) =>
    callLMS<CourseModule>("POST", "modules", undefined, body),
  updateModule: (id: string, body: Partial<CourseModule>) =>
    callLMS<CourseModule>("PUT", "modules", { id }, body),
  deleteModule: (id: string) =>
    callLMS<{ success: boolean }>("DELETE", "modules", { id }),

  // Lessons
  createLesson: (body: Partial<CourseLesson>) =>
    callLMS<CourseLesson>("POST", "lessons", undefined, body),
  updateLesson: (id: string, body: Partial<CourseLesson>) =>
    callLMS<CourseLesson>("PUT", "lessons", { id }, body),
  deleteLesson: (id: string) =>
    callLMS<{ success: boolean }>("DELETE", "lessons", { id }),

  // Assignments
  getAssignments: (params?: Record<string, string>) =>
    callLMS<{ data: CourseAssignment[]; total: number }>("GET", "assignments", params),
  createAssignment: (body: { course_id: string; employee_ids: string[]; due_date?: string }) =>
    callLMS<CourseAssignment[]>("POST", "assignments", undefined, body),
  deleteAssignment: (id: string) =>
    callLMS<{ success: boolean }>("DELETE", "assignments", { id }),

  // Progress
  getProgress: (courseId: string, employeeId?: string) =>
    callLMS<CourseProgress>("GET", "progress", { course_id: courseId, ...(employeeId ? { employee_id: employeeId } : {}) }),
  updateProgress: (lessonId: string, status: string) =>
    callLMS<any>("POST", "progress", undefined, { lesson_id: lessonId, status }),

  // Certificates
  getCertificates: (params?: Record<string, string>) =>
    callLMS<{ data: CourseCertificate[]; total: number }>("GET", "certificates", params),

  // Skills
  getSkills: (params?: Record<string, string>) =>
    callLMS<{ data: EmployeeSkill[]; total: number }>("GET", "skills", params),

  // Dashboard
  getDashboard: () =>
    callLMS<LMSDashboard>("GET", "dashboard"),
};
