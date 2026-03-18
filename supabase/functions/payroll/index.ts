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

function generateOTP(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function generateTxnRef(): string {
  return `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
}

function maskAccountNumber(acc: string): string {
  if (acc.length <= 4) return "****";
  return "****" + acc.slice(-4);
}

async function logAudit(
  supabase: any,
  action: string,
  entityType: string,
  entityId: string | null,
  userId: string,
  userName: string | null,
  userRole: string | null,
  details: Record<string, unknown> = {}
) {
  await supabase.from("payroll_audit_logs").insert({
    action,
    entity_type: entityType,
    entity_id: entityId,
    actor_id: userId,
    actor_name: userName,
    actor_role: userRole,
    details,
  });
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

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: roleData } = await supabase.rpc("get_user_role", { _user_id: user.id });
  const role = roleData as string | null;

  // Get user's profile name for audit logs
  const { data: profileData } = await supabase
    .from("profiles")
    .select("name")
    .eq("user_id", user.id)
    .single();
  const userName = profileData?.name || user.email || "Unknown";

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const action = url.searchParams.get("action");

  try {
    switch (req.method) {
      case "GET": {
        // ── Salary Revisions ───────────────────────────────
        if (action === "salary-revisions") {
          const empId = url.searchParams.get("employee_id");
          let query = supabase
            .from("salary_revisions")
            .select("*, employees(name)")
            .order("effective_date", { ascending: false });

          if (role === "employee") {
            const { data: myEmpId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
            if (!myEmpId) return json({ data: [], total: 0 });
            query = query.eq("employee_id", myEmpId);
          } else if (empId) {
            query = query.eq("employee_id", empId);
          }

          const { data, error } = await query.limit(50);
          if (error) return err(error.message);
          return json({ data: data || [], total: data?.length || 0 });
        }

        // ── Bank Details ───────────────────────────────────
        if (action === "bank-details") {
          const empId = url.searchParams.get("employee_id");
          if (role === "employee") {
            const { data: myEmpId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
            if (!myEmpId) return json({ data: null });
            const { data, error } = await supabase
              .from("employee_bank_details")
              .select("*, employees(name)")
              .eq("employee_id", myEmpId)
              .maybeSingle();
            if (error) return err(error.message);
            return json({ data });
          }
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          if (empId) {
            const { data, error } = await supabase
              .from("employee_bank_details")
              .select("*, employees(name)")
              .eq("employee_id", empId)
              .maybeSingle();
            if (error) return err(error.message);
            return json({ data });
          }
          const { data, error } = await supabase
            .from("employee_bank_details")
            .select("*, employees(name)")
            .order("created_at", { ascending: false });
          if (error) return err(error.message);
          return json({ data: data || [] });
        }

        // ── Transactions ───────────────────────────────────
        if (action === "transactions") {
          const { from, to } = parsePagination(url);
          const statusFilter = url.searchParams.get("status");
          const monthFilter = url.searchParams.get("month");

          let query = supabase
            .from("payroll_transactions")
            .select("*, employees(name), payroll_records(month)", { count: "exact" })
            .order("created_at", { ascending: false });

          if (role === "employee") {
            const { data: myEmpId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
            if (!myEmpId) return json({ data: [], total: 0 });
            query = query.eq("employee_id", myEmpId);
          } else if (!["super_admin", "hr"].includes(role || "")) {
            return json({ data: [], total: 0 });
          }

          if (statusFilter) query = query.eq("status", statusFilter);

          const { data, error, count } = await query.range(from, to);
          if (error) return err(error.message);
          return json({ data: data || [], total: count || 0 });
        }

        // ── Audit Logs ─────────────────────────────────────
        if (action === "audit-logs") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const { from, to } = parsePagination(url);
          const entityType = url.searchParams.get("entity_type");

          let query = supabase
            .from("payroll_audit_logs")
            .select("*", { count: "exact" })
            .order("created_at", { ascending: false });

          if (entityType) query = query.eq("entity_type", entityType);

          const { data, error, count } = await query.range(from, to);
          if (error) return err(error.message);
          return json({ data: data || [], total: count || 0 });
        }

        // ── Payroll Summary (dashboard stats) ──────────────
        if (action === "summary") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const monthFilter = url.searchParams.get("month");

          let recordsQuery = supabase.from("payroll_records").select("net_salary, status, month");
          if (monthFilter) recordsQuery = recordsQuery.eq("month", monthFilter);
          const { data: records } = await recordsQuery;

          let txnQuery = supabase.from("payroll_transactions").select("amount, status");
          const { data: txns } = await txnQuery;

          const totalSalary = (records || []).reduce((s, r) => s + Number(r.net_salary), 0);
          const totalPaid = (records || []).filter(r => r.status === "paid").reduce((s, r) => s + Number(r.net_salary), 0);
          const totalPending = (records || []).filter(r => r.status === "pending").reduce((s, r) => s + Number(r.net_salary), 0);

          const txnSuccess = (txns || []).filter(t => t.status === "success").reduce((s, t) => s + Number(t.amount), 0);
          const txnFailed = (txns || []).filter(t => t.status === "failed").length;
          const txnPending = (txns || []).filter(t => t.status === "pending" || t.status === "processing").length;

          return json({
            total_salary: totalSalary,
            total_paid: totalPaid,
            total_pending: totalPending,
            total_records: records?.length || 0,
            paid_records: (records || []).filter(r => r.status === "paid").length,
            pending_records: (records || []).filter(r => r.status === "pending").length,
            txn_success_amount: txnSuccess,
            txn_failed_count: txnFailed,
            txn_pending_count: txnPending,
          });
        }

        // ── Single record ──────────────────────────────────
        if (id) {
          const { data, error } = await supabase
            .from("payroll_records")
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

        // ── List records ───────────────────────────────────
        const { search, from, to } = parsePagination(url);
        const monthFilter = url.searchParams.get("month");
        const statusFilter = url.searchParams.get("status");

        let query = supabase.from("payroll_records").select("*, employees(name)", { count: "exact" }).order("created_at", { ascending: false });

        if (role === "employee") {
          const { data: empId } = await supabase.rpc("get_employee_id_for_user", { _user_id: user.id });
          if (empId) query = query.eq("employee_id", empId);
          else return json({ data: [], total: 0 });
        } else if (role === "manager") {
          return json({ data: [], total: 0 });
        }

        if (search) query = query.ilike("month", `%${search}%`);
        if (monthFilter) query = query.eq("month", monthFilter);
        if (statusFilter) query = query.eq("status", statusFilter);

        query = query.range(from, to);

        const { data, error, count } = await query;
        if (error) return err(error.message);
        return json({ data: data || [], total: count || 0 });
      }

      case "POST": {
        // ── Generate OTP ─────────────────────────────────
        if (action === "generate-otp") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const body = await req.json();
          const purpose = body.purpose || "payment";

          const otp = generateOTP();
          const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

          // Invalidate previous unused OTPs
          await supabase
            .from("payroll_otp")
            .update({ used: true })
            .eq("user_id", user.id)
            .eq("used", false);

          const { error: otpErr } = await supabase.from("payroll_otp").insert({
            user_id: user.id,
            otp_code: otp,
            purpose,
            expires_at: expiresAt.toISOString(),
          });
          if (otpErr) return err(otpErr.message);

          // Send OTP via email using Supabase auth (simulated — in production use email service)
          // For now, we'll return it in a way the frontend can use
          // In a real app, this would be sent via email
          console.log(`OTP for user ${user.email}: ${otp}`);

          await logAudit(supabase, "OTP_GENERATED", "otp", null, user.id, userName, role, { purpose });

          return json({ message: `OTP sent to ${user.email}`, expires_in: 600 });
        }

        // ── Verify OTP ───────────────────────────────────
        if (action === "verify-otp") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const body = await req.json();
          const { otp_code } = body;
          if (!otp_code) return err("OTP code is required");

          const { data: otpRecord, error: otpErr } = await supabase
            .from("payroll_otp")
            .select("*")
            .eq("user_id", user.id)
            .eq("otp_code", otp_code)
            .eq("used", false)
            .gte("expires_at", new Date().toISOString())
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (otpErr || !otpRecord) return err("Invalid or expired OTP", 401);

          await supabase
            .from("payroll_otp")
            .update({ used: true })
            .eq("id", otpRecord.id);

          await logAudit(supabase, "OTP_VERIFIED", "otp", otpRecord.id, user.id, userName, role);

          return json({ verified: true, purpose: otpRecord.purpose });
        }

        // ── Pay Now (single transfer) ────────────────────
        if (action === "pay-now") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const body = await req.json();
          const { payroll_record_id, otp_verified } = body;
          if (!payroll_record_id) return err("payroll_record_id is required");
          if (!otp_verified) return err("OTP verification required before payment");

          // Get payroll record
          const { data: pr, error: prErr } = await supabase
            .from("payroll_records")
            .select("*, employees(name, id)")
            .eq("id", payroll_record_id)
            .single();
          if (prErr) return err(prErr.message);
          if (pr.status === "paid") return err("Already paid");

          // Get bank details
          const { data: bankDetails } = await supabase
            .from("employee_bank_details")
            .select("*")
            .eq("employee_id", pr.employee_id)
            .maybeSingle();
          if (!bankDetails) return err("No bank details found for this employee. Please add bank details first.");

          const txnRef = generateTxnRef();

          // Create transaction record
          const { data: txn, error: txnErr } = await supabase
            .from("payroll_transactions")
            .insert({
              payroll_record_id,
              employee_id: pr.employee_id,
              amount: pr.net_salary,
              status: "processing",
              transaction_ref: txnRef,
              initiated_by: user.id,
              otp_verified: true,
              bank_name: bankDetails.bank_name,
              account_number_masked: maskAccountNumber(bankDetails.account_number),
            })
            .select("*")
            .single();
          if (txnErr) return err(txnErr.message);

          // Simulate processing (in production, call payment gateway)
          // Simulate a slight delay then success
          const success = Math.random() > 0.05; // 95% success rate simulation

          const finalStatus = success ? "success" : "failed";
          await supabase
            .from("payroll_transactions")
            .update({
              status: finalStatus,
              failure_reason: success ? null : "Simulated payment failure",
            })
            .eq("id", txn.id);

          if (success) {
            // Mark payroll record as paid
            await supabase
              .from("payroll_records")
              .update({ status: "paid", payment_date: new Date().toISOString().split("T")[0] })
              .eq("id", payroll_record_id);

            // Notify employee
            const { data: emp } = await supabase
              .from("employees")
              .select("user_id")
              .eq("id", pr.employee_id)
              .single();
            if (emp?.user_id) {
              await supabase.from("notifications").insert({
                user_id: emp.user_id,
                title: "Salary Credited",
                message: `Your salary of $${Number(pr.net_salary).toLocaleString()} for ${pr.month} has been transferred to your bank account (${bankDetails.bank_name} ****${bankDetails.account_number.slice(-4)}).`,
                type: "payroll",
              });
            }
          }

          await logAudit(supabase, "PAYMENT_PROCESSED", "transaction", txn.id, user.id, userName, role, {
            payroll_record_id,
            employee_name: pr.employees?.name,
            amount: pr.net_salary,
            status: finalStatus,
            txn_ref: txnRef,
          });

          return json({
            success,
            transaction_ref: txnRef,
            status: finalStatus,
            message: success ? "Payment transferred successfully" : "Payment failed. Please retry.",
          });
        }

        // ── Bulk Transfer ────────────────────────────────
        if (action === "bulk-transfer") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const body = await req.json();
          const { otp_verified, month: filterMonth } = body;
          if (!otp_verified) return err("OTP verification required");

          let query = supabase
            .from("payroll_records")
            .select("*, employees(name, id)")
            .eq("status", "pending");
          if (filterMonth) query = query.eq("month", filterMonth);

          const { data: pendingRecords, error: prErr } = await query;
          if (prErr) return err(prErr.message);
          if (!pendingRecords || pendingRecords.length === 0) return err("No pending records to transfer");

          // Get all bank details
          const empIds = pendingRecords.map(r => r.employee_id);
          const { data: allBankDetails } = await supabase
            .from("employee_bank_details")
            .select("*")
            .in("employee_id", empIds);

          const bankMap: Record<string, any> = {};
          for (const bd of (allBankDetails || [])) {
            bankMap[bd.employee_id] = bd;
          }

          let successCount = 0;
          let failedCount = 0;
          let skippedCount = 0;

          for (const pr of pendingRecords) {
            const bank = bankMap[pr.employee_id];
            if (!bank) {
              skippedCount++;
              continue;
            }

            const txnRef = generateTxnRef();
            const success = Math.random() > 0.05;
            const finalStatus = success ? "success" : "failed";

            await supabase.from("payroll_transactions").insert({
              payroll_record_id: pr.id,
              employee_id: pr.employee_id,
              amount: pr.net_salary,
              status: finalStatus,
              transaction_ref: txnRef,
              initiated_by: user.id,
              otp_verified: true,
              bank_name: bank.bank_name,
              account_number_masked: maskAccountNumber(bank.account_number),
              failure_reason: success ? null : "Simulated payment failure",
            });

            if (success) {
              successCount++;
              await supabase
                .from("payroll_records")
                .update({ status: "paid", payment_date: new Date().toISOString().split("T")[0] })
                .eq("id", pr.id);

              const { data: emp } = await supabase
                .from("employees")
                .select("user_id")
                .eq("id", pr.employee_id)
                .single();
              if (emp?.user_id) {
                await supabase.from("notifications").insert({
                  user_id: emp.user_id,
                  title: "Salary Credited",
                  message: `Your salary of $${Number(pr.net_salary).toLocaleString()} for ${pr.month} has been transferred.`,
                  type: "payroll",
                });
              }
            } else {
              failedCount++;
            }
          }

          await logAudit(supabase, "BULK_TRANSFER", "payroll", null, user.id, userName, role, {
            total: pendingRecords.length,
            success: successCount,
            failed: failedCount,
            skipped: skippedCount,
          });

          return json({
            message: `Bulk transfer completed: ${successCount} success, ${failedCount} failed, ${skippedCount} skipped (no bank details)`,
            success: successCount,
            failed: failedCount,
            skipped: skippedCount,
          });
        }

        // ── Save Bank Details ────────────────────────────
        if (action === "save-bank-details") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const body = await req.json();
          const { employee_id, bank_name, account_number, ifsc_code, account_holder_name } = body;
          if (!employee_id || !bank_name || !account_number || !ifsc_code || !account_holder_name) {
            return err("All bank detail fields are required");
          }

          // Upsert bank details
          const { data: existing } = await supabase
            .from("employee_bank_details")
            .select("id")
            .eq("employee_id", employee_id)
            .maybeSingle();

          let result;
          if (existing) {
            const { data, error } = await supabase
              .from("employee_bank_details")
              .update({ bank_name, account_number, ifsc_code, account_holder_name, updated_at: new Date().toISOString() })
              .eq("employee_id", employee_id)
              .select("*")
              .single();
            if (error) return err(error.message);
            result = data;
          } else {
            const { data, error } = await supabase
              .from("employee_bank_details")
              .insert({ employee_id, bank_name, account_number, ifsc_code, account_holder_name })
              .select("*")
              .single();
            if (error) return err(error.message);
            result = data;
          }

          await logAudit(supabase, existing ? "BANK_DETAILS_UPDATED" : "BANK_DETAILS_ADDED", "bank_details", result.id, user.id, userName, role, {
            employee_id,
            bank_name,
            account_masked: maskAccountNumber(account_number),
          });

          return json({ success: true, data: result });
        }

        // ── Payroll Run ──────────────────────────────────
        if (action === "run") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);

          const body = await req.json();
          const month = body.month;
          if (!month) return err("month is required (YYYY-MM)");

          const { data: existing } = await supabase
            .from("payroll_records")
            .select("id")
            .eq("month", month)
            .limit(1);
          if (existing && existing.length > 0) return err(`Payroll already run for ${month}`);

          const { data: employees, error: empErr } = await supabase
            .from("employees")
            .select("id, name, salary, allowed_leaves_per_month, user_id, allowance_pct")
            .eq("status", "active");
          if (empErr) return err(empErr.message);
          if (!employees || employees.length === 0) return err("No active employees found");

          const [year, mon] = month.split("-").map(Number);
          const monthStart = `${month}-01`;
          const monthEnd = new Date(year, mon, 0).toISOString().split("T")[0];

          const { data: leaves } = await supabase
            .from("leave_requests")
            .select("employee_id, total_days, start_date, end_date")
            .eq("status", "approved")
            .lte("start_date", monthEnd)
            .gte("end_date", monthStart);

          const leaveDaysMap: Record<string, number> = {};
          for (const l of (leaves || [])) {
            const leaveStart = new Date(l.start_date);
            const leaveEnd = new Date(l.end_date);
            const mStart = new Date(monthStart);
            const mEnd = new Date(monthEnd);
            const overlapStart = leaveStart > mStart ? leaveStart : mStart;
            const overlapEnd = leaveEnd < mEnd ? leaveEnd : mEnd;
            const days = Math.max(0, Math.ceil((overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24)) + 1);
            leaveDaysMap[l.employee_id] = (leaveDaysMap[l.employee_id] || 0) + days;
          }

          const workingDaysInMonth = 22;
          const records = [];

          for (const emp of employees) {
            const basicSalary = Number(emp.salary);
            const perDaySalary = basicSalary / workingDaysInMonth;
            const totalLeaveDays = leaveDaysMap[emp.id] || 0;
            const allowedLeaves = emp.allowed_leaves_per_month || 2;
            const excessLeaves = Math.max(0, totalLeaveDays - allowedLeaves);
            const leaveDeduction = Math.round(excessLeaves * perDaySalary * 100) / 100;

            const allowancePct = Number(emp.allowance_pct ?? 10);
            const allowances = Math.round(basicSalary * (allowancePct / 100) * 100) / 100;
            const bonus = 0;
            const deductions = leaveDeduction;
            const netSalary = Math.round((basicSalary + allowances + bonus - deductions) * 100) / 100;

            records.push({
              employee_id: emp.id,
              month,
              basic_salary: basicSalary,
              allowances,
              bonus,
              deductions,
              leave_deductions: leaveDeduction,
              net_salary: netSalary,
              status: "pending",
              payment_date: null,
            });
          }

          const { data: inserted, error: insertErr } = await supabase
            .from("payroll_records")
            .insert(records)
            .select("*, employees(name)");
          if (insertErr) return err(insertErr.message);

          for (const emp of employees) {
            if (emp.user_id) {
              await supabase.from("notifications").insert({
                user_id: emp.user_id,
                title: "Payroll Processed",
                message: `Your salary for ${month} has been calculated. Check your payslip for details.`,
                type: "payroll",
              });
            }
          }

          await logAudit(supabase, "PAYROLL_RUN", "payroll", null, user.id, userName, role, {
            month,
            employee_count: employees.length,
          });

          return json({ message: `Payroll run for ${month} completed`, records: inserted }, 201);
        }

        // ── Mark as Paid ─────────────────────────────────
        if (action === "pay" && id) {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const { data, error } = await supabase
            .from("payroll_records")
            .update({ status: "paid", payment_date: new Date().toISOString().split("T")[0] })
            .eq("id", id)
            .select("*, employees(name)")
            .single();
          if (error) return err(error.message);

          if (data.employees?.name) {
            const { data: emp } = await supabase
              .from("employees")
              .select("user_id")
              .eq("id", data.employee_id)
              .single();
            if (emp?.user_id) {
              await supabase.from("notifications").insert({
                user_id: emp.user_id,
                title: "Salary Paid",
                message: `Your salary of $${Number(data.net_salary).toLocaleString()} for ${data.month} has been processed.`,
                type: "payroll",
              });
            }
          }

          await logAudit(supabase, "PAYMENT_MARKED_PAID", "payroll_record", id, user.id, userName, role, {
            employee_name: data.employees?.name,
            amount: data.net_salary,
            month: data.month,
          });

          return json(data);
        }

        // ── Bulk Pay All Pending ─────────────────────────
        if (action === "bulk-pay") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const body = await req.json();
          const month = body.month;

          let query = supabase
            .from("payroll_records")
            .update({ status: "paid", payment_date: new Date().toISOString().split("T")[0] })
            .eq("status", "pending");

          if (month) query = query.eq("month", month);

          const { data, error } = await query.select("*, employees(name)");
          if (error) return err(error.message);

          for (const rec of (data || [])) {
            const { data: emp } = await supabase
              .from("employees")
              .select("user_id")
              .eq("id", rec.employee_id)
              .single();
            if (emp?.user_id) {
              await supabase.from("notifications").insert({
                user_id: emp.user_id,
                title: "Salary Paid",
                message: `Your salary of $${Number(rec.net_salary).toLocaleString()} for ${rec.month} has been processed.`,
                type: "payroll",
              });
            }
          }

          await logAudit(supabase, "BULK_PAY", "payroll", null, user.id, userName, role, {
            count: data?.length || 0,
            month,
          });

          return json({ message: `${data?.length || 0} records marked as paid`, count: data?.length || 0 });
        }

        // ── Update Salary Structure ──────────────────────
        if (action === "update-salary") {
          if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
          const body = await req.json();
          const { employee_id, salary, allowance_pct, reason } = body;
          if (!employee_id) return err("employee_id is required");

          const { data: emp, error: empErr } = await supabase
            .from("employees")
            .select("salary, allowance_pct, name")
            .eq("id", employee_id)
            .single();
          if (empErr) return err(empErr.message);

          const updates: Record<string, unknown> = {};
          if (salary !== undefined) updates.salary = salary;
          if (allowance_pct !== undefined) updates.allowance_pct = allowance_pct;

          if (Object.keys(updates).length === 0) return err("Nothing to update");

          const { error: updateErr } = await supabase
            .from("employees")
            .update(updates)
            .eq("id", employee_id);
          if (updateErr) return err(updateErr.message);

          await supabase.from("salary_revisions").insert({
            employee_id,
            previous_salary: Number(emp.salary),
            new_salary: salary !== undefined ? Number(salary) : Number(emp.salary),
            previous_allowance_pct: Number(emp.allowance_pct ?? 10),
            new_allowance_pct: allowance_pct !== undefined ? Number(allowance_pct) : Number(emp.allowance_pct ?? 10),
            reason: reason || null,
            revised_by: user.id,
            effective_date: new Date().toISOString().split("T")[0],
          });

          await logAudit(supabase, "SALARY_UPDATED", "employee", employee_id, user.id, userName, role, {
            employee_name: emp.name,
            previous_salary: emp.salary,
            new_salary: salary,
            previous_allowance_pct: emp.allowance_pct,
            new_allowance_pct: allowance_pct,
            reason,
          });

          return json({ success: true, message: "Salary structure updated" });
        }

        // ── Standard create ──────────────────────────────
        if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
        const body = await req.json();
        const { data, error } = await supabase
          .from("payroll_records")
          .insert(body)
          .select("*, employees(name)")
          .single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      case "PUT": {
        if (!id) return err("ID required");
        if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
        const body = await req.json();

        if (body.basic_salary !== undefined || body.allowances !== undefined || body.bonus !== undefined || body.deductions !== undefined) {
          const { data: current } = await supabase.from("payroll_records").select("*").eq("id", id).single();
          if (current) {
            const basic = body.basic_salary ?? current.basic_salary;
            const allowances = body.allowances ?? current.allowances;
            const bonus = body.bonus ?? current.bonus;
            const deductions = body.deductions ?? current.deductions;
            body.net_salary = Math.round((Number(basic) + Number(allowances) + Number(bonus) - Number(deductions)) * 100) / 100;
          }
        }

        const { data, error } = await supabase
          .from("payroll_records")
          .update(body)
          .eq("id", id)
          .select("*, employees(name)")
          .single();
        if (error) return err(error.message);

        await logAudit(supabase, "PAYSLIP_UPDATED", "payroll_record", id, user.id, userName, role, {
          changes: body,
        });

        return json(data);
      }

      case "DELETE": {
        if (!id) return err("ID required");
        if (!["super_admin", "hr"].includes(role || "")) return err("Forbidden", 403);
        const { error } = await supabase.from("payroll_records").delete().eq("id", id);
        if (error) return err(error.message);

        await logAudit(supabase, "PAYROLL_RECORD_DELETED", "payroll_record", id, user.id, userName, role);

        return json({ success: true });
      }

      default:
        return err("Method not allowed", 405);
    }
  } catch (e) {
    return err(e.message, 500);
  }
});
