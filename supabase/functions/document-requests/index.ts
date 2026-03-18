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

function fillTemplate(template: string, data: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => data[key] || "N/A");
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
  const isAdmin = ["super_admin", "hr"].includes(role || "");

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const action = url.searchParams.get("action");

  try {
    // ── List templates ─────────────────────────────────
    if (req.method === "GET" && action === "templates") {
      const { data, error } = await supabase
        .from("document_templates")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) return err(error.message);
      return json(data);
    }

    // ── Generate document (HR/Admin direct generation) ─
    if (req.method === "POST" && action === "generate") {
      if (!isAdmin) return err("Forbidden", 403);

      const body = await req.json();
      const { template_id, employee_id, request_id } = body;

      if (!template_id || !employee_id) return err("template_id and employee_id required");

      // Get template
      const { data: template } = await supabase
        .from("document_templates")
        .select("*")
        .eq("id", template_id)
        .single();
      if (!template) return err("Template not found", 404);

      // Get employee details
      const { data: emp } = await supabase
        .from("employees")
        .select("*, departments(name)")
        .eq("id", employee_id)
        .single();
      if (!emp) return err("Employee not found", 404);

      // Fill template
      const templateData: Record<string, string> = {
        employee_name: emp.name,
        employee_id: emp.employee_id,
        joining_date: new Date(emp.joining_date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
        role: emp.role,
        department: emp.departments?.name || "N/A",
        salary: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(emp.salary),
        current_date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
        email: emp.email,
        phone: emp.phone || "N/A",
        address: emp.address || "N/A",
        employment_type: emp.employment_type,
        status: emp.status,
      };

      const content = fillTemplate(template.content_template, templateData);

      // Generate HTML document
      const htmlDoc = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${template.name}</title>
<style>
body { font-family: 'Times New Roman', serif; max-width: 800px; margin: 40px auto; padding: 40px; line-height: 1.8; color: #333; }
.header { text-align: center; border-bottom: 3px double #333; padding-bottom: 20px; margin-bottom: 30px; }
.header h1 { font-size: 24px; margin: 0; text-transform: uppercase; letter-spacing: 2px; }
.header p { margin: 5px 0; color: #666; }
.date { text-align: right; margin-bottom: 20px; }
.content { text-align: justify; font-size: 16px; margin: 30px 0; }
.footer { margin-top: 60px; }
.signature { margin-top: 40px; border-top: 1px solid #333; width: 200px; padding-top: 5px; }
</style></head><body>
<div class="header"><h1>HRFlow</h1><p>Human Resources Department</p></div>
<div class="date">Date: ${templateData.current_date}</div>
<h2 style="text-align:center; text-decoration: underline;">${template.name}</h2>
<div class="content"><p>${content}</p></div>
<div class="footer">
<p>For and on behalf of the Organization,</p>
<div class="signature"><p>Authorized Signatory<br>HR Department</p></div>
</div></body></html>`;

      // Store in storage
      const filePath = `generated/${employee_id}/${template.type}_${Date.now()}.html`;
      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(filePath, new Blob([htmlDoc], { type: "text/html" }), {
          contentType: "text/html",
          upsert: false,
        });

      if (uploadError) return err(`Storage error: ${uploadError.message}`);

      // If this is from a request, update it
      if (request_id) {
        await supabase
          .from("document_requests")
          .update({
            status: "completed",
            generated_file_path: filePath,
            generated_at: new Date().toISOString(),
            generated_by: user.id,
          })
          .eq("id", request_id);

        // Notify employee
        const { data: empUser } = await supabase
          .from("employees")
          .select("user_id, name")
          .eq("id", employee_id)
          .single();

        if (empUser?.user_id) {
          await supabase.from("notifications").insert({
            user_id: empUser.user_id,
            title: "Document Ready",
            message: `Your requested ${template.name} has been generated and is ready for download.`,
            type: "document",
          });
        }
      }

      // Also store as a document record
      const { data: docRecord } = await supabase
        .from("documents")
        .insert({
          name: `${template.name} - ${emp.name}`,
          type: template.type,
          employee_id,
          uploaded_by: user.id,
          file_path: filePath,
          file_size: `${(htmlDoc.length / 1024).toFixed(1)} KB`,
          status: "approved",
          version: 1,
        })
        .select("*, employees(name)")
        .single();

      return json({ document: docRecord, file_path: filePath }, 201);
    }

    // ── Submit request (Employee) ──────────────────────
    if (req.method === "POST" && !action) {
      const body = await req.json();
      const { template_id, reason } = body;

      if (!template_id) return err("template_id required");

      const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
      if (!empId) return err("Employee profile not found", 404);

      // Check for duplicate pending request
      const { data: existing } = await supabase
        .from("document_requests")
        .select("id")
        .eq("employee_id", empId)
        .eq("template_id", template_id)
        .eq("status", "pending")
        .limit(1);

      if (existing && existing.length > 0) {
        return err("You already have a pending request for this document type");
      }

      const { data: request, error: insertError } = await supabase
        .from("document_requests")
        .insert({
          employee_id: empId,
          template_id,
          reason: reason || null,
          status: "pending",
        })
        .select("*, document_templates(name, type), employees(name)")
        .single();

      if (insertError) return err(insertError.message);

      // Notify HR
      const { data: hrUsers } = await supabase
        .from("user_roles")
        .select("user_id")
        .in("role", ["hr", "super_admin"]);

      if (hrUsers) {
        const { data: emp } = await supabase.from("employees").select("name").eq("id", empId).single();
        const templateName = request.document_templates?.name || "a document";
        const notifications = hrUsers.map((u: { user_id: string }) => ({
          user_id: u.user_id,
          title: "Document Request",
          message: `${emp?.name || "An employee"} has requested ${templateName}.`,
          type: "document",
        }));
        await supabase.from("notifications").insert(notifications);
      }

      return json(request, 201);
    }

    // ── Approve/Reject request (HR) ────────────────────
    if (req.method === "PUT" && id) {
      if (!isAdmin) return err("Forbidden", 403);

      const body = await req.json();
      const newStatus = body.status; // "approved" or "rejected"
      const rejectedReason = body.rejected_reason;

      if (!["approved", "rejected"].includes(newStatus)) return err("Invalid status");

      if (newStatus === "rejected") {
        const { data, error } = await supabase
          .from("document_requests")
          .update({ status: "rejected", rejected_reason: rejectedReason || null })
          .eq("id", id)
          .select("*, document_templates(name, type), employees(name, user_id)")
          .single();

        if (error) return err(error.message);

        // Notify employee
        if (data.employees?.user_id) {
          await supabase.from("notifications").insert({
            user_id: data.employees.user_id,
            title: "Document Request Rejected",
            message: `Your request for ${data.document_templates?.name || "a document"} has been rejected.${rejectedReason ? ` Reason: ${rejectedReason}` : ""}`,
            type: "document",
          });
        }

        return json(data);
      }

      // For approved, just update status (HR will generate separately)
      const { data, error } = await supabase
        .from("document_requests")
        .update({ status: "approved" })
        .eq("id", id)
        .select("*, document_templates(name, type), employees(name)")
        .single();

      if (error) return err(error.message);
      return json(data);
    }

    // ── Preview / signed URL ─────────────────────────
    if (req.method === "GET" && action === "preview") {
      const filePath = url.searchParams.get("file_path");
      if (!filePath) return err("file_path required");

      const { data: signedUrl } = await supabase.storage
        .from("documents")
        .createSignedUrl(filePath, 3600);

      if (!signedUrl?.signedUrl) return err("Could not generate preview URL");
      return json({ url: signedUrl.signedUrl });
    }

    // ── List requests ──────────────────────────────────
    if (req.method === "GET") {
      if (id) {
        const { data, error } = await supabase
          .from("document_requests")
          .select("*, document_templates(name, type, description), employees(name)")
          .eq("id", id)
          .single();
        if (error) return err(error.message, 404);
        return json(data);
      }

      const { search, from, to } = parsePagination(url);

      let query = supabase
        .from("document_requests")
        .select("*, document_templates(name, type, description), employees(name)", { count: "exact" })
        .order("created_at", { ascending: false });

      if (!isAdmin) {
        const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
        if (empId) query = query.eq("employee_id", empId);
        else return json({ data: [], total: 0 });
      }

      const statusFilter = url.searchParams.get("status");
      if (statusFilter && statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      if (search) {
        query = query.or(`reason.ilike.%${search}%`);
      }

      query = query.range(from, to);

      const { data, error, count } = await query;
      if (error) return err(error.message);
      return json({ data: data || [], total: count || 0 });
    }

    // ── Delete request ─────────────────────────────────
    if (req.method === "DELETE" && id) {
      if (!isAdmin) return err("Forbidden", 403);
      const { error } = await supabase.from("document_requests").delete().eq("id", id);
      if (error) return err(error.message);
      return json({ success: true });
    }

    return err("Method not allowed", 405);
  } catch (e) {
    return err(e.message, 500);
  }
});
