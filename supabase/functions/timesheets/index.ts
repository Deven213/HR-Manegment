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

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", user.id).single();
    const role = roleData?.role || "employee";

    const { data: empData } = await supabase.from("employees").select("id, name, manager_id").eq("user_id", user.id).single();

    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    const action = url.searchParams.get("action");

    // ── GET ─────────────────────────────────────────────
    if (req.method === "GET") {
      // Get entries for a specific timesheet
      if (action === "entries" && id) {
        const { data, error } = await supabase
          .from("timesheet_entries")
          .select("*, projects(name)")
          .eq("timesheet_id", id)
          .order("date", { ascending: true });
        if (error) return err(error.message);
        return json({ data, total: data?.length || 0 });
      }

      // Get summary stats
      if (action === "summary") {
        if (!empData) return json({ daily: 0, weekly: 0, monthly: 0, pending: 0 });
        
        const today = new Date().toISOString().split("T")[0];
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - weekStart.getDay());
        const monthStart = new Date();
        monthStart.setDate(1);

        // Daily hours
        const { data: dailyData } = await supabase
          .from("timesheet_entries")
          .select("hours_worked")
          .eq("employee_id", empData.id)
          .eq("date", today);
        const daily = dailyData?.reduce((s, e) => s + Number(e.hours_worked), 0) || 0;

        // Weekly hours
        const { data: weeklyData } = await supabase
          .from("timesheet_entries")
          .select("hours_worked")
          .eq("employee_id", empData.id)
          .gte("date", weekStart.toISOString().split("T")[0])
          .lte("date", today);
        const weekly = weeklyData?.reduce((s, e) => s + Number(e.hours_worked), 0) || 0;

        // Monthly hours
        const { data: monthlyData } = await supabase
          .from("timesheet_entries")
          .select("hours_worked")
          .eq("employee_id", empData.id)
          .gte("date", monthStart.toISOString().split("T")[0])
          .lte("date", today);
        const monthly = monthlyData?.reduce((s, e) => s + Number(e.hours_worked), 0) || 0;

        // Pending approvals (for managers)
        let pending = 0;
        if (role === "manager" || role === "hr" || role === "super_admin") {
          let q = supabase.from("timesheets").select("id", { count: "exact" }).eq("status", "submitted");
          if (role === "manager") {
            const { data: teamIds } = await supabase.from("employees").select("id").eq("manager_id", empData.id);
            const ids = teamIds?.map(t => t.id) || [];
            if (ids.length > 0) q = q.in("employee_id", ids);
            else q = q.eq("employee_id", "none");
          }
          const { count } = await q;
          pending = count || 0;
        }

        return json({ daily, weekly, monthly, pending });
      }

      // List timesheets
      const page = parseInt(url.searchParams.get("page") || "1");
      const pageSize = parseInt(url.searchParams.get("page_size") || "20");
      const search = url.searchParams.get("search") || "";
      const statusFilter = url.searchParams.get("status");
      const monthFilter = url.searchParams.get("month");

      let query = supabase.from("timesheets").select("*, employees!inner(name)", { count: "exact" });

      // Role-based filtering
      if (role === "employee") {
        if (!empData) return json({ data: [], total: 0 });
        query = query.eq("employee_id", empData.id);
      } else if (role === "manager") {
        if (!empData) return json({ data: [], total: 0 });
        const { data: teamIds } = await supabase.from("employees").select("id").eq("manager_id", empData.id);
        const ids = [empData.id, ...(teamIds?.map(t => t.id) || [])];
        query = query.in("employee_id", ids);
      }
      // HR/super_admin see all

      if (statusFilter) query = query.eq("status", statusFilter);
      if (monthFilter) query = query.eq("month", monthFilter);
      if (search) query = query.ilike("employees.name", `%${search}%`);

      query = query.order("created_at", { ascending: false });
      const from = (page - 1) * pageSize;
      query = query.range(from, from + pageSize - 1);

      const { data, count, error } = await query;
      if (error) return err(error.message);
      return json({ data: data || [], total: count || 0 });
    }

    // ── POST ────────────────────────────────────────────
    if (req.method === "POST") {
      const body = await req.json();

      // Add timesheet entry
      if (action === "add-entry") {
        if (!empData) return err("No employee record");
        const { date, project_id, task_description, hours_worked, work_type, comments, month } = body;

        if (!date || !task_description || !hours_worked) return err("Missing required fields");
        if (Number(hours_worked) <= 0 || Number(hours_worked) > 24) return err("Hours must be between 0 and 24");

        // Check duplicate: same project + same task on same date
        if (project_id) {
          const { data: dup } = await supabase
            .from("timesheet_entries")
            .select("id")
            .eq("employee_id", empData.id)
            .eq("date", date)
            .eq("project_id", project_id)
            .eq("task_description", task_description)
            .maybeSingle();
          if (dup) return err("Duplicate entry: same project and task already logged for this date");
        }

        // Check daily total won't exceed 24h
        const { data: dayEntries } = await supabase
          .from("timesheet_entries")
          .select("hours_worked")
          .eq("employee_id", empData.id)
          .eq("date", date);
        const currentDayTotal = dayEntries?.reduce((s, e) => s + Number(e.hours_worked), 0) || 0;
        if (currentDayTotal + Number(hours_worked) > 24) {
          return err(`Daily total would be ${(currentDayTotal + Number(hours_worked)).toFixed(1)}h, exceeding the 24h limit. Currently logged: ${currentDayTotal.toFixed(1)}h`);
        }
        const dayWarning = (currentDayTotal + Number(hours_worked)) > 9;

        // Get or create timesheet for the month
        const entryMonth = month || date.substring(0, 7);
        let { data: ts } = await supabase.from("timesheets")
          .select("id, status")
          .eq("employee_id", empData.id)
          .eq("month", entryMonth)
          .single();

        if (!ts) {
          const { data: newTs, error: tsErr } = await supabase.from("timesheets")
            .insert({ employee_id: empData.id, month: entryMonth, status: "draft" })
            .select()
            .single();
          if (tsErr) return err(tsErr.message);
          ts = newTs;
        }

        if (ts.status === "approved") return err("Cannot modify approved timesheet");

        const { data: entry, error: entryErr } = await supabase.from("timesheet_entries")
          .insert({
            timesheet_id: ts.id,
            employee_id: empData.id,
            date,
            project_id: project_id || null,
            task_description,
            hours_worked: Number(hours_worked),
            work_type: work_type || "development",
            comments: comments || null,
          })
          .select("*, projects(name)")
          .single();
        if (entryErr) return err(entryErr.message);

        // Update total hours
        const { data: allEntries } = await supabase.from("timesheet_entries")
          .select("hours_worked")
          .eq("timesheet_id", ts.id);
        const total = allEntries?.reduce((s, e) => s + Number(e.hours_worked), 0) || 0;
        await supabase.from("timesheets").update({ total_hours: total }).eq("id", ts.id);

        return json({ ...entry, warning: dayWarning ? `Daily total is now ${(currentDayTotal + Number(hours_worked)).toFixed(1)}h (exceeds 9h standard)` : null }, 201);
      }

      // Submit timesheet
      if (action === "submit") {
        if (!empData) return err("No employee record");
        const { timesheet_id } = body;
        if (!timesheet_id) return err("Missing timesheet_id");

        const { data: ts } = await supabase.from("timesheets").select("*").eq("id", timesheet_id).single();
        if (!ts) return err("Timesheet not found");
        if (ts.employee_id !== empData.id) return err("Not your timesheet");
        if (ts.status !== "draft" && ts.status !== "rejected") return err("Can only submit draft or rejected timesheets");

        const { error: updateErr } = await supabase.from("timesheets")
          .update({ status: "submitted", submitted_at: new Date().toISOString() })
          .eq("id", timesheet_id);
        if (updateErr) return err(updateErr.message);

        // Notify manager
        if (empData.manager_id) {
          const { data: mgr } = await supabase.from("employees").select("user_id").eq("id", empData.manager_id).single();
          if (mgr?.user_id) {
            await supabase.from("notifications").insert({
              user_id: mgr.user_id,
              title: "Timesheet Submitted",
              message: `${empData.name} has submitted their timesheet for ${ts.month}`,
              type: "task",
            });
          }
        }

        return json({ success: true });
      }

      // Manager approve/reject
      if (action === "review") {
        if (role !== "manager" && role !== "hr" && role !== "super_admin") return err("Not authorized", 403);
        const { timesheet_id, decision, comment } = body;
        if (!timesheet_id || !decision) return err("Missing fields");

        const newStatus = decision === "approve" ? "approved" : decision === "reject" ? "rejected" : null;
        if (!newStatus) return err("Invalid decision");

        const { data: ts } = await supabase.from("timesheets").select("*, employees(name, user_id)").eq("id", timesheet_id).single();
        if (!ts) return err("Timesheet not found");

        const { error: updateErr } = await supabase.from("timesheets")
          .update({
            status: newStatus,
            reviewed_by: user.id,
            reviewed_at: new Date().toISOString(),
            review_comment: comment || null,
          })
          .eq("id", timesheet_id);
        if (updateErr) return err(updateErr.message);

        // Notify employee
        if (ts.employees?.user_id) {
          await supabase.from("notifications").insert({
            user_id: ts.employees.user_id,
            title: `Timesheet ${newStatus === "approved" ? "Approved" : "Rejected"}`,
            message: `Your timesheet for ${ts.month} has been ${newStatus}${comment ? ": " + comment : ""}`,
            type: "task",
          });
        }

        return json({ success: true });
      }

      return err("Unknown action");
    }

    // ── PUT ─────────────────────────────────────────────
    if (req.method === "PUT") {
      if (!id) return err("Missing entry id");
      const body = await req.json();

      // Check ownership
      const { data: entry } = await supabase.from("timesheet_entries").select("*, timesheets(status)").eq("id", id).single();
      if (!entry) return err("Entry not found");

      if (role === "employee" && entry.employee_id !== empData?.id) return err("Not your entry", 403);
      if (entry.timesheets?.status === "approved") return err("Cannot modify approved timesheet");

      const { data: updated, error: updateErr } = await supabase.from("timesheet_entries")
        .update({
          ...(body.task_description !== undefined && { task_description: body.task_description }),
          ...(body.hours_worked !== undefined && { hours_worked: Number(body.hours_worked) }),
          ...(body.work_type !== undefined && { work_type: body.work_type }),
          ...(body.project_id !== undefined && { project_id: body.project_id || null }),
          ...(body.comments !== undefined && { comments: body.comments }),
        })
        .eq("id", id)
        .select("*, projects(name)")
        .single();
      if (updateErr) return err(updateErr.message);

      // Recalc total
      const { data: allEntries } = await supabase.from("timesheet_entries")
        .select("hours_worked")
        .eq("timesheet_id", entry.timesheet_id);
      const total = allEntries?.reduce((s, e) => s + Number(e.hours_worked), 0) || 0;
      await supabase.from("timesheets").update({ total_hours: total }).eq("id", entry.timesheet_id);

      return json(updated);
    }

    // ── DELETE ───────────────────────────────────────────
    if (req.method === "DELETE") {
      if (!id) return err("Missing entry id");

      const { data: entry } = await supabase.from("timesheet_entries").select("*, timesheets(status)").eq("id", id).single();
      if (!entry) return err("Entry not found");
      if (role === "employee" && entry.employee_id !== empData?.id) return err("Not your entry", 403);
      if (entry.timesheets?.status === "approved") return err("Cannot modify approved timesheet");

      const timesheetId = entry.timesheet_id;
      const { error: delErr } = await supabase.from("timesheet_entries").delete().eq("id", id);
      if (delErr) return err(delErr.message);

      // Recalc total
      const { data: allEntries } = await supabase.from("timesheet_entries")
        .select("hours_worked")
        .eq("timesheet_id", timesheetId);
      const total = allEntries?.reduce((s, e) => s + Number(e.hours_worked), 0) || 0;
      await supabase.from("timesheets").update({ total_hours: total }).eq("id", timesheetId);

      return json({ success: true });
    }

    return err("Method not allowed", 405);
  } catch (e) {
    return err(e.message || "Internal error", 500);
  }
});
