import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  try {
    // Find pending approval steps older than 24 hours
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { data: overdueSteps } = await supabase
      .from("leave_approval_steps")
      .select("*, leave_requests(id, employee_id, employees(name))")
      .eq("status", "pending")
      .lt("created_at", cutoff);

    if (!overdueSteps || overdueSteps.length === 0) {
      return new Response(JSON.stringify({ message: "No overdue steps", escalated: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let escalated = 0;

    for (const step of overdueSteps) {
      const escalationMap: Record<string, string> = {
        manager: "hr",
        hr: "director",
        director: "super_admin",
      };

      const nextRole = escalationMap[step.approver_role];
      if (!nextRole) continue;

      // Send reminder to current approver
      const { data: currentApprovers } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", step.approver_role);

      for (const approver of currentApprovers || []) {
        await supabase.from("notifications").insert({
          user_id: approver.user_id,
          title: "Overdue Leave Approval",
          message: `A leave request from ${step.leave_requests?.employees?.name || "an employee"} has been pending your approval for over 24 hours.`,
          type: "escalation_reminder",
        });
      }

      // Escalate to next authority
      const { data: escalatedApprovers } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", nextRole);

      for (const approver of escalatedApprovers || []) {
        await supabase.from("notifications").insert({
          user_id: approver.user_id,
          title: "Escalated Leave Request",
          message: `A leave request from ${step.leave_requests?.employees?.name || "an employee"} has been escalated to you due to no response from ${step.approver_role}.`,
          type: "escalation",
        });
      }

      // Log the escalation
      await supabase.from("leave_audit_log").insert({
        leave_request_id: step.leave_request_id,
        action: "escalated",
        actor_id: "00000000-0000-0000-0000-000000000000",
        actor_name: "System",
        actor_role: "system",
        comment: `Auto-escalated from ${step.approver_role} to ${nextRole} after 24h without response.`,
      });

      escalated++;
    }

    return new Response(JSON.stringify({ message: "Escalation complete", escalated }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
