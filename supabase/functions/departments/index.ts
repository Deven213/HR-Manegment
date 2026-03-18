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
          const { data, error } = await supabase.from("departments").select("*").eq("id", id).single();
          if (error) return err(error.message, 404);
          return json(data);
        }
        const { data, error } = await supabase.from("departments").select("*").order("name");
        if (error) return err(error.message);
        return json(data);
      }

      case "POST": {
        if (role !== "super_admin") return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase.from("departments").insert(body).select().single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      case "PUT": {
        if (!id) return err("ID required");
        if (role !== "super_admin") return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase.from("departments").update(body).eq("id", id).select().single();
        if (error) return err(error.message);
        return json(data);
      }

      case "DELETE": {
        if (!id) return err("ID required");
        if (role !== "super_admin") return err("Forbidden", 403);
        const { error } = await supabase.from("departments").delete().eq("id", id);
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
