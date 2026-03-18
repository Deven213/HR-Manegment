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
  const status = url.searchParams.get("filter_status") || "";
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, search, status, from, to };
}

// ── Workflow Engine ────────────────────────────────────
function calculateDays(start: string, end: string): number {
  const s = new Date(start);
  const e = new Date(end);
  return Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);
}

function getApprovalChain(totalDays: number): { role: string; order: number }[] {
  if (totalDays <= 2) {
    return [{ role: "manager", order: 1 }];
  } else if (totalDays <= 10) {
    return [
      { role: "manager", order: 1 },
      { role: "hr", order: 2 },
    ];
  } else {
    return [
      { role: "hr", order: 1 },
      { role: "director", order: 2 },
    ];
  }
}

async function createApprovalSteps(
  supabase: ReturnType<typeof createClient>,
  leaveRequestId: string,
  totalDays: number
) {
  const chain = getApprovalChain(totalDays);
  const steps = chain.map((c) => ({
    leave_request_id: leaveRequestId,
    step_order: c.order,
    approver_role: c.role,
    status: c.order === 1 ? "pending" : "waiting",
  }));
  await supabase.from("leave_approval_steps").insert(steps);
  return chain[0].role;
}

async function addAuditLog(
  supabase: ReturnType<typeof createClient>,
  leaveRequestId: string,
  action: string,
  actorId: string,
  actorName: string | null,
  actorRole: string | null,
  comment?: string
) {
  await supabase.from("leave_audit_log").insert({
    leave_request_id: leaveRequestId,
    action,
    actor_id: actorId,
    actor_name: actorName,
    actor_role: actorRole,
    comment,
  });
}

async function createNotification(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  title: string,
  message: string,
  type: string
) {
  await supabase.from("notifications").insert({ user_id: userId, title, message, type: "leave" });
}

async function notifyApprovers(
  supabase: ReturnType<typeof createClient>,
  approverRole: string,
  employeeName: string,
  leaveId: string
) {
  const { data: roleUsers } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role", approverRole);

  if (roleUsers) {
    for (const ru of roleUsers) {
      await createNotification(
        supabase,
        ru.user_id,
        "New Leave Request",
        `${employeeName} has submitted a leave request requiring your approval.`,
        "leave_request"
      );
    }
  }
}

async function notifyEmployee(
  supabase: ReturnType<typeof createClient>,
  employeeId: string,
  title: string,
  message: string
) {
  const { data: emp } = await supabase
    .from("employees")
    .select("user_id")
    .eq("id", employeeId)
    .single();

  if (emp?.user_id) {
    await createNotification(supabase, emp.user_id, title, message, "leave");
  }
}

// ── Main Handler ──────────────────────────────────────
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return err("Unauthorized", 401);

  const authClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const token = authHeader.replace("Bearer ", "");
  const { data: claimsData, error: claimsError } = await authClient.auth.getClaims(token);
  const userId = claimsData?.claims?.sub;
  const userEmail = typeof claimsData?.claims?.email === "string" ? claimsData.claims.email : null;
  if (claimsError || !userId) return err("Unauthorized", 401);

  const user = { id: userId, email: userEmail };

  const { data: roleData } = await authClient.rpc("get_user_role", { _user_id: user.id });
  const role = roleData as string | null;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: profileData } = await supabase
    .from("profiles")
    .select("name")
    .eq("user_id", user.id)
    .single();
  const userName = profileData?.name || user.email || "User";

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const action = url.searchParams.get("action");

  try {
    switch (req.method) {
      case "GET": {
        if (id) {
          const { data, error } = await supabase
            .from("leave_requests")
            .select("*, employees(name)")
            .eq("id", id)
            .single();
          if (error) return err(error.message, 404);

          if (role === "employee") {
            const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
            if (data.employee_id !== empId) return err("Forbidden", 403);
          }

          const { data: steps } = await supabase
            .from("leave_approval_steps")
            .select("*")
            .eq("leave_request_id", id)
            .order("step_order");

          const { data: auditLog } = await supabase
            .from("leave_audit_log")
            .select("*")
            .eq("leave_request_id", id)
            .order("created_at");

          return json({ ...data, approval_steps: steps || [], audit_log: auditLog || [] });
        }

        const { search, status: filterStatus, from, to } = parsePagination(url);

        let query = supabase
          .from("leave_requests")
          .select("*, employees(name)", { count: "exact" })
          .order("created_at", { ascending: false });

        if (role === "employee") {
          const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
          if (empId) query = query.eq("employee_id", empId);
          else return json({ data: [], total: 0 });
        } else if (role === "manager") {
          const { data: managedIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: user.id });
          const { data: ownEmp } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
          const ids = [...(managedIds || [])];
          if (ownEmp) ids.push(ownEmp);
          
          if (ids.length > 0) {
            query = query.or(`employee_id.in.(${ids.join(",")}),current_approver_role.eq.manager`);
          } else {
            query = query.eq("current_approver_role", "manager");
          }
        }

        if (filterStatus && filterStatus !== "all") {
          if (filterStatus === "pending") {
            query = query.eq("status", "pending");
          } else {
            query = query.or(`workflow_stage.eq.${filterStatus},status.eq.${filterStatus}`);
          }
        }

        if (search) {
          // We can't easily search on joined employee name via Supabase, so we skip text search for leaves
        }

        query = query.range(from, to);

        const { data, error, count } = await query;
        if (error) return err(error.message);

        // Batch-fetch approval steps
        const leaveIds = (data || []).map((lr: { id: string }) => lr.id);
        let stepsMap: Record<string, unknown[]> = {};
        if (leaveIds.length > 0) {
          const { data: allSteps } = await supabase
            .from("leave_approval_steps")
            .select("*")
            .in("leave_request_id", leaveIds)
            .order("step_order");
          if (allSteps) {
            for (const step of allSteps) {
              if (!stepsMap[step.leave_request_id]) stepsMap[step.leave_request_id] = [];
              stepsMap[step.leave_request_id].push(step);
            }
          }
        }

        const enriched = (data || []).map((lr: { id: string }) => ({
          ...lr,
          approval_steps: stepsMap[lr.id] || [],
        }));

        return json({ data: enriched, total: count || 0 });
      }

      case "POST": {
        if (action && id) {
          let comment: string | undefined;
          try {
            const body = await req.json();
            comment = body?.comment;
          } catch {}
          return await handleApprovalAction(supabase, id, action, user.id, userName, role, comment);
        }

        const body = await req.json();
        if (role === "employee") {
          const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
          if (body.employee_id !== empId) return err("Forbidden", 403);
        }

        const totalDays = calculateDays(body.start_date, body.end_date);

        // Check leave balance
        const { data: empRecord } = await supabase
          .from("employees")
          .select("leave_balance")
          .eq("id", body.employee_id)
          .single();
        const currentBalance = empRecord?.leave_balance ?? 0;
        if (totalDays > currentBalance) {
          return err(`Insufficient leave balance. You have ${currentBalance} day(s) remaining but requested ${totalDays} day(s).`);
        }

        const chain = getApprovalChain(totalDays);
        const firstApproverRole = chain[0].role;

        const { data, error } = await supabase
          .from("leave_requests")
          .insert({
            ...body,
            total_days: totalDays,
            workflow_stage: `pending_${firstApproverRole}`,
            current_approver_role: firstApproverRole,
            status: "pending",
          })
          .select("*, employees(name)")
          .single();

        if (error) return err(error.message);

        await createApprovalSteps(supabase, data.id, totalDays);
        await addAuditLog(supabase, data.id, "submitted", user.id, userName, role, body.reason);

        const empName = data.employees?.name || "An employee";
        await notifyApprovers(supabase, firstApproverRole, empName, data.id);

        const { data: steps } = await supabase
          .from("leave_approval_steps")
          .select("*")
          .eq("leave_request_id", data.id)
          .order("step_order");

        return json({ ...data, approval_steps: steps || [], audit_log: [] }, 201);
      }

      case "PUT": {
        if (!id) return err("ID required");
        if (role === "employee") return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase
          .from("leave_requests")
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
        const { error } = await supabase.from("leave_requests").delete().eq("id", id);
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

// ── Approval Action Handler ───────────────────────────
async function handleApprovalAction(
  supabase: ReturnType<typeof createClient>,
  leaveId: string,
  action: string,
  actorId: string,
  actorName: string | null,
  actorRole: string | null,
  comment?: string
): Promise<Response> {
  if (!["approve", "reject", "clarification"].includes(action)) {
    return err("Invalid action. Use: approve, reject, clarification");
  }

  const { data: leave, error: leaveErr } = await supabase
    .from("leave_requests")
    .select("*, employees(name, user_id)")
    .eq("id", leaveId)
    .single();

  if (leaveErr || !leave) return err("Leave request not found", 404);

  if (leave.status !== "pending" && leave.status !== "clarification_requested") {
    const { data: currentSteps } = await supabase
      .from("leave_approval_steps")
      .select("*")
      .eq("leave_request_id", leaveId)
      .order("step_order");
    const { data: currentAudit } = await supabase
      .from("leave_audit_log")
      .select("*")
      .eq("leave_request_id", leaveId)
      .order("created_at");
    return json({ ...leave, approval_steps: currentSteps || [], audit_log: currentAudit || [] });
  }

  const { data: steps } = await supabase
    .from("leave_approval_steps")
    .select("*")
    .eq("leave_request_id", leaveId)
    .order("step_order");

  if (!steps || steps.length === 0) return err("No approval steps found");

  const currentStep = steps.find((s: { status: string }) => s.status === "pending");
  if (!currentStep) return err("No pending approval step");

  const canAct = actorRole === currentStep.approver_role || actorRole === "super_admin";
  if (!canAct) return err("You are not the current approver", 403);

  if (action === "approve") {
    await supabase
      .from("leave_approval_steps")
      .update({ status: "approved", approver_id: actorId, acted_at: new Date().toISOString(), comment: comment || null })
      .eq("id", currentStep.id);

    const nextStep = steps.find(
      (s: { step_order: number; status: string }) => s.step_order > currentStep.step_order && s.status === "waiting"
    );

    if (nextStep) {
      await supabase
        .from("leave_approval_steps")
        .update({ status: "pending" })
        .eq("id", nextStep.id);

      await supabase
        .from("leave_requests")
        .update({
          workflow_stage: `pending_${nextStep.approver_role}`,
          current_approver_role: nextStep.approver_role,
        })
        .eq("id", leaveId);

      await addAuditLog(supabase, leaveId, "approved_step", actorId, actorName, actorRole, comment || `Approved by ${actorRole}. Forwarded to ${nextStep.approver_role}.`);
      const empName = leave.employees?.name || "An employee";
      await notifyApprovers(supabase, nextStep.approver_role, empName, leaveId);
      await notifyEmployee(supabase, leave.employee_id, "Leave Partially Approved", `Your leave request has been approved by ${actorRole} and forwarded to ${nextStep.approver_role} for final approval.`);
    } else {
      // Fully approved — deduct leave balance
      const totalDays = leave.total_days || 0;
      if (totalDays > 0) {
        const { data: emp } = await supabase
          .from("employees")
          .select("leave_balance")
          .eq("id", leave.employee_id)
          .single();
        const currentBalance = emp?.leave_balance ?? 0;
        const newBalance = Math.max(0, currentBalance - totalDays);
        await supabase
          .from("employees")
          .update({ leave_balance: newBalance })
          .eq("id", leave.employee_id);
      }

      await supabase
        .from("leave_requests")
        .update({
          status: "approved",
          workflow_stage: "approved",
          current_approver_role: null,
          approved_by: actorId,
        })
        .eq("id", leaveId);

      await addAuditLog(supabase, leaveId, "approved", actorId, actorName, actorRole, comment || "Leave request fully approved.");
      await notifyEmployee(supabase, leave.employee_id, "Leave Approved", `Your leave request for ${totalDays} day(s) has been approved. Your leave balance has been updated.`);
    }
  } else if (action === "reject") {
    await supabase
      .from("leave_approval_steps")
      .update({ status: "rejected", approver_id: actorId, acted_at: new Date().toISOString(), comment: comment || null })
      .eq("id", currentStep.id);

    await supabase
      .from("leave_requests")
      .update({
        status: "rejected",
        workflow_stage: "rejected",
        current_approver_role: null,
      })
      .eq("id", leaveId);

    await addAuditLog(supabase, leaveId, "rejected", actorId, actorName, actorRole, comment || `Rejected by ${actorRole}.`);
    await notifyEmployee(supabase, leave.employee_id, "Leave Rejected", `Your leave request has been rejected by ${actorRole}.`);
  } else if (action === "clarification") {
    await supabase
      .from("leave_requests")
      .update({
        status: "clarification_requested",
        workflow_stage: "clarification_requested",
      })
      .eq("id", leaveId);

    await addAuditLog(supabase, leaveId, "clarification_requested", actorId, actorName, actorRole, comment || `Clarification requested by ${actorRole}.`);
    await notifyEmployee(supabase, leave.employee_id, "Clarification Needed", `${actorRole} has requested clarification on your leave request.`);
  }

  const { data: updated } = await supabase
    .from("leave_requests")
    .select("*, employees(name)")
    .eq("id", leaveId)
    .single();

  const { data: updatedSteps } = await supabase
    .from("leave_approval_steps")
    .select("*")
    .eq("leave_request_id", leaveId)
    .order("step_order");

  const { data: auditLog } = await supabase
    .from("leave_audit_log")
    .select("*")
    .eq("leave_request_id", leaveId)
    .order("created_at");

  return json({ ...updated, approval_steps: updatedSteps || [], audit_log: auditLog || [] });
}
