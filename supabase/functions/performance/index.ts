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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return err("Unauthorized", 401);

  const authClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data: { user: authUser }, error: userError } = await authClient.auth.getUser();
  if (userError || !authUser) return err("Unauthorized", 401);

  const userId = authUser.id;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: roleData } = await supabase.rpc("get_user_role", { _user_id: userId });
  const role = roleData as string | null;

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const action = url.searchParams.get("action");
  const yearParam = url.searchParams.get("year") || String(new Date().getFullYear());
  const year = parseInt(yearParam);

  try {
    switch (req.method) {
      case "GET": {
        if (action === "dashboard") {
          return await handleDashboard(supabase, role, userId, year);
        }
        if (action === "appraisal-report") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          return await handleAppraisalReport(supabase, year);
        }
        // Get goals
        if (id) {
          const { data, error } = await supabase
            .from("employee_goals")
            .select("*, employees(name)")
            .eq("id", id)
            .single();
          if (error) return err(error.message, 404);
          return json(data);
        }

        const employeeId = url.searchParams.get("employee_id");
        let query = supabase
          .from("employee_goals")
          .select("*, employees(name)", { count: "exact" })
          .eq("year", year)
          .order("created_at", { ascending: false });

        if (role === "employee") {
          const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: userId });
          if (empId) query = query.eq("employee_id", empId);
          else return json({ data: [], total: 0 });
        } else if (employeeId) {
          query = query.eq("employee_id", employeeId);
        }

        const { data, error, count } = await query;
        if (error) return err(error.message);
        return json({ data: data || [], total: count || 0 });
      }

      case "POST": {
        if (action === "calculate") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          return await calculatePerformance(supabase, year);
        }

        if (role === "employee") return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase
          .from("employee_goals")
          .insert({ ...body, year })
          .select("*, employees(name)")
          .single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      case "PUT": {
        if (!id) return err("ID required");
        if (role === "employee") return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase
          .from("employee_goals")
          .update(body)
          .eq("id", id)
          .select("*, employees(name)")
          .single();
        if (error) return err(error.message);
        return json(data);
      }

      case "DELETE": {
        if (!id) return err("ID required");
        if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
        const { error } = await supabase.from("employee_goals").delete().eq("id", id);
        if (error) return err(error.message);
        return json({ success: true });
      }

      default:
        return err("Method not allowed", 405);
    }
  } catch (e) {
    return err(e.message, 500);
  }
});

async function handleDashboard(
  supabase: ReturnType<typeof createClient>,
  role: string | null,
  userId: string,
  year: number
) {
  let employees: any[] = [];

  if (role === "employee") {
    const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: userId });
    if (empId) {
      const { data } = await supabase
        .from("employees")
        .select("id, name, employee_id, departments(name), avatar_url")
        .eq("id", empId);
      employees = data || [];
    }
  } else if (role === "manager") {
    const { data: managedIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: userId });
    const { data: ownEmpId } = await supabase.rpc("get_employee_id_for_user", { _user_id: userId });
    const allIds = [...(managedIds || [])];
    if (ownEmpId) allIds.push(ownEmpId);
    if (allIds.length > 0) {
      const { data } = await supabase
        .from("employees")
        .select("id, name, employee_id, departments(name), avatar_url")
        .in("id", allIds);
      employees = data || [];
    }
  } else {
    // HR / super_admin
    const { data } = await supabase
      .from("employees")
      .select("id, name, employee_id, departments(name), avatar_url")
      .eq("status", "active");
    employees = data || [];
  }

  // Get goals for these employees
  const empIds = employees.map((e: any) => e.id);
  let goals: any[] = [];
  if (empIds.length > 0) {
    const { data } = await supabase
      .from("employee_goals")
      .select("*")
      .in("employee_id", empIds)
      .eq("year", year);
    goals = data || [];
  }

  // Get tasks for these employees
  let tasks: any[] = [];
  if (empIds.length > 0) {
    const { data } = await supabase
      .from("tasks")
      .select("id, status, assigned_to")
      .in("assigned_to", empIds);
    tasks = data || [];
  }

  // Get attendance for these employees (current year)
  let attendance: any[] = [];
  if (empIds.length > 0) {
    const startOfYear = `${year}-01-01`;
    const endOfYear = `${year}-12-31`;
    const { data } = await supabase
      .from("attendance")
      .select("employee_id, status")
      .in("employee_id", empIds)
      .gte("date", startOfYear)
      .lte("date", endOfYear);
    attendance = data || [];
  }

  // Get performance summaries
  let summaries: any[] = [];
  if (empIds.length > 0) {
    const { data } = await supabase
      .from("performance_summaries")
      .select("*")
      .in("employee_id", empIds)
      .eq("year", year);
    summaries = data || [];
  }

  // Build per-employee performance data
  const result = employees.map((emp: any) => {
    const empGoals = goals.filter((g: any) => g.employee_id === emp.id);
    const empTasks = tasks.filter((t: any) => t.assigned_to === emp.id);
    const empAttendance = attendance.filter((a: any) => a.employee_id === emp.id);
    const summary = summaries.find((s: any) => s.employee_id === emp.id);

    // Goal progress: weighted average of (current_value / target_value) * 100
    let goalProgress = 0;
    if (empGoals.length > 0) {
      const totalWeight = empGoals.reduce((s: number, g: any) => s + g.weight, 0);
      const weightedSum = empGoals.reduce((s: number, g: any) => {
        const pct = Math.min(100, (g.current_value / g.target_value) * 100);
        return s + pct * g.weight;
      }, 0);
      goalProgress = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
    }

    // Task completion rate
    const totalTasks = empTasks.length;
    const doneTasks = empTasks.filter((t: any) => t.status === "done").length;
    const taskRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    // Attendance rate
    const totalAttendance = empAttendance.length;
    const presentDays = empAttendance.filter((a: any) => a.status === "present").length;
    const attendanceRate = totalAttendance > 0 ? Math.round((presentDays / totalAttendance) * 100) : 0;

    // Overall: weighted composite (40% goals, 40% tasks, 20% attendance)
    const overall = Math.round(goalProgress * 0.4 + taskRate * 0.4 + attendanceRate * 0.2);

    return {
      employee: emp,
      goals: empGoals,
      goalProgress,
      taskRate,
      attendanceRate,
      overallScore: overall,
      totalTasks,
      doneTasks,
      totalGoals: empGoals.length,
      completedGoals: empGoals.filter((g: any) => g.status === "completed").length,
      summary,
    };
  });

  return json(result);
}

async function calculatePerformance(
  supabase: ReturnType<typeof createClient>,
  year: number
) {
  // Fetch all active employees
  const { data: employees } = await supabase
    .from("employees")
    .select("id")
    .eq("status", "active");

  if (!employees || employees.length === 0) return json({ message: "No employees found" });

  const empIds = employees.map((e: any) => e.id);

  const { data: goals } = await supabase
    .from("employee_goals")
    .select("*")
    .in("employee_id", empIds)
    .eq("year", year);

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id, status, assigned_to")
    .in("assigned_to", empIds);

  const startOfYear = `${year}-01-01`;
  const endOfYear = `${year}-12-31`;
  const { data: attendance } = await supabase
    .from("attendance")
    .select("employee_id, status")
    .in("employee_id", empIds)
    .gte("date", startOfYear)
    .lte("date", endOfYear);

  let upsertCount = 0;
  for (const emp of employees) {
    const empGoals = (goals || []).filter((g: any) => g.employee_id === emp.id);
    const empTasks = (tasks || []).filter((t: any) => t.assigned_to === emp.id);
    const empAttendance = (attendance || []).filter((a: any) => a.employee_id === emp.id);

    let goalProgress = 0;
    if (empGoals.length > 0) {
      const totalWeight = empGoals.reduce((s: number, g: any) => s + g.weight, 0);
      const weightedSum = empGoals.reduce((s: number, g: any) => {
        const pct = Math.min(100, (g.current_value / g.target_value) * 100);
        return s + pct * g.weight;
      }, 0);
      goalProgress = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
    }

    const totalTasks = empTasks.length;
    const doneTasks = empTasks.filter((t: any) => t.status === "done").length;
    const taskRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const totalAtt = empAttendance.length;
    const presentDays = empAttendance.filter((a: any) => a.status === "present").length;
    const attendanceRate = totalAtt > 0 ? Math.round((presentDays / totalAtt) * 100) : 0;

    const overall = Math.round(goalProgress * 0.4 + taskRate * 0.4 + attendanceRate * 0.2);

    await supabase.from("performance_summaries").upsert(
      {
        employee_id: emp.id,
        year,
        overall_score: overall,
        task_completion_rate: taskRate,
        goal_completion_rate: goalProgress,
        attendance_rate: attendanceRate,
        status: "calculated",
      },
      { onConflict: "employee_id,year" }
    );
    upsertCount++;
  }

  return json({ message: `Performance calculated for ${upsertCount} employees`, count: upsertCount });
}

async function handleAppraisalReport(
  supabase: ReturnType<typeof createClient>,
  year: number
) {
  const { data: summaries } = await supabase
    .from("performance_summaries")
    .select("*, employees:employee_id(name, employee_id, departments(name))")
    .eq("year", year)
    .order("overall_score", { ascending: false });

  return json(summaries || []);
}
