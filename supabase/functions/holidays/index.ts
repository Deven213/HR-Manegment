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

  // Auth
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Unauthorized" }, 401);
  const { data: { user }, error: authErr } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
  if (authErr || !user) return json({ error: "Unauthorized" }, 401);

  // Get user role
  const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", user.id).single();
  const role = roleData?.role || "employee";
  const isAdmin = role === "super_admin" || role === "hr";

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const year = url.searchParams.get("year");

  try {
    // GET
    if (req.method === "GET") {
      if (id) {
        const { data, error } = await supabase.from("holidays").select("*, departments(name)").eq("id", id).single();
        if (error) throw error;
        return json(data);
      }
      let query = supabase.from("holidays").select("*, departments(name)", { count: "exact" }).eq("is_active", true).order("date", { ascending: true });
      if (year) query = query.eq("year", parseInt(year));
      const page = parseInt(url.searchParams.get("page") || "1");
      const pageSize = parseInt(url.searchParams.get("page_size") || "100");
      query = query.range((page - 1) * pageSize, page * pageSize - 1);
      const { data, error, count } = await query;
      if (error) throw error;
      return json({ data, total: count || 0, page, page_size: pageSize });
    }

    // POST - Create
    if (req.method === "POST") {
      if (!isAdmin) return json({ error: "Forbidden" }, 403);
      const body = await req.json();
      
      // Support bulk insert
      if (Array.isArray(body)) {
        const records = body.map((h: any) => ({ ...h, created_by: user.id, year: h.year || new Date(h.date).getFullYear() }));
        const { data, error } = await supabase.from("holidays").insert(records).select();
        if (error) throw error;
        return json(data, 201);
      }
      
      const record = { ...body, created_by: user.id, year: body.year || new Date(body.date).getFullYear() };
      const { data, error } = await supabase.from("holidays").insert(record).select("*, departments(name)").single();
      if (error) throw error;
      return json(data, 201);
    }

    // PUT - Update
    if (req.method === "PUT") {
      if (!isAdmin) return json({ error: "Forbidden" }, 403);
      if (!id) return json({ error: "Missing id" }, 400);
      const body = await req.json();
      if (body.date) body.year = new Date(body.date).getFullYear();
      const { data, error } = await supabase.from("holidays").update(body).eq("id", id).select("*, departments(name)").single();
      if (error) throw error;
      return json(data);
    }

    // DELETE
    if (req.method === "DELETE") {
      if (!isAdmin) return json({ error: "Forbidden" }, 403);
      if (!id) return json({ error: "Missing id" }, 400);
      const { error } = await supabase.from("holidays").update({ is_active: false }).eq("id", id);
      if (error) throw error;
      return json({ success: true });
    }

    return json({ error: "Method not allowed" }, 405);
  } catch (err) {
    return json({ error: err.message }, 500);
  }
});
