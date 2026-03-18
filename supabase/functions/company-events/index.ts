import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Unauthorized" }, 401);

  const { data: { user }, error: authErr } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
  if (authErr || !user) return json({ error: "Unauthorized" }, 401);

  const { data: roleData } = await supabase.rpc("get_user_role", { _user_id: user.id });
  const role = roleData || "employee";
  const isAdmin = role === "super_admin" || role === "hr";

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const action = url.searchParams.get("action");

  try {
    // ── Greetings sub-routes ──
    if (action === "greetings" && req.method === "GET" && id) {
      const { data, error } = await supabase
        .from("event_greetings")
        .select("*")
        .eq("event_id", id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return json({ data });
    }

    if (action === "post_greeting" && req.method === "POST") {
      const body = await req.json();
      const { data: profile } = await supabase
        .from("profiles")
        .select("name")
        .eq("user_id", user.id)
        .single();

      const { data, error } = await supabase.from("event_greetings").insert({
        event_id: body.event_id,
        user_id: user.id,
        author_name: profile?.name || user.email,
        message: body.message,
      }).select().single();
      if (error) throw error;
      return json(data, 201);
    }

    if (action === "delete_greeting" && req.method === "DELETE" && id) {
      const { error } = await supabase.from("event_greetings").delete().eq("id", id);
      if (error) throw error;
      return json({ success: true });
    }

    // ── Events CRUD ──
    if (req.method === "GET") {
      const page = parseInt(url.searchParams.get("page") || "1");
      const pageSize = parseInt(url.searchParams.get("page_size") || "50");
      const search = url.searchParams.get("search") || "";
      const statusFilter = url.searchParams.get("status") || "";

      if (id) {
        const { data, error } = await supabase
          .from("company_events")
          .select("*")
          .eq("id", id)
          .single();
        if (error) throw error;
        return json(data);
      }

      let query = supabase.from("company_events").select("*", { count: "exact" });
      if (search) query = query.ilike("title", `%${search}%`);
      if (statusFilter) query = query.eq("status", statusFilter);

      query = query.order("event_date", { ascending: true })
        .range((page - 1) * pageSize, page * pageSize - 1);

      const { data, count, error } = await query;
      if (error) throw error;
      return json({ data: data || [], total: count || 0 });
    }

    if (!isAdmin) return json({ error: "Forbidden" }, 403);

    if (req.method === "POST") {
      const body = await req.json();
      const { data, error } = await supabase.from("company_events").insert({
        ...body,
        created_by: user.id,
      }).select().single();
      if (error) throw error;

      // Send notifications to participants
      await sendEventNotifications(supabase, data, user.id);

      return json(data, 201);
    }

    if (req.method === "PUT" && id) {
      const body = await req.json();
      const { data, error } = await supabase
        .from("company_events")
        .update(body)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return json(data);
    }

    if (req.method === "DELETE" && id) {
      const { error } = await supabase.from("company_events").delete().eq("id", id);
      if (error) throw error;
      return json({ success: true });
    }

    return json({ error: "Not found" }, 404);
  } catch (err) {
    return json({ error: err.message }, 500);
  }
});

async function sendEventNotifications(
  supabase: ReturnType<typeof createClient>,
  event: any,
  creatorId: string,
) {
  // Determine target employees
  let employeeQuery = supabase.from("employees").select("user_id, name").not("user_id", "is", null);
  
  if (event.participants_type === "departments" && event.department_ids?.length) {
    employeeQuery = employeeQuery.in("department_id", event.department_ids);
  }

  const { data: employees } = await employeeQuery;
  if (!employees?.length) return;

  const notifications = employees
    .filter((e: any) => e.user_id)
    .map((e: any) => ({
      user_id: e.user_id,
      title: event.is_welcome_event ? `Welcome New Team Member!` : `New Event: ${event.title}`,
      message: event.is_welcome_event
        ? `${event.description || "A new team member has joined! Send them a greeting."}`
        : `${event.title} on ${event.event_date}. ${event.description || ""}`.trim(),
      type: "document" as const,
    }));

  if (notifications.length) {
    await supabase.from("notifications").insert(notifications);
  }
}
