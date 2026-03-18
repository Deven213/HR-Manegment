import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
function err(msg: string, status = 400) {
  return json({ error: msg }, status);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return err("Unauthorized", 401);

    const token = authHeader.replace("Bearer ", "");
    const authClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: claimsData, error: authErr } = await authClient.auth.getClaims(token);
    const userId = claimsData?.claims?.sub;
    if (authErr || !userId) return err("Unauthorized", 401);
    const user = { id: userId };

    // Get user role and employee record
    const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", user.id).single();
    const role = roleData?.role || "employee";

    const { data: empData } = await supabase.from("employees").select("id, name, department_id, manager_id, allowed_leaves_per_month").eq("user_id", user.id).single();

    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    const action = url.searchParams.get("action");

    // ── GET ─────────────────────────────────────────────
    if (req.method === "GET") {
      // If employee/manager has no employee record, return empty
      if ((role === "employee" || role === "manager") && !empData) {
        return json({ data: [], total: 0 });
      }

      const page = parseInt(url.searchParams.get("page") || "1");
      const pageSize = parseInt(url.searchParams.get("page_size") || "20");
      const search = url.searchParams.get("search") || "";
      const dateFilter = url.searchParams.get("date");
      const deptFilter = url.searchParams.get("department_id");
      const statusFilter = url.searchParams.get("status");

      let query = supabase.from("attendance").select("*, employees!inner(name, department_id, departments:department_id(name))", { count: "exact" });

      // Role-based filtering
      if (role === "employee") {
        query = query.eq("employee_id", empData.id);
      } else if (role === "manager") {
        const { data: teamIds } = await supabase.from("employees").select("id").eq("manager_id", empData.id);
        const ids = [empData.id, ...(teamIds || []).map((t: any) => t.id)];
        query = query.in("employee_id", ids);
      }
      // HR/super_admin/director see all

      if (search) query = query.ilike("employees.name", `%${search}%`);
      if (dateFilter) query = query.eq("date", dateFilter);
      if (deptFilter) query = query.eq("employees.department_id", deptFilter);
      if (statusFilter) query = query.eq("status", statusFilter);

      query = query.order("date", { ascending: false }).order("check_in_time", { ascending: false });
      const from = (page - 1) * pageSize;
      query = query.range(from, from + pageSize - 1);

      const { data, count, error } = await query;
      if (error) return err(error.message);
      return json({ data: data || [], total: count || 0 });
    }

    // ── POST: Check-in or Check-out ─────────────────────
    if (req.method === "POST") {
      if (!empData) return err("Employee record not found", 404);

      // Check-in
      if (action === "check-in") {
        const today = new Date().toISOString().split("T")[0];

        // Check if already checked in today
        const { data: existing } = await supabase.from("attendance").select("id").eq("employee_id", empData.id).eq("date", today).single();
        if (existing) return err("Already checked in today");

        const { data, error } = await supabase.from("attendance").insert({
          employee_id: empData.id,
          date: today,
          check_in_time: new Date().toISOString(),
          status: "present",
        }).select("*, employees(name)").single();

        if (error) return err(error.message);
        return json(data, 201);
      }

      // Check-out
      if (action === "check-out") {
        const today = new Date().toISOString().split("T")[0];

        const { data: record } = await supabase.from("attendance").select("*").eq("employee_id", empData.id).eq("date", today).single();
        if (!record) return err("No check-in found for today");
        if (record.check_out_time) return err("Already checked out today");

        const checkOut = new Date();
        const checkIn = new Date(record.check_in_time);
        const hoursWorked = Math.round(((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60)) * 100) / 100;

        const MIN_HOURS = 9;
        const leaveDeducted = hoursWorked < MIN_HOURS;
        const status = leaveDeducted ? "leave_deducted" : "present";

        // Update attendance record
        const { data: updated, error: updErr } = await supabase.from("attendance").update({
          check_out_time: checkOut.toISOString(),
          total_working_hours: hoursWorked,
          status,
          leave_deducted: leaveDeducted,
        }).eq("id", record.id).select("*, employees(name)").single();

        if (updErr) return err(updErr.message);

        // Always send checkout summary notification
        await supabase.from("notifications").insert({
          user_id: user.id,
          type: "task",
          title: "Checked Out – Day Summary",
          message: `You worked ${hoursWorked.toFixed(1)} hours today (${today}). ${hoursWorked < MIN_HOURS ? "⚠️ Below minimum " + MIN_HOURS + "h." : "✅ Good job!"} Don't forget to fill your timesheet!`,
        });

        // If under minimum hours, deduct leave and send additional warning
        if (leaveDeducted) {
          const newBalance = Math.max(0, empData.allowed_leaves_per_month - 1);
          await supabase.from("employees").update({ allowed_leaves_per_month: newBalance }).eq("id", empData.id);

          await supabase.from("notifications").insert({
            user_id: user.id,
            type: "leave",
            title: "Leave Deducted – Insufficient Hours",
            message: `You worked ${hoursWorked.toFixed(1)}h on ${today}, below the required ${MIN_HOURS}h. 1 leave deducted. Remaining: ${newBalance}.`,
          });
        }

        return json(updated);
      }

      return err("Invalid action. Use ?action=check-in or ?action=check-out");
    }

    return err("Method not allowed", 405);
  } catch (e) {
    return err(e.message || "Internal error", 500);
  }
});
