import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function err(message: string, status = 400) {
  return json({ error: message }, status);
}

function parsePagination(url: URL) {
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("page_size") || "20")));
  const search = url.searchParams.get("search") || "";
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, search, from, to };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return err("Unauthorized", 401);

  const authClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data: { user }, error: userError } = await authClient.auth.getUser();
  if (userError || !user) return err("Unauthorized", 401);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: roleData } = await supabase.rpc("get_user_role", { _user_id: user.id });
  const role = roleData || "employee";
  const isHRAdmin = role === "super_admin" || role === "hr";
  const isManager = role === "manager" || role === "director";

  // Get employee ID for current user
  const { data: empData } = await supabase.from("employees").select("id").eq("user_id", user.id).maybeSingle();
  const employeeId = empData?.id;

  const url = new URL(req.url);
  const resource = url.searchParams.get("resource") || "courses";
  const id = url.searchParams.get("id");

  try {
    // ─── COURSES ───
    if (resource === "courses") {
      if (req.method === "GET") {
        if (id) {
          const { data, error } = await supabase
            .from("courses")
            .select("*, departments(name), course_modules(*, course_lessons(*))")
            .eq("id", id)
            .single();
          if (error) return err(error.message);
          return json(data);
        }
        const { search, from, to } = parsePagination(url);
        const department = url.searchParams.get("department_id");
        const difficulty = url.searchParams.get("difficulty_level");
        const category = url.searchParams.get("skill_category");

        let query = supabase.from("courses").select("*, departments(name)", { count: "exact" });
        if (!isHRAdmin) query = query.eq("is_published", true);
        if (search) query = query.ilike("title", `%${search}%`);
        if (department) query = query.eq("department_id", department);
        if (difficulty) query = query.eq("difficulty_level", difficulty);
        if (category) query = query.eq("skill_category", category);
        query = query.order("created_at", { ascending: false }).range(from, to);

        const { data, error, count } = await query;
        if (error) return err(error.message);
        return json({ data: data || [], total: count || 0 });
      }

      if (req.method === "POST") {
        if (!isHRAdmin) return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase.from("courses").insert({ ...body, created_by: user.id }).select().single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      if (req.method === "PUT") {
        if (!isHRAdmin) return err("Forbidden", 403);
        if (!id) return err("ID required");
        const body = await req.json();
        const { data, error } = await supabase.from("courses").update(body).eq("id", id).select().single();
        if (error) return err(error.message);
        return json(data);
      }

      if (req.method === "DELETE") {
        if (!isHRAdmin) return err("Forbidden", 403);
        if (!id) return err("ID required");
        const { error } = await supabase.from("courses").delete().eq("id", id);
        if (error) return err(error.message);
        return json({ success: true });
      }
    }

    // ─── MODULES ───
    if (resource === "modules") {
      if (req.method === "GET") {
        const courseId = url.searchParams.get("course_id");
        if (!courseId) return err("course_id required");
        const { data, error } = await supabase
          .from("course_modules")
          .select("*, course_lessons(*)")
          .eq("course_id", courseId)
          .order("sort_order");
        if (error) return err(error.message);
        return json({ data: data || [], total: data?.length || 0 });
      }
      if (req.method === "POST") {
        if (!isHRAdmin) return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase.from("course_modules").insert(body).select().single();
        if (error) return err(error.message);
        return json(data, 201);
      }
      if (req.method === "PUT") {
        if (!isHRAdmin) return err("Forbidden", 403);
        if (!id) return err("ID required");
        const body = await req.json();
        const { data, error } = await supabase.from("course_modules").update(body).eq("id", id).select().single();
        if (error) return err(error.message);
        return json(data);
      }
      if (req.method === "DELETE") {
        if (!isHRAdmin) return err("Forbidden", 403);
        if (!id) return err("ID required");
        const { error } = await supabase.from("course_modules").delete().eq("id", id);
        if (error) return err(error.message);
        return json({ success: true });
      }
    }

    // ─── LESSONS ───
    if (resource === "lessons") {
      if (req.method === "POST") {
        if (!isHRAdmin) return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase.from("course_lessons").insert(body).select().single();
        if (error) return err(error.message);
        return json(data, 201);
      }
      if (req.method === "PUT") {
        if (!isHRAdmin) return err("Forbidden", 403);
        if (!id) return err("ID required");
        const body = await req.json();
        const { data, error } = await supabase.from("course_lessons").update(body).eq("id", id).select().single();
        if (error) return err(error.message);
        return json(data);
      }
      if (req.method === "DELETE") {
        if (!isHRAdmin) return err("Forbidden", 403);
        if (!id) return err("ID required");
        const { error } = await supabase.from("course_lessons").delete().eq("id", id);
        if (error) return err(error.message);
        return json({ success: true });
      }
    }

    // ─── ASSIGNMENTS ───
    if (resource === "assignments") {
      if (req.method === "GET") {
        const { search, from, to } = parsePagination(url);
        const courseId = url.searchParams.get("course_id");
        const assigneeId = url.searchParams.get("employee_id");
        const status = url.searchParams.get("status");

        let query = supabase.from("course_assignments")
          .select("*, courses(title, skill_category, difficulty_level, duration_hours), employees(name)", { count: "exact" });

        if (!isHRAdmin && !isManager) {
          if (!employeeId) return json({ data: [], total: 0 });
          query = query.eq("employee_id", employeeId);
        } else if (isManager && !isHRAdmin) {
          const { data: teamIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: user.id });
          const ids = teamIds?.map((r: any) => r) || [];
          if (employeeId) ids.push(employeeId);
          query = query.in("employee_id", ids);
        }

        if (courseId) query = query.eq("course_id", courseId);
        if (assigneeId) query = query.eq("employee_id", assigneeId);
        if (status) query = query.eq("status", status);
        if (search) query = query.ilike("courses.title", `%${search}%`);
        query = query.order("created_at", { ascending: false }).range(from, to);

        const { data, error, count } = await query;
        if (error) return err(error.message);
        return json({ data: data || [], total: count || 0 });
      }

      if (req.method === "POST") {
        if (!isHRAdmin && !isManager) return err("Forbidden", 403);
        const body = await req.json();
        const assignments = Array.isArray(body.employee_ids)
          ? body.employee_ids.map((eid: string) => ({
              course_id: body.course_id,
              employee_id: eid,
              assigned_by: user.id,
              due_date: body.due_date || null,
            }))
          : [{ ...body, assigned_by: user.id }];

        const { data, error } = await supabase.from("course_assignments").upsert(assignments, { onConflict: "course_id,employee_id" }).select();
        if (error) return err(error.message);

        // Send notifications
        for (const a of assignments) {
          const { data: emp } = await supabase.from("employees").select("user_id, name").eq("id", a.employee_id).single();
          const { data: course } = await supabase.from("courses").select("title").eq("id", a.course_id).single();
          if (emp?.user_id) {
            await supabase.from("notifications").insert({
              user_id: emp.user_id,
              title: "New Training Assigned",
              message: `You have been assigned the course "${course?.title}". Please complete it${body.due_date ? ` by ${body.due_date}` : ''}.`,
              type: "task",
            });
          }
        }

        return json(data, 201);
      }

      if (req.method === "DELETE") {
        if (!isHRAdmin && !isManager) return err("Forbidden", 403);
        if (!id) return err("ID required");
        const { error } = await supabase.from("course_assignments").delete().eq("id", id);
        if (error) return err(error.message);
        return json({ success: true });
      }
    }

    // ─── PROGRESS ───
    if (resource === "progress") {
      if (req.method === "GET") {
        const courseId = url.searchParams.get("course_id");
        const empId = url.searchParams.get("employee_id") || employeeId;
        if (!courseId) return err("course_id required");
        if (!empId) {
          // User has no linked employee record (e.g. HR/admin) — return empty progress
          return json({ total_lessons: 0, completed_lessons: 0, completion_pct: 0, lessons: [] });
        }

        // Get all lessons for the course
        const { data: modules } = await supabase
          .from("course_modules")
          .select("id, course_lessons(id)")
          .eq("course_id", courseId);

        const lessonIds = modules?.flatMap(m => m.course_lessons?.map((l: any) => l.id) || []) || [];

        const { data: progress } = await supabase
          .from("lesson_progress")
          .select("*")
          .eq("employee_id", empId)
          .in("lesson_id", lessonIds);

        const totalLessons = lessonIds.length;
        const completedLessons = progress?.filter(p => p.status === "completed").length || 0;
        const completionPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

        return json({
          total_lessons: totalLessons,
          completed_lessons: completedLessons,
          completion_pct: completionPct,
          lessons: progress || [],
        });
      }

      if (req.method === "POST") {
        if (!employeeId) return err("Employee not found");
        const body = await req.json();
        const { lesson_id, status } = body;

        const progressData: any = {
          lesson_id,
          employee_id: employeeId,
          status,
        };
        if (status === "in_progress" && !body.started_at) progressData.started_at = new Date().toISOString();
        if (status === "completed") progressData.completed_at = new Date().toISOString();

        const { data, error } = await supabase
          .from("lesson_progress")
          .upsert(progressData, { onConflict: "lesson_id,employee_id" })
          .select()
          .single();
        if (error) return err(error.message);

        // Check if all lessons in course are completed → auto-complete assignment & issue certificate
        if (status === "completed") {
          const { data: lesson } = await supabase.from("course_lessons").select("module_id").eq("id", lesson_id).single();
          if (lesson) {
            const { data: mod } = await supabase.from("course_modules").select("course_id").eq("id", lesson.module_id).single();
            if (mod) {
              const courseId = mod.course_id;
              const { data: allModules } = await supabase.from("course_modules").select("id, course_lessons(id)").eq("course_id", courseId);
              const allLessonIds = allModules?.flatMap(m => m.course_lessons?.map((l: any) => l.id) || []) || [];

              const { data: allProgress } = await supabase
                .from("lesson_progress")
                .select("status")
                .eq("employee_id", employeeId)
                .in("lesson_id", allLessonIds)
                .eq("status", "completed");

              if (allProgress?.length === allLessonIds.length) {
                // Mark assignment completed
                await supabase
                  .from("course_assignments")
                  .update({ status: "completed", completed_at: new Date().toISOString() })
                  .eq("course_id", courseId)
                  .eq("employee_id", employeeId);

                // Issue certificate
                const certNum = `CERT-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
                await supabase.from("course_certificates").upsert({
                  course_id: courseId,
                  employee_id: employeeId,
                  certificate_number: certNum,
                }, { onConflict: "course_id,employee_id" });

                // Update employee skills
                const { data: course } = await supabase.from("courses").select("skill_category, title").eq("id", courseId).single();
                if (course) {
                  await supabase.from("employee_skills").upsert({
                    employee_id: employeeId,
                    skill_name: course.skill_category,
                    proficiency_level: "intermediate",
                    acquired_from_course_id: courseId,
                  }, { onConflict: "employee_id,skill_name" });

                  // Notify
                  const { data: emp } = await supabase.from("employees").select("user_id").eq("id", employeeId).single();
                  if (emp?.user_id) {
                    await supabase.from("notifications").insert({
                      user_id: emp.user_id,
                      title: "Certificate Issued",
                      message: `Congratulations! You've completed "${course.title}" and earned a certificate.`,
                      type: "task",
                    });
                  }
                }
              }
            }
          }
        }

        return json(data);
      }
    }

    // ─── CERTIFICATES ───
    if (resource === "certificates") {
      if (req.method === "GET") {
        const empId = url.searchParams.get("employee_id") || employeeId;
        let query = supabase.from("course_certificates")
          .select("*, courses(title, skill_category), employees(name)", { count: "exact" });

        if (!isHRAdmin && !isManager) {
          query = query.eq("employee_id", empId);
        } else if (url.searchParams.get("employee_id")) {
          query = query.eq("employee_id", url.searchParams.get("employee_id"));
        }

        query = query.order("issued_at", { ascending: false });
        const { data, error, count } = await query;
        if (error) return err(error.message);
        return json({ data: data || [], total: count || 0 });
      }
    }

    // ─── SKILLS ───
    if (resource === "skills") {
      if (req.method === "GET") {
        const empId = url.searchParams.get("employee_id") || employeeId;
        let query = supabase.from("employee_skills")
          .select("*, courses(title)", { count: "exact" });

        if (!isHRAdmin && !isManager) {
          query = query.eq("employee_id", empId);
        } else if (url.searchParams.get("employee_id")) {
          query = query.eq("employee_id", url.searchParams.get("employee_id"));
        }

        const { data, error, count } = await query;
        if (error) return err(error.message);
        return json({ data: data || [], total: count || 0 });
      }
    }

    // ─── DASHBOARD ───
    if (resource === "dashboard") {
      if (req.method === "GET") {
        const { count: totalCourses } = await supabase.from("courses").select("*", { count: "exact", head: true }).eq("is_published", true);
        const { count: totalAssignments } = await supabase.from("course_assignments").select("*", { count: "exact", head: true });
        const { count: completedAssignments } = await supabase.from("course_assignments").select("*", { count: "exact", head: true }).eq("status", "completed");
        const { count: totalCerts } = await supabase.from("course_certificates").select("*", { count: "exact", head: true });

        // Active learners (unique employees with in-progress assignments)
        const { data: activeLearners } = await supabase
          .from("course_assignments")
          .select("employee_id")
          .eq("status", "in_progress");
        const uniqueActive = new Set(activeLearners?.map(a => a.employee_id) || []).size;

        // Overdue assignments
        const { count: overdueCount } = await supabase
          .from("course_assignments")
          .select("*", { count: "exact", head: true })
          .neq("status", "completed")
          .lt("due_date", new Date().toISOString().split("T")[0]);

        return json({
          total_courses: totalCourses || 0,
          total_assignments: totalAssignments || 0,
          completed_assignments: completedAssignments || 0,
          completion_rate: totalAssignments ? Math.round(((completedAssignments || 0) / totalAssignments) * 100) : 0,
          active_learners: uniqueActive,
          total_certificates: totalCerts || 0,
          overdue_assignments: overdueCount || 0,
        });
      }
    }

    return err("Not found", 404);
  } catch (e) {
    return err(e.message || "Internal error", 500);
  }
});
