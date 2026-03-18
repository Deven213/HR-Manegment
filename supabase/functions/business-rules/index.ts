import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function errorResponse(message: string, status = 400) {
  return jsonResponse({ error: message }, status);
}

function getServiceClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

async function getUserFromRequest(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return null;
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!
  );
  const { data: { user } } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
  return user;
}

async function getUserRole(serviceClient: any, userId: string): Promise<string | null> {
  const { data } = await serviceClient
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .single();
  return data?.role || null;
}

// ── Condition Evaluation ──
interface Condition {
  field: string;
  operator: string;
  value: string | number;
  module: string;
}

function evaluateCondition(condition: Condition, employeeData: any): boolean {
  const { field, operator, value } = condition;
  const actual = getFieldValue(condition.module, field, employeeData);
  if (actual === undefined || actual === null) return false;

  const numActual = typeof actual === "number" ? actual : parseFloat(actual);
  const numValue = typeof value === "number" ? value : parseFloat(String(value));

  switch (operator) {
    case "equals": return String(actual).toLowerCase() === String(value).toLowerCase();
    case "not_equals": return String(actual).toLowerCase() !== String(value).toLowerCase();
    case "greater_than": return !isNaN(numActual) && !isNaN(numValue) && numActual > numValue;
    case "less_than": return !isNaN(numActual) && !isNaN(numValue) && numActual < numValue;
    case "greater_equal": return !isNaN(numActual) && !isNaN(numValue) && numActual >= numValue;
    case "less_equal": return !isNaN(numActual) && !isNaN(numValue) && numActual <= numValue;
    case "contains": return String(actual).toLowerCase().includes(String(value).toLowerCase());
    case "not_contains": return !String(actual).toLowerCase().includes(String(value).toLowerCase());
    case "is_empty": return !actual || String(actual).trim() === "";
    case "is_not_empty": return !!actual && String(actual).trim() !== "";
    default: return false;
  }
}

function getFieldValue(module: string, field: string, data: any): any {
  switch (module) {
    case "employee": return data.employee?.[field];
    case "leave": return data.leaveStats?.[field];
    case "payroll": return data.payroll?.[field];
    case "asset": return data.assetStats?.[field];
    case "task": return data.taskStats?.[field];
    default: return undefined;
  }
}

function evaluateAllConditions(conditions: Condition[], logic: string, data: any): boolean {
  if (!conditions || conditions.length === 0) return true;
  if (logic === "OR") return conditions.some((c) => evaluateCondition(c, data));
  return conditions.every((c) => evaluateCondition(c, data));
}

// ── Action Execution ──
interface Action {
  type: string;
  target_field?: string;
  target_value?: string | number;
  notification_title?: string;
  notification_message?: string;
  notification_to?: string;
}

async function executeActions(
  actions: Action[],
  employee: any,
  serviceClient: any,
  actionLog: string[]
) {
  for (const action of actions) {
    switch (action.type) {
      case "send_notification": {
        const userId = employee.user_id;
        if (userId) {
          await serviceClient.from("notifications").insert({
            user_id: userId,
            title: action.notification_title || "Rule Notification",
            message: (action.notification_message || "").replace(/{name}/g, employee.name),
            type: "rule_engine",
          });
          actionLog.push(`Sent notification to ${employee.name}`);
        }
        break;
      }
      case "update_employee_field": {
        if (action.target_field) {
          const update: Record<string, any> = {};
          update[action.target_field] = action.target_value;
          await serviceClient.from("employees").update(update).eq("id", employee.id);
          actionLog.push(`Updated ${employee.name}: ${action.target_field} = ${action.target_value}`);
        }
        break;
      }
      case "update_leave_balance": {
        const adjustment = Number(action.target_value) || 0;
        const newBalance = (employee.allowed_leaves_per_month || 2) + adjustment;
        await serviceClient
          .from("employees")
          .update({ allowed_leaves_per_month: Math.max(0, newBalance) })
          .eq("id", employee.id);
        actionLog.push(`Adjusted leave balance for ${employee.name} by ${adjustment} (new: ${Math.max(0, newBalance)})`);
        break;
      }
      case "apply_payroll_adjustment": {
        // Find the latest payroll record and adjust
        const { data: latestPayroll } = await serviceClient
          .from("payroll_records")
          .select("*")
          .eq("employee_id", employee.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();
        if (latestPayroll) {
          const adjustment = Number(action.target_value) || 0;
          await serviceClient
            .from("payroll_records")
            .update({ deductions: latestPayroll.deductions + Math.abs(adjustment) })
            .eq("id", latestPayroll.id);
          actionLog.push(`Applied payroll deduction of ${Math.abs(adjustment)} for ${employee.name}`);
        }
        break;
      }
      case "flag_for_review": {
        // Send notification to all HR users
        const { data: hrUsers } = await serviceClient
          .from("user_roles")
          .select("user_id")
          .in("role", ["super_admin", "hr"]);
        if (hrUsers) {
          const notifications = hrUsers.map((u: any) => ({
            user_id: u.user_id,
            title: "Employee Flagged for Review",
            message: `${employee.name} (${employee.employee_id}) has been flagged for review by a business rule.`,
            type: "rule_engine",
          }));
          if (notifications.length > 0) {
            await serviceClient.from("notifications").insert(notifications);
          }
          actionLog.push(`Flagged ${employee.name} for HR review`);
        }
        break;
      }
    }
  }
}

// ── Gather employee context data ──
async function gatherEmployeeData(serviceClient: any, employee: any) {
  // Leave stats
  const { count: totalLeavesTaken } = await serviceClient
    .from("leave_requests")
    .select("*", { count: "exact", head: true })
    .eq("employee_id", employee.id)
    .eq("status", "approved");

  const { count: pendingLeaves } = await serviceClient
    .from("leave_requests")
    .select("*", { count: "exact", head: true })
    .eq("employee_id", employee.id)
    .eq("status", "pending");

  // Payroll
  const { data: latestPayroll } = await serviceClient
    .from("payroll_records")
    .select("*")
    .eq("employee_id", employee.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  // Assets
  const { count: assignedAssets } = await serviceClient
    .from("assets")
    .select("*", { count: "exact", head: true })
    .eq("assigned_to", employee.id);

  // Tasks
  const { count: totalTasks } = await serviceClient
    .from("tasks")
    .select("*", { count: "exact", head: true })
    .eq("assigned_to", employee.id);

  const { count: completedTasks } = await serviceClient
    .from("tasks")
    .select("*", { count: "exact", head: true })
    .eq("assigned_to", employee.id)
    .eq("status", "done");

  // Calculate experience
  const joiningDate = new Date(employee.joining_date);
  const now = new Date();
  const experienceYears = Math.floor((now.getTime() - joiningDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));

  return {
    employee: {
      ...employee,
      experience_years: experienceYears,
      department_name: employee.departments?.name || "",
    },
    leaveStats: {
      total_leaves_taken: totalLeavesTaken || 0,
      pending_leaves: pendingLeaves || 0,
      leave_balance: employee.allowed_leaves_per_month,
    },
    payroll: latestPayroll || { basic_salary: 0, net_salary: 0, deductions: 0, allowances: 0, bonus: 0 },
    assetStats: {
      assigned_assets: assignedAssets || 0,
    },
    taskStats: {
      total_tasks: totalTasks || 0,
      completed_tasks: completedTasks || 0,
      pending_tasks: (totalTasks || 0) - (completedTasks || 0),
    },
  };
}

// ── Execute a single rule against all employees ──
async function executeRule(serviceClient: any, rule: any, triggerType: string, executedBy: string | null) {
  const { data: employees } = await serviceClient
    .from("employees")
    .select("*, departments(name)")
    .eq("status", "active");

  if (!employees || employees.length === 0) {
    return { affected: 0, details: ["No active employees found"] };
  }

  const details: string[] = [];
  let affectedCount = 0;

  for (const emp of employees) {
    const empData = await gatherEmployeeData(serviceClient, emp);
    const matches = evaluateAllConditions(rule.conditions, rule.condition_logic, empData);

    if (matches) {
      affectedCount++;
      const actionLog: string[] = [];
      await executeActions(rule.actions, emp, serviceClient, actionLog);
      details.push(...actionLog);
    }
  }

  // Log execution
  await serviceClient.from("rule_execution_logs").insert({
    rule_id: rule.id,
    rule_name: rule.name,
    trigger_type: triggerType,
    status: "success",
    affected_employees: affectedCount,
    details: details,
    executed_by: executedBy,
  });

  return { affected: affectedCount, details };
}

// ── Main Handler ──
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const serviceClient = getServiceClient();
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    const action = url.searchParams.get("action");

    // For scheduled execution (no auth needed)
    if (action === "scheduled-run") {
      const { data: activeRules } = await serviceClient
        .from("business_rules")
        .select("*")
        .eq("is_active", true)
        .not("schedule", "is", null);

      const results = [];
      for (const rule of activeRules || []) {
        const result = await executeRule(serviceClient, rule, "scheduled", null);
        results.push({ rule: rule.name, ...result });
      }
      return jsonResponse({ success: true, results });
    }

    // Auth required for all other operations
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Not authenticated", 401);

    const role = await getUserRole(serviceClient, user.id);
    if (role !== "super_admin" && role !== "hr") {
      return errorResponse("Access denied", 403);
    }

    switch (req.method) {
      case "GET": {
        if (action === "logs") {
          const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
          const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("page_size") || "20")));
          const from = (page - 1) * pageSize;
          const to = from + pageSize - 1;
          const ruleId = url.searchParams.get("rule_id");

          let query = serviceClient
            .from("rule_execution_logs")
            .select("*", { count: "exact" })
            .order("executed_at", { ascending: false })
            .range(from, to);

          if (ruleId) query = query.eq("rule_id", ruleId);

          const { data, count, error } = await query;
          if (error) return errorResponse(error.message);
          return jsonResponse({ data: data || [], total: count || 0 });
        }

        if (id) {
          const { data, error } = await serviceClient
            .from("business_rules")
            .select("*")
            .eq("id", id)
            .single();
          if (error) return errorResponse(error.message);
          return jsonResponse(data);
        }

        const { data, error } = await serviceClient
          .from("business_rules")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) return errorResponse(error.message);
        return jsonResponse({ data: data || [], total: data?.length || 0 });
      }

      case "POST": {
        if (action === "execute") {
          if (!id) return errorResponse("Rule ID required");
          const { data: rule } = await serviceClient
            .from("business_rules")
            .select("*")
            .eq("id", id)
            .single();
          if (!rule) return errorResponse("Rule not found", 404);

          const result = await executeRule(serviceClient, rule, "manual", user.id);
          return jsonResponse({ success: true, ...result });
        }

        const body = await req.json();
        const { data, error } = await serviceClient
          .from("business_rules")
          .insert({
            name: body.name,
            description: body.description || null,
            conditions: body.conditions || [],
            actions: body.actions || [],
            condition_logic: body.condition_logic || "AND",
            schedule: body.schedule || null,
            is_active: body.is_active ?? true,
            created_by: user.id,
          })
          .select()
          .single();
        if (error) return errorResponse(error.message);
        return jsonResponse(data, 201);
      }

      case "PUT": {
        if (!id) return errorResponse("ID required");

        // Toggle active
        if (action === "toggle") {
          const { data: current } = await serviceClient
            .from("business_rules")
            .select("is_active")
            .eq("id", id)
            .single();
          if (!current) return errorResponse("Not found", 404);

          const { data, error } = await serviceClient
            .from("business_rules")
            .update({ is_active: !current.is_active })
            .eq("id", id)
            .select()
            .single();
          if (error) return errorResponse(error.message);
          return jsonResponse(data);
        }

        const body = await req.json();
        const { data, error } = await serviceClient
          .from("business_rules")
          .update({
            name: body.name,
            description: body.description,
            conditions: body.conditions,
            actions: body.actions,
            condition_logic: body.condition_logic,
            schedule: body.schedule,
            is_active: body.is_active,
          })
          .eq("id", id)
          .select()
          .single();
        if (error) return errorResponse(error.message);
        return jsonResponse(data);
      }

      case "DELETE": {
        if (!id) return errorResponse("ID required");
        const { error } = await serviceClient
          .from("business_rules")
          .delete()
          .eq("id", id);
        if (error) return errorResponse(error.message);
        return jsonResponse({ success: true });
      }

      default:
        return errorResponse("Method not allowed", 405);
    }
  } catch (err) {
    return errorResponse(err.message || "Internal error", 500);
  }
});
