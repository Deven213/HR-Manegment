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
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, from, to };
}

async function logAudit(
  supabase: any, action: string, entityType: string, entityId: string | null,
  userId: string, userName: string | null, userRole: string | null, details: Record<string, unknown> = {}
) {
  await supabase.from("payroll_audit_logs").insert({
    action, entity_type: entityType, entity_id: entityId,
    actor_id: userId, actor_name: userName, actor_role: userRole, details,
  });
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
  const role = (roleData as string) || "employee";
  const isHRAdmin = role === "super_admin" || role === "hr";
  const isManager = role === "manager" || role === "director";

  const { data: empData } = await supabase.from("employees").select("id").eq("user_id", user.id).maybeSingle();
  const employeeId = empData?.id;

  const { data: profileData } = await supabase.from("profiles").select("name").eq("user_id", user.id).single();
  const userName = profileData?.name || user.email || "Unknown";

  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "list";
  const id = url.searchParams.get("id");

  try {
    // ─── GET ───
    if (req.method === "GET") {
      // Summary / dashboard stats
      if (action === "summary") {
        let query = supabase.from("expense_claims").select("amount, status, expense_type, employee_id");

        if (!isHRAdmin) {
          if (isManager) {
            const { data: teamIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: user.id });
            const ids = [...(teamIds || [])];
            if (employeeId) ids.push(employeeId);
            query = query.in("employee_id", ids);
          } else {
            if (!employeeId) return json({ total_claims: 0, total_amount: 0, approved_amount: 0, pending_count: 0, reimbursed_amount: 0 });
            query = query.eq("employee_id", employeeId);
          }
        }

        const dateFrom = url.searchParams.get("date_from");
        const dateTo = url.searchParams.get("date_to");
        if (dateFrom) query = query.gte("created_at", dateFrom);
        if (dateTo) query = query.lte("created_at", dateTo);

        const { data } = await query;
        const claims = data || [];
        return json({
          total_claims: claims.length,
          total_amount: claims.reduce((s, c) => s + Number(c.amount), 0),
          approved_amount: claims.filter(c => ["approved", "reimbursed"].includes(c.status)).reduce((s, c) => s + Number(c.amount), 0),
          pending_count: claims.filter(c => ["submitted", "under_review"].includes(c.status)).length,
          reimbursed_amount: claims.filter(c => c.status === "reimbursed").reduce((s, c) => s + Number(c.amount), 0),
          by_type: ["travel", "food", "office_purchase", "client_meeting", "other"].map(t => ({
            type: t,
            count: claims.filter(c => c.expense_type === t).length,
            amount: claims.filter(c => c.expense_type === t).reduce((s, c) => s + Number(c.amount), 0),
          })),
          by_status: ["submitted", "under_review", "approved", "reimbursed", "rejected"].map(s => ({
            status: s,
            count: claims.filter(c => c.status === s).length,
            amount: claims.filter(c => c.status === s).reduce((a, c) => a + Number(c.amount), 0),
          })),
        });
      }

      // Single expense with receipts
      if (id) {
        const { data, error: fetchErr } = await supabase
          .from("expense_claims")
          .select("*, employees(name, department_id, departments(name)), expense_receipts(*)")
          .eq("id", id)
          .single();
        if (fetchErr) return err(fetchErr.message, 404);

        // Access check
        if (!isHRAdmin) {
          if (isManager) {
            const { data: teamIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: user.id });
            const allowed = [...(teamIds || [])];
            if (employeeId) allowed.push(employeeId);
            if (!allowed.includes(data.employee_id)) return err("Forbidden", 403);
          } else if (data.employee_id !== employeeId) {
            return err("Forbidden", 403);
          }
        }
        return json(data);
      }

      // List expenses
      const { from, to } = parsePagination(url);
      const statusFilter = url.searchParams.get("status");
      const typeFilter = url.searchParams.get("expense_type");
      const empFilter = url.searchParams.get("employee_id");
      const deptFilter = url.searchParams.get("department_id");
      const dateFrom = url.searchParams.get("date_from");
      const dateTo = url.searchParams.get("date_to");

      let query = supabase
        .from("expense_claims")
        .select("*, employees(name, department_id, departments(name)), expense_receipts(id)", { count: "exact" })
        .order("created_at", { ascending: false });

      // Role-based filtering
      if (!isHRAdmin) {
        if (isManager) {
          const { data: teamIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: user.id });
          const ids = [...(teamIds || [])];
          if (employeeId) ids.push(employeeId);
          if (ids.length === 0) return json({ data: [], total: 0 });
          query = query.in("employee_id", ids);
        } else {
          if (!employeeId) return json({ data: [], total: 0 });
          query = query.eq("employee_id", employeeId);
        }
      }

      if (statusFilter) query = query.eq("status", statusFilter);
      if (typeFilter) query = query.eq("expense_type", typeFilter);
      if (empFilter) query = query.eq("employee_id", empFilter);
      if (dateFrom) query = query.gte("expense_date", dateFrom);
      if (dateTo) query = query.lte("expense_date", dateTo);

      const { data, error: listErr, count } = await query.range(from, to);
      if (listErr) return err(listErr.message);
      return json({ data: data || [], total: count || 0 });
    }

    // ─── POST ───
    if (req.method === "POST") {
      // Create expense claim
      if (action === "create") {
        if (!employeeId) return err("No linked employee record found");
        const body = await req.json();
        const { title, expense_type, amount, expense_date, description } = body;
        if (!title || !amount) return err("Title and amount are required");

        const { data, error: createErr } = await supabase
          .from("expense_claims")
          .insert({
            employee_id: employeeId,
            title,
            expense_type: expense_type || "other",
            amount: Number(amount),
            expense_date: expense_date || new Date().toISOString().split("T")[0],
            description: description || null,
            status: "submitted",
          })
          .select("*, employees(name)")
          .single();
        if (createErr) return err(createErr.message);

        // Notify manager
        const { data: emp } = await supabase.from("employees").select("manager_id").eq("id", employeeId).single();
        if (emp?.manager_id) {
          const { data: mgr } = await supabase.from("employees").select("user_id").eq("id", emp.manager_id).single();
          if (mgr?.user_id) {
            await supabase.from("notifications").insert({
              user_id: mgr.user_id,
              title: "New Expense Claim",
              message: `${userName} submitted an expense claim "${title}" for $${Number(amount).toLocaleString()}.`,
              type: "payroll",
            });
          }
        }

        await logAudit(supabase, "EXPENSE_SUBMITTED", "expense", data.id, user.id, userName, role, {
          title, amount, expense_type,
        });

        return json(data, 201);
      }

      // Upload receipt
      if (action === "upload-receipt") {
        const expenseId = url.searchParams.get("expense_id");
        if (!expenseId) return err("expense_id required");

        const body = await req.json();
        const { file_name, file_path, file_size, file_type } = body;
        if (!file_name || !file_path) return err("file_name and file_path required");

        const { data, error: insertErr } = await supabase
          .from("expense_receipts")
          .insert({
            expense_claim_id: expenseId,
            file_name,
            file_path,
            file_size: file_size || null,
            file_type: file_type || null,
          })
          .select()
          .single();
        if (insertErr) return err(insertErr.message);
        return json(data, 201);
      }

      // Approve expense (multi-step)
      if (action === "approve") {
        if (!id) return err("Expense ID required");
        const body = await req.json();
        const comment = body.comment || null;

        const { data: claim, error: claimErr } = await supabase
          .from("expense_claims")
          .select("*, employees(name, user_id)")
          .eq("id", id)
          .single();
        if (claimErr) return err(claimErr.message, 404);

        let updates: Record<string, unknown> = {};
        let newStatus = claim.status;
        let notifMessage = "";

        if (isManager && !isHRAdmin && (claim.status === "submitted")) {
          // Manager approval
          updates = {
            status: "under_review",
            manager_approved_by: user.id,
            manager_approved_at: new Date().toISOString(),
            manager_comment: comment,
          };
          newStatus = "under_review";
          notifMessage = `Your expense "${claim.title}" has been approved by your manager and forwarded to HR.`;
        } else if (isHRAdmin && (claim.status === "submitted" || claim.status === "under_review")) {
          // HR/Finance approval
          updates = {
            status: "approved",
            hr_approved_by: user.id,
            hr_approved_at: new Date().toISOString(),
            hr_comment: comment,
          };
          // If manager hasn't approved yet, also mark manager step
          if (!claim.manager_approved_by) {
            updates.manager_approved_by = user.id;
            updates.manager_approved_at = new Date().toISOString();
            updates.manager_comment = "Auto-approved by HR";
          }
          newStatus = "approved";
          notifMessage = `Your expense "${claim.title}" for $${Number(claim.amount).toLocaleString()} has been approved and will be added to your next payroll.`;
        } else {
          return err(`Cannot approve expense in "${claim.status}" status with your role`);
        }

        const { error: updateErr } = await supabase
          .from("expense_claims")
          .update(updates)
          .eq("id", id);
        if (updateErr) return err(updateErr.message);

        // Notify employee
        if (claim.employees?.user_id && notifMessage) {
          await supabase.from("notifications").insert({
            user_id: claim.employees.user_id,
            title: "Expense Update",
            message: notifMessage,
            type: "payroll",
          });
        }

        await logAudit(supabase, `EXPENSE_${newStatus.toUpperCase()}`, "expense", id, user.id, userName, role, {
          title: claim.title, amount: claim.amount, comment,
        });

        return json({ success: true, status: newStatus });
      }

      // Reject expense
      if (action === "reject") {
        if (!id) return err("Expense ID required");
        if (!isHRAdmin && !isManager) return err("Forbidden", 403);

        const body = await req.json();
        const reason = body.reason || "No reason provided";

        const { data: claim } = await supabase
          .from("expense_claims")
          .select("*, employees(name, user_id)")
          .eq("id", id)
          .single();
        if (!claim) return err("Expense not found", 404);

        const { error: updateErr } = await supabase
          .from("expense_claims")
          .update({
            status: "rejected",
            rejected_by: user.id,
            rejected_at: new Date().toISOString(),
            rejection_reason: reason,
          })
          .eq("id", id);
        if (updateErr) return err(updateErr.message);

        if (claim.employees?.user_id) {
          await supabase.from("notifications").insert({
            user_id: claim.employees.user_id,
            title: "Expense Rejected",
            message: `Your expense "${claim.title}" has been rejected. Reason: ${reason}`,
            type: "payroll",
          });
        }

        await logAudit(supabase, "EXPENSE_REJECTED", "expense", id, user.id, userName, role, {
          title: claim.title, amount: claim.amount, reason,
        });

        return json({ success: true, status: "rejected" });
      }

      // Reimburse - add to payroll
      if (action === "reimburse") {
        if (!isHRAdmin) return err("Forbidden", 403);
        if (!id) return err("Expense ID required");

        const { data: claim } = await supabase
          .from("expense_claims")
          .select("*, employees(name, user_id)")
          .eq("id", id)
          .single();
        if (!claim) return err("Not found", 404);
        if (claim.status !== "approved") return err("Expense must be approved before reimbursement");

        // Find the latest pending payroll record for this employee
        const { data: payrollRecord } = await supabase
          .from("payroll_records")
          .select("id, bonus, net_salary")
          .eq("employee_id", claim.employee_id)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        let payrollId = null;
        if (payrollRecord) {
          // Add reimbursement to bonus field
          const newBonus = Number(payrollRecord.bonus) + Number(claim.amount);
          const newNet = Number(payrollRecord.net_salary) + Number(claim.amount);
          await supabase
            .from("payroll_records")
            .update({ bonus: newBonus, net_salary: newNet })
            .eq("id", payrollRecord.id);
          payrollId = payrollRecord.id;
        }

        await supabase
          .from("expense_claims")
          .update({
            status: "reimbursed",
            finance_approved_by: user.id,
            finance_approved_at: new Date().toISOString(),
            reimbursed_in_payroll_id: payrollId,
          })
          .eq("id", id);

        if (claim.employees?.user_id) {
          await supabase.from("notifications").insert({
            user_id: claim.employees.user_id,
            title: "Expense Reimbursed",
            message: `Your expense "${claim.title}" ($${Number(claim.amount).toLocaleString()}) has been reimbursed${payrollId ? " and added to your next payroll" : ""}.`,
            type: "payroll",
          });
        }

        await logAudit(supabase, "EXPENSE_REIMBURSED", "expense", id, user.id, userName, role, {
          title: claim.title, amount: claim.amount, payroll_record_id: payrollId,
        });

        return json({ success: true, status: "reimbursed", payroll_record_id: payrollId });
      }

      return err("Unknown action");
    }

    // ─── PUT ───
    if (req.method === "PUT") {
      if (!id) return err("ID required");
      // Only allow editing submitted expenses by the owner
      const { data: claim } = await supabase.from("expense_claims").select("employee_id, status").eq("id", id).single();
      if (!claim) return err("Not found", 404);
      if (claim.status !== "submitted") return err("Can only edit submitted expenses");
      if (!isHRAdmin && claim.employee_id !== employeeId) return err("Forbidden", 403);

      const body = await req.json();
      const allowed = ["title", "expense_type", "amount", "expense_date", "description"];
      const updates: Record<string, unknown> = {};
      for (const k of allowed) {
        if (body[k] !== undefined) updates[k] = body[k];
      }

      const { data, error: updateErr } = await supabase
        .from("expense_claims")
        .update(updates)
        .eq("id", id)
        .select("*, employees(name)")
        .single();
      if (updateErr) return err(updateErr.message);
      return json(data);
    }

    // ─── DELETE ───
    if (req.method === "DELETE") {
      if (!id) return err("ID required");
      const { data: claim } = await supabase.from("expense_claims").select("employee_id, status").eq("id", id).single();
      if (!claim) return err("Not found", 404);
      if (!isHRAdmin && claim.employee_id !== employeeId) return err("Forbidden", 403);
      if (!isHRAdmin && claim.status !== "submitted") return err("Can only delete submitted expenses");

      const { error: delErr } = await supabase.from("expense_claims").delete().eq("id", id);
      if (delErr) return err(delErr.message);

      await logAudit(supabase, "EXPENSE_DELETED", "expense", id, user.id, userName, role);
      return json({ success: true });
    }

    return err("Method not allowed", 405);
  } catch (e) {
    return err(e.message, 500);
  }
});
