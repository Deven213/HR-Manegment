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
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, search, from, to };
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

  const { data: roleData } = await authClient.rpc("get_user_role", { _user_id: user.id });
  const role = roleData as string | null;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const url = new URL(req.url);
  const id = url.searchParams.get("id");

  try {
    switch (req.method) {
      case "GET": {
        if (id) {
          const { data, error } = await supabase
            .from("assets")
            .select("*, employees(name)")
            .eq("id", id)
            .single();
          if (error) return err(error.message, 404);

          if (role === "employee") {
            const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
            if (data.assigned_to !== empId) return err("Forbidden", 403);
          }
          return json(data);
        }

        const { search, from, to } = parsePagination(url);

        let query = supabase.from("assets").select("*, employees(name)", { count: "exact" }).order("created_at", { ascending: false });

        if (role === "employee") {
          const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
          if (empId) query = query.eq("assigned_to", empId);
          else return json({ data: [], total: 0 });
        }

        if (search) {
          query = query.or(`name.ilike.%${search}%,asset_id.ilike.%${search}%`);
        }

        query = query.range(from, to);

        const { data, error, count } = await query;
        if (error) return err(error.message);
        return json({ data: data || [], total: count || 0 });
      }

      case "POST": {
        if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase.from("assets").insert(body).select("*, employees(name)").single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      case "PUT": {
        if (!id) return err("ID required");
        if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase.from("assets").update(body).eq("id", id).select("*, employees(name)").single();
        if (error) return err(error.message);
        return json(data);
      }

      case "DELETE": {
        if (!id) return err("ID required");
        if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
        const { error } = await supabase.from("assets").delete().eq("id", id);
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
