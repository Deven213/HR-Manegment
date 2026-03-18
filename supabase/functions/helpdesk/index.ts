import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
function err(msg: string, status = 400) {
  return json({ error: msg }, status);
}

// SLA hours by priority
const SLA_HOURS: Record<string, number> = {
  low: 72,
  medium: 48,
  high: 24,
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Auth
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return err("Missing auth", 401);
  const token = authHeader.replace("Bearer ", "");
  const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !user) return err("Unauthorized", 401);

  // Get role & employee
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();
  const role = roleRow?.role || "employee";

  const { data: empRow } = await supabase
    .from("employees")
    .select("id, name, manager_id")
    .eq("user_id", user.id)
    .single();

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const action = url.searchParams.get("action"); // "comment" | "assign" | "status"

  try {
    // ── GET ────────────────────────────────────────────
    if (req.method === "GET") {
      if (id) {
        // Get single ticket with comments
        const { data: ticket, error } = await supabase
          .from("helpdesk_tickets")
          .select("*, employees!helpdesk_tickets_employee_id_fkey(name)")
          .eq("id", id)
          .single();
        if (error) return err(error.message);

        // Check access
        if (!["super_admin", "hr"].includes(role)) {
          if (ticket.employee_id !== empRow?.id) {
            // Check if manager
            if (role === "manager") {
              const { data: managed } = await supabase.rpc("get_managed_employee_ids", { _user_id: user.id });
              if (!managed?.includes(ticket.employee_id)) return err("Forbidden", 403);
            } else {
              return err("Forbidden", 403);
            }
          }
        }

        // Get comments
        const { data: comments } = await supabase
          .from("ticket_comments")
          .select("*")
          .eq("ticket_id", id)
          .order("created_at", { ascending: true });

        // Get assignee name
        let assignee_name = null;
        if (ticket.assigned_to) {
          const { data: assignee } = await supabase
            .from("employees")
            .select("name")
            .eq("id", ticket.assigned_to)
            .single();
          assignee_name = assignee?.name;
        }

        return json({
          ...ticket,
          assignee_name,
          comments: comments || [],
        });
      }

      // List tickets
      const page = parseInt(url.searchParams.get("page") || "1");
      const pageSize = parseInt(url.searchParams.get("page_size") || "20");
      const search = url.searchParams.get("search") || "";
      const statusFilter = url.searchParams.get("status") || "";
      const priorityFilter = url.searchParams.get("priority") || "";
      const categoryFilter = url.searchParams.get("category") || "";

      let query = supabase
        .from("helpdesk_tickets")
        .select("*, employees!helpdesk_tickets_employee_id_fkey(name)", { count: "exact" });

      // Role-based filtering
      if (!["super_admin", "hr"].includes(role)) {
        if (role === "manager" && empRow) {
          const { data: managed } = await supabase.rpc("get_managed_employee_ids", { _user_id: user.id });
          const ids = [empRow.id, ...(managed || [])];
          query = query.in("employee_id", ids);
        } else if (empRow) {
          query = query.eq("employee_id", empRow.id);
        }
      }

      if (search) query = query.or(`subject.ilike.%${search}%,ticket_id.ilike.%${search}%`);
      if (statusFilter) query = query.eq("status", statusFilter);
      if (priorityFilter) query = query.eq("priority", priorityFilter);
      if (categoryFilter) query = query.eq("category", categoryFilter);

      const from = (page - 1) * pageSize;
      query = query.order("created_at", { ascending: false }).range(from, from + pageSize - 1);

      const { data, count, error } = await query;
      if (error) return err(error.message);
      return json({ data: data || [], total: count || 0 });
    }

    // ── POST ───────────────────────────────────────────
    if (req.method === "POST") {
      if (action === "comment") {
        // Add comment
        if (!id) return err("ticket id required");
        const body = await req.json();
        const { data: comment, error } = await supabase
          .from("ticket_comments")
          .insert({
            ticket_id: id,
            author_id: user.id,
            author_name: empRow?.name || user.email,
            author_role: role,
            content: body.content,
            is_internal: body.is_internal || false,
          })
          .select()
          .single();
        if (error) return err(error.message);
        return json(comment, 201);
      }

      // Create ticket
      if (!empRow) return err("Employee record not found");
      const body = await req.json();
      const ticketNum = `TKT-${Date.now().toString(36).toUpperCase()}`;
      const priority = body.priority || "medium";
      const slaHours = SLA_HOURS[priority] || 48;
      const slaDue = new Date(Date.now() + slaHours * 60 * 60 * 1000).toISOString();

      const { data: ticket, error } = await supabase
        .from("helpdesk_tickets")
        .insert({
          ticket_id: ticketNum,
          employee_id: empRow.id,
          category: body.category,
          subject: body.subject,
          description: body.description || null,
          priority,
          sla_due_at: slaDue,
        })
        .select()
        .single();
      if (error) return err(error.message);

      // Notify HR users about new ticket
      const { data: hrUsers } = await supabase
        .from("user_roles")
        .select("user_id")
        .in("role", ["super_admin", "hr"]);

      if (hrUsers?.length) {
        const notifications = hrUsers.map((u: { user_id: string }) => ({
          user_id: u.user_id,
          title: "New Helpdesk Ticket",
          message: `${empRow.name} raised ticket ${ticketNum}: ${body.subject}`,
          type: "task" as const,
        }));
        await supabase.from("notifications").insert(notifications);
      }

      return json(ticket, 201);
    }

    // ── PUT ────────────────────────────────────────────
    if (req.method === "PUT") {
      if (!id) return err("id required");
      const body = await req.json();

      // Assignment (HR/admin only)
      if (action === "assign") {
        if (!["super_admin", "hr"].includes(role)) return err("Forbidden", 403);
        const { data, error } = await supabase
          .from("helpdesk_tickets")
          .update({ assigned_to: body.assigned_to })
          .eq("id", id)
          .select()
          .single();
        if (error) return err(error.message);

        // Notify assignee
        if (body.assigned_to) {
          const { data: assignee } = await supabase
            .from("employees")
            .select("user_id")
            .eq("id", body.assigned_to)
            .single();
          if (assignee?.user_id) {
            await supabase.from("notifications").insert({
              user_id: assignee.user_id,
              title: "Ticket Assigned to You",
              message: `Ticket ${data.ticket_id} has been assigned to you: ${data.subject}`,
              type: "task",
            });
          }
        }
        return json(data);
      }

      // Status update (HR/admin or assigned agent)
      if (action === "status") {
        if (!["super_admin", "hr"].includes(role)) {
          // Check if assigned to this user
          const { data: ticket } = await supabase
            .from("helpdesk_tickets")
            .select("assigned_to, employee_id")
            .eq("id", id)
            .single();
          if (ticket?.assigned_to !== empRow?.id && ticket?.employee_id !== empRow?.id) {
            return err("Forbidden", 403);
          }
        }

        const update: Record<string, unknown> = { status: body.status };
        if (body.status === "resolved") update.resolved_at = new Date().toISOString();

        const { data, error } = await supabase
          .from("helpdesk_tickets")
          .update(update)
          .eq("id", id)
          .select("*, employees!helpdesk_tickets_employee_id_fkey(name, user_id)")
          .single();
        if (error) return err(error.message);

        // Notify ticket owner about status change
        if (data.employees?.user_id) {
          await supabase.from("notifications").insert({
            user_id: data.employees.user_id,
            title: "Ticket Status Updated",
            message: `Your ticket ${data.ticket_id} is now ${body.status}`,
            type: "task",
          });
        }

        return json(data);
      }

      return err("Unknown action");
    }

    return err("Method not allowed", 405);
  } catch (e) {
    return err(e.message || "Internal error", 500);
  }
});
