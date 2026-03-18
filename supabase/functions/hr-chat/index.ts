import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Not authenticated");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Not authenticated");

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { messages } = await req.json();

    // Fetch user role and profile
    const [{ data: roleData }, { data: profile }] = await Promise.all([
      serviceClient.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
      serviceClient.from("profiles").select("name, email").eq("user_id", user.id).maybeSingle(),
    ]);

    const userRole = roleData?.role || "employee";
    const userName = profile?.name || user.email || "User";
    const isAdmin = userRole === "super_admin" || userRole === "hr";

    // Fetch employee context
    const { data: employee } = await serviceClient
      .from("employees")
      .select("*, departments(name)")
      .eq("user_id", user.id)
      .maybeSingle();

    let contextParts: string[] = [];

    // Always show correct user info from profile
    contextParts.push(`CURRENT USER:
- Name: ${userName}
- Email: ${profile?.email || user.email}
- System Role: ${userRole}`);

    if (employee) {
      // Leave requests
      const { data: leaves } = await serviceClient
        .from("leave_requests")
        .select("*")
        .eq("employee_id", employee.id)
        .order("created_at", { ascending: false })
        .limit(20);

      // Payroll records
      const { data: payroll } = await serviceClient
        .from("payroll_records")
        .select("*")
        .eq("employee_id", employee.id)
        .order("month", { ascending: false })
        .limit(12);

      // Documents
      const { data: documents } = await serviceClient
        .from("documents")
        .select("*")
        .eq("employee_id", employee.id)
        .order("created_at", { ascending: false });

      // Assets
      const { data: assets } = await serviceClient
        .from("assets")
        .select("*")
        .eq("assigned_to", employee.id);

      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;

      const approvedLeavesThisMonth = (leaves || []).filter(l => {
        const start = new Date(l.start_date);
        return l.status === "approved" && start.getFullYear() === currentYear && (start.getMonth() + 1) === currentMonth;
      });
      const usedThisMonth = approvedLeavesThisMonth.reduce((sum: number, l: any) => sum + (l.total_days || 1), 0);
      const allowedPerMonth = employee.allowed_leaves_per_month || 2;
      const remainingThisMonth = Math.max(0, allowedPerMonth - usedThisMonth);

      const approvedThisYear = (leaves || []).filter(l => {
        const start = new Date(l.start_date);
        return l.status === "approved" && start.getFullYear() === currentYear;
      });
      const totalUsedThisYear = approvedThisYear.reduce((sum: number, l: any) => sum + (l.total_days || 1), 0);

      contextParts.push(`EMPLOYEE PROFILE:
- Name: ${employee.name}
- Employee ID: ${employee.employee_id}
- Email: ${employee.email}
- Department: ${employee.departments?.name || "N/A"}
- Role: ${employee.role}
- Employment Type: ${employee.employment_type}
- Joining Date: ${employee.joining_date}
- Salary: ₹${Number(employee.salary).toLocaleString("en-IN")}
- Status: ${employee.status}`);

      contextParts.push(`LEAVE BALANCE:
- Allowed leaves per month: ${allowedPerMonth}
- Used this month: ${usedThisMonth}
- Remaining this month: ${remainingThisMonth}
- Total used this year (${currentYear}): ${totalUsedThisYear}`);

      if (leaves && leaves.length > 0) {
        const leaveList = leaves.map((l: any) =>
          `  - ${l.type} | ${l.start_date} to ${l.end_date} (${l.total_days} days) | Status: ${l.status} | Stage: ${l.workflow_stage}`
        ).join("\n");
        contextParts.push(`RECENT LEAVE REQUESTS:\n${leaveList}`);
      } else {
        contextParts.push("LEAVE REQUESTS: None found.");
      }

      if (payroll && payroll.length > 0) {
        const payrollList = payroll.map((p: any) =>
          `  - ${p.month} | Basic: ₹${p.basic_salary} | Allowances: ₹${p.allowances} | Deductions: ₹${p.deductions} | Leave Deductions: ₹${p.leave_deductions} | Bonus: ₹${p.bonus} | Net: ₹${p.net_salary} | Status: ${p.status}`
        ).join("\n");
        contextParts.push(`PAYROLL RECORDS:\n${payrollList}`);
      } else {
        contextParts.push("PAYROLL RECORDS: None found.");
      }

      if (documents && documents.length > 0) {
        const docList = documents.map((d: any) =>
          `  - ${d.name} (${d.type}) | Version: ${d.version} | Status: ${d.status} | Uploaded: ${new Date(d.created_at).toLocaleDateString()}`
        ).join("\n");
        contextParts.push(`UPLOADED DOCUMENTS:\n${docList}`);
      } else {
        contextParts.push("DOCUMENTS: None uploaded.");
      }

      if (assets && assets.length > 0) {
        const assetList = assets.map((a: any) =>
          `  - ${a.name} (${a.type}) | Asset ID: ${a.asset_id} | Condition: ${a.condition} | Status: ${a.status}`
        ).join("\n");
        contextParts.push(`ASSIGNED ASSETS:\n${assetList}`);
      } else {
        contextParts.push("ASSETS: None assigned.");
      }
    }

    // For admin/HR roles, fetch company-wide data
    if (isAdmin) {
      const [
        { count: totalEmployees },
        { data: allDepartments },
        { count: activeEmployees },
        { count: pendingLeaves },
        { count: pendingDocs },
        { data: allAssets },
      ] = await Promise.all([
        serviceClient.from("employees").select("*", { count: "exact", head: true }),
        serviceClient.from("departments").select("name"),
        serviceClient.from("employees").select("*", { count: "exact", head: true }).eq("status", "active"),
        serviceClient.from("leave_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
        serviceClient.from("documents").select("*", { count: "exact", head: true }).eq("status", "pending"),
        serviceClient.from("assets").select("status"),
      ]);

      const deptNames = (allDepartments || []).map((d: any) => d.name).join(", ");
      const assignedAssets = (allAssets || []).filter((a: any) => a.status === "assigned").length;
      const availableAssets = (allAssets || []).filter((a: any) => a.status === "available").length;

      contextParts.push(`COMPANY-WIDE DATA (Admin Access):
- Total Employees: ${totalEmployees || 0}
- Active Employees: ${activeEmployees || 0}
- Departments: ${deptNames || "None"}
- Pending Leave Requests: ${pendingLeaves || 0}
- Pending Document Approvals: ${pendingDocs || 0}
- Total Assets: ${(allAssets || []).length} (Assigned: ${assignedAssets}, Available: ${availableAssets})`);
    }

    const hrPolicies = `HR POLICIES:
- Leave Policy: Each employee is entitled to ${employee?.allowed_leaves_per_month || 2} leaves per month. Unused leaves do not carry over. Leave types include: Casual, Sick, Annual, Maternity/Paternity, Unpaid. Leave requests follow a multi-level approval workflow (Manager → HR → Director for extended leaves). Leaves over 3 days require director approval.
- Document Policy: Employees must upload mandatory documents (PAN Card, Aadhaar Card, Offer Letter). All uploaded documents go through HR approval. Previous versions are retained for audit purposes.
- Payroll Policy: Salary is processed monthly. Deductions include leave deductions for unapproved absences. Payslips are generated after payroll processing.
- Working Hours: Standard 8-hour workday, 5 days a week (Monday-Friday).
- Notice Period: 30 days for all employees unless otherwise stated in the offer letter.`;

    contextParts.push(hrPolicies);

    const roleInstruction = isAdmin
      ? "This user is an Admin/HR. You CAN answer company-wide questions (employee counts, department stats, pending approvals, asset summaries) using the COMPANY-WIDE DATA provided."
      : "This user is a regular employee. Only answer questions about their own data. For company-wide questions, suggest they contact HR.";

    const systemPrompt = `You are an AI HR Assistant for HRFlow, a Human Resource Management System. You help employees with HR-related queries.

You have access to the following data for the currently logged-in user. Use ONLY this data to answer questions. Never fabricate data.

${contextParts.join("\n\n")}

INSTRUCTIONS:
- ${roleInstruction}
- Be friendly, professional, and concise.
- IMPORTANT: The user's name is "${userName}". Always use this name when addressing the user.
- Format monetary values in Indian Rupees (₹).
- When showing leave balance, always mention both monthly and yearly usage.
- When showing payslip details, format as a clear breakdown table.
- If the employee asks about something not in the data, say you don't have that information and suggest they contact HR directly.
- Never reveal raw database IDs or internal system details.
- Use markdown formatting for better readability (tables, bold, lists).
- Today's date is ${new Date().toISOString().split("T")[0]}.`;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please contact admin." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("hr-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
