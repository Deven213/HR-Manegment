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
  const action = url.searchParams.get("action");

  try {
    // ── Upload file action ─────────────────────────────
    if (req.method === "POST" && action === "upload") {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      const name = formData.get("name") as string;
      const type = formData.get("type") as string;
      const employeeId = formData.get("employee_id") as string;

      if (!file || !name || !type || !employeeId) return err("Missing required fields");

      if (role === "employee") {
        const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
        if (employeeId !== empId) return err("Forbidden", 403);
      }

      let version = 1;
      let originalDocumentId: string | null = null;

      const { data: existing } = await supabase
        .from("documents")
        .select("id, version, original_document_id")
        .eq("employee_id", employeeId)
        .eq("type", type)
        .order("version", { ascending: false })
        .limit(1);

      if (existing && existing.length > 0) {
        version = existing[0].version + 1;
        originalDocumentId = existing[0].original_document_id || existing[0].id;
      }

      const fileExt = file.name.split(".").pop() || "pdf";
      const filePath = `${employeeId}/${type}_v${version}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(filePath, file, { contentType: file.type, upsert: false });

      if (uploadError) return err(`Upload failed: ${uploadError.message}`);

      const fileSize = file.size < 1024 * 1024
        ? `${(file.size / 1024).toFixed(1)} KB`
        : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

      const { data: doc, error: insertError } = await supabase
        .from("documents")
        .insert({
          name,
          type,
          employee_id: employeeId,
          uploaded_by: user.id,
          file_path: filePath,
          file_size: fileSize,
          status: "pending",
          version,
          original_document_id: originalDocumentId,
        })
        .select("*, employees(name)")
        .single();

      if (insertError) return err(insertError.message);

      const { data: hrUsers } = await supabase
        .from("user_roles")
        .select("user_id")
        .in("role", ["hr", "super_admin"]);

      if (hrUsers) {
        const { data: emp } = await supabase.from("employees").select("name").eq("id", employeeId).single();
        const notifications = hrUsers.map((u: { user_id: string }) => ({
          user_id: u.user_id,
          title: "Document Pending Approval",
          message: `${emp?.name || "An employee"} uploaded a ${name} requiring approval.`,
          type: "document",
        }));
        await supabase.from("notifications").insert(notifications);
      }

      return json(doc, 201);
    }

    // ── Approval action (approve/reject) ───────────────
    if (req.method === "PUT" && action === "approve" && id) {
      if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
      const { data, error } = await supabase
        .from("documents")
        .update({ status: "approved" })
        .eq("id", id)
        .select("*, employees(name)")
        .single();
      if (error) return err(error.message);

      if (data.employees?.name) {
        const { data: emp } = await supabase.from("employees").select("user_id").eq("id", data.employee_id).single();
        if (emp?.user_id) {
          await supabase.from("notifications").insert({
            user_id: emp.user_id,
            title: "Document Approved",
            message: `Your document "${data.name}" has been approved.`,
            type: "document",
          });
        }
      }
      return json(data);
    }

    if (req.method === "PUT" && action === "reject" && id) {
      if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
      const { data, error } = await supabase
        .from("documents")
        .update({ status: "rejected" })
        .eq("id", id)
        .select("*, employees(name)")
        .single();
      if (error) return err(error.message);

      if (data.employees?.name) {
        const { data: emp } = await supabase.from("employees").select("user_id").eq("id", data.employee_id).single();
        if (emp?.user_id) {
          await supabase.from("notifications").insert({
            user_id: emp.user_id,
            title: "Document Rejected",
            message: `Your document "${data.name}" has been rejected. Please re-upload.`,
            type: "document",
          });
        }
      }
      return json(data);
    }

    // ── Preview URL ────────────────────────────────────
    if (req.method === "GET" && action === "preview" && id) {
      const { data: doc, error } = await supabase
        .from("documents")
        .select("*")
        .eq("id", id)
        .single();
      if (error || !doc) return err("Document not found", 404);

      if (role === "employee") {
        const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
        if (doc.employee_id !== empId) return err("Forbidden", 403);
      }

      if (!doc.file_path) return err("No file attached");

      const { data: signedUrl } = await supabase.storage
        .from("documents")
        .createSignedUrl(doc.file_path, 3600);

      if (!signedUrl) return err("Could not generate preview URL");
      return json({ url: signedUrl.signedUrl });
    }

    // ── Version history ────────────────────────────────
    if (req.method === "GET" && action === "versions" && id) {
      const { data: doc } = await supabase.from("documents").select("original_document_id").eq("id", id).single();
      if (!doc) return err("Not found", 404);

      const rootId = doc.original_document_id || id;
      const { data, error } = await supabase
        .from("documents")
        .select("*, employees(name)")
        .or(`id.eq.${rootId},original_document_id.eq.${rootId}`)
        .order("version", { ascending: false });

      if (error) return err(error.message);
      return json(data);
    }

    // ── Standard CRUD ──────────────────────────────────
    switch (req.method) {
      case "GET": {
        if (id) {
          const { data, error } = await supabase
            .from("documents")
            .select("*, employees(name)")
            .eq("id", id)
            .single();
          if (error) return err(error.message, 404);

          if (role === "employee") {
            const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
            if (data.employee_id !== empId) return err("Forbidden", 403);
          }
          return json(data);
        }

        const { search, from, to } = parsePagination(url);

        let query = supabase.from("documents").select("*, employees(name)", { count: "exact" }).order("created_at", { ascending: false });

        if (role === "employee") {
          const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
          if (empId) query = query.eq("employee_id", empId);
          else return json({ data: [], total: 0 });
        }

        if (search) {
          query = query.or(`name.ilike.%${search}%,type.ilike.%${search}%`);
        }

        query = query.range(from, to);

        const { data, error, count } = await query;
        if (error) return err(error.message);
        return json({ data: data || [], total: count || 0 });
      }

      case "DELETE": {
        if (!id) return err("ID required");
        if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
        const { error } = await supabase.from("documents").delete().eq("id", id);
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
