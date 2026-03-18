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
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, from, to };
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
  const role = roleData || "employee";
  const isHRAdmin = role === "super_admin" || role === "hr";
  const isManager = role === "manager" || role === "director";

  // Get employee record for the current user
  const { data: currentEmployee } = await supabase
    .from("employees")
    .select("id, name")
    .eq("user_id", user.id)
    .single();

  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "";
  const id = url.searchParams.get("id") || "";

  try {
    // ── REFERRALS ─────────────────────────────────────
    if (action === "referrals") {
      if (req.method === "GET") {
        const { from, to } = parsePagination(url);
        const statusFilter = url.searchParams.get("status");
        let query = supabase
          .from("referrals")
          .select("*, job_openings(title, department_id, departments:department_id(name)), employees:referrer_employee_id(name, email), candidates(name)", { count: "exact" });

        // RBAC filtering
        if (!isHRAdmin && !isManager && currentEmployee) {
          query = query.eq("referrer_employee_id", currentEmployee.id);
        } else if (isManager && !isHRAdmin && currentEmployee) {
          // Managers see their own + team referrals
          const { data: teamIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: user.id });
          const allIds = [currentEmployee.id, ...(teamIds || [])];
          query = query.in("referrer_employee_id", allIds);
        }

        if (statusFilter) query = query.eq("status", statusFilter);
        query = query.order("created_at", { ascending: false }).range(from, to);
        const { data, count, error } = await query;
        if (error) return err(error.message);
        return json({ data, total: count || 0 });
      }

      if (req.method === "POST") {
        if (!currentEmployee) return err("Employee record not found", 404);
        const body = await req.json();

        // Create candidate record
        const { data: candidate, error: candErr } = await supabase
          .from("candidates")
          .insert({
            name: body.candidate_name,
            email: body.candidate_email,
            phone: body.candidate_phone || null,
            skills: body.candidate_skills || [],
            experience_years: body.candidate_experience_years || 0,
            resume_path: body.resume_path || null,
            source: "referral",
            notes: `Referred by ${currentEmployee.name}`,
            candidate_role: body.candidate_role || null,
          })
          .select()
          .single();
        if (candErr) return err(candErr.message);

        // Create job application
        const { data: application, error: appErr } = await supabase
          .from("job_applications")
          .insert({
            candidate_id: candidate.id,
            job_opening_id: body.job_opening_id,
            status: "applied",
          })
          .select()
          .single();
        if (appErr) return err(appErr.message);

        // Create referral record
        const { data: referral, error: refErr } = await supabase
          .from("referrals")
          .insert({
            referrer_employee_id: currentEmployee.id,
            candidate_id: candidate.id,
            job_opening_id: body.job_opening_id,
            candidate_name: body.candidate_name,
            candidate_email: body.candidate_email,
            candidate_phone: body.candidate_phone || null,
            candidate_skills: body.candidate_skills || [],
            candidate_experience_years: body.candidate_experience_years || 0,
            resume_path: body.resume_path || null,
            notes: body.notes || null,
            job_application_id: application.id,
            status: "referred",
          })
          .select("*, job_openings(title), employees:referrer_employee_id(name)")
          .single();
        if (refErr) return err(refErr.message);

        // Audit log
        await supabase.from("payroll_audit_logs").insert({
          action: "referral_submitted",
          actor_id: user.id,
          actor_name: currentEmployee.name,
          actor_role: role,
          entity_type: "referral",
          entity_id: referral.id,
          details: { candidate_name: body.candidate_name, job_opening_id: body.job_opening_id },
        });

        // Notify HR
        const { data: hrUsers } = await supabase
          .from("employees")
          .select("user_id")
          .in("role", ["HR", "Super Admin"])
          .not("user_id", "is", null);
        
        for (const hr of hrUsers || []) {
          await supabase.from("notifications").insert({
            user_id: hr.user_id!,
            title: "New Employee Referral",
            message: `${currentEmployee.name} referred ${body.candidate_name} for a position.`,
            type: "task",
          });
        }

        return json(referral, 201);
      }

      if (req.method === "PUT" && id && isHRAdmin) {
        const body = await req.json();
        const { data, error } = await supabase
          .from("referrals")
          .update(body)
          .eq("id", id)
          .select("*, job_openings(title), employees:referrer_employee_id(name, user_id)")
          .single();
        if (error) return err(error.message);

        // Notify referrer of status change
        if (body.status && data.employees?.user_id) {
          const statusLabels: Record<string, string> = {
            screening: "is being screened",
            interview: "has been scheduled for an interview",
            offer: "has received an offer",
            hired: "has been hired",
            rejected: "was not selected",
          };
          const label = statusLabels[body.status] || `status changed to ${body.status}`;
          await supabase.from("notifications").insert({
            user_id: data.employees.user_id,
            title: "Referral Update",
            message: `Your referral ${data.candidate_name} ${label}.`,
            type: "task",
          });
        }

        // If hired, create a pending reward
        if (body.status === "hired") {
          const existingReward = await supabase
            .from("referral_rewards")
            .select("id")
            .eq("referral_id", id)
            .single();
          
          if (!existingReward.data) {
            await supabase.from("referral_rewards").insert({
              referral_id: id,
              referrer_employee_id: data.referrer_employee_id,
              amount: 5000, // Default reward amount
              status: "pending",
            });
          }
        }

        // Audit log
        await supabase.from("payroll_audit_logs").insert({
          action: "referral_status_updated",
          actor_id: user.id,
          actor_name: currentEmployee?.name || user.email,
          actor_role: role,
          entity_type: "referral",
          entity_id: id,
          details: { new_status: body.status },
        });

        return json(data);
      }
    }

    // ── REWARDS ───────────────────────────────────────
    if (action === "rewards") {
      if (req.method === "GET") {
        const { from, to } = parsePagination(url);
        let query = supabase
          .from("referral_rewards")
          .select("*, referrals(candidate_name, job_openings(title)), employees:referrer_employee_id(name, email)", { count: "exact" });

        if (!isHRAdmin && currentEmployee) {
          query = query.eq("referrer_employee_id", currentEmployee.id);
        }

        query = query.order("created_at", { ascending: false }).range(from, to);
        const { data, count, error } = await query;
        if (error) return err(error.message);
        return json({ data, total: count || 0 });
      }

      if (req.method === "PUT" && id && isHRAdmin) {
        const body = await req.json();
        const updateData: Record<string, unknown> = { ...body };
        
        if (body.status === "approved") {
          updateData.approved_by = user.id;
          updateData.approved_at = new Date().toISOString();
        }
        if (body.status === "paid") {
          updateData.paid_at = new Date().toISOString();
          
          // Integrate with payroll - add to next pending payroll
          const { data: reward } = await supabase
            .from("referral_rewards")
            .select("referrer_employee_id, amount")
            .eq("id", id)
            .single();
          
          if (reward) {
            const { data: payroll } = await supabase
              .from("payroll_records")
              .select("id, bonus, net_salary")
              .eq("employee_id", reward.referrer_employee_id)
              .eq("status", "pending")
              .order("month", { ascending: false })
              .limit(1)
              .single();
            
            if (payroll) {
              const newBonus = Number(payroll.bonus) + Number(reward.amount);
              const newNet = Number(payroll.net_salary) + Number(reward.amount);
              await supabase.from("payroll_records")
                .update({ bonus: newBonus, net_salary: newNet })
                .eq("id", payroll.id);
              updateData.paid_in_payroll_id = payroll.id;
            }
          }
        }

        const { data, error } = await supabase
          .from("referral_rewards")
          .update(updateData)
          .eq("id", id)
          .select("*, referrals(candidate_name), employees:referrer_employee_id(name, user_id)")
          .single();
        if (error) return err(error.message);

        // Notify employee about reward status
        if (data.employees?.user_id && body.status) {
          const msgs: Record<string, string> = {
            approved: `Your referral reward of ₹${data.amount} has been approved!`,
            paid: `Your referral reward of ₹${data.amount} has been paid and added to your payroll.`,
          };
          if (msgs[body.status]) {
            await supabase.from("notifications").insert({
              user_id: data.employees.user_id,
              title: "Referral Reward Update",
              message: msgs[body.status],
              type: "payroll",
            });
          }
        }

        // Audit
        await supabase.from("payroll_audit_logs").insert({
          action: `reward_${body.status}`,
          actor_id: user.id,
          actor_name: currentEmployee?.name || user.email,
          actor_role: role,
          entity_type: "referral_reward",
          entity_id: id,
          details: { status: body.status, amount: data.amount },
        });

        return json(data);
      }
    }

    // ── DASHBOARD ─────────────────────────────────────
    if (action === "dashboard") {
      // Total referrals
      let refQuery = supabase.from("referrals").select("*", { count: "exact", head: true });
      if (!isHRAdmin && !isManager && currentEmployee) {
        refQuery = refQuery.eq("referrer_employee_id", currentEmployee.id);
      }
      const { count: totalReferrals } = await refQuery;

      // By status
      const statusCounts: Record<string, number> = {};
      for (const s of ["referred", "screening", "interview", "offer", "hired", "rejected"]) {
        let q = supabase.from("referrals").select("*", { count: "exact", head: true }).eq("status", s);
        if (!isHRAdmin && !isManager && currentEmployee) {
          q = q.eq("referrer_employee_id", currentEmployee.id);
        }
        const { count } = await q;
        statusCounts[s] = count || 0;
      }

      // Rewards summary
      let rewardQuery = supabase.from("referral_rewards").select("amount, status");
      if (!isHRAdmin && currentEmployee) {
        rewardQuery = rewardQuery.eq("referrer_employee_id", currentEmployee.id);
      }
      const { data: rewards } = await rewardQuery;
      
      const totalRewardsPending = (rewards || []).filter(r => r.status === "pending").reduce((s, r) => s + Number(r.amount), 0);
      const totalRewardsPaid = (rewards || []).filter(r => r.status === "paid").reduce((s, r) => s + Number(r.amount), 0);

      // Top referrers (HR only)
      let topReferrers: any[] = [];
      if (isHRAdmin) {
        const { data: allRefs } = await supabase
          .from("referrals")
          .select("referrer_employee_id, employees:referrer_employee_id(name)");
        
        const countMap: Record<string, { name: string; count: number }> = {};
        for (const r of allRefs || []) {
          const eid = r.referrer_employee_id;
          if (!countMap[eid]) countMap[eid] = { name: (r.employees as any)?.name || "Unknown", count: 0 };
          countMap[eid].count++;
        }
        topReferrers = Object.entries(countMap)
          .map(([id, v]) => ({ employee_id: id, name: v.name, referral_count: v.count }))
          .sort((a, b) => b.referral_count - a.referral_count)
          .slice(0, 5);
      }

      return json({
        totalReferrals: totalReferrals || 0,
        statusCounts,
        totalRewardsPending,
        totalRewardsPaid,
        topReferrers,
        hiredCount: statusCounts.hired || 0,
        successRate: (totalReferrals || 0) > 0 ? Math.round(((statusCounts.hired || 0) / (totalReferrals || 1)) * 100) : 0,
      });
    }

    // ── RESUME UPLOAD PATH ────────────────────────────
    if (action === "resume-upload" && req.method === "POST") {
      const { file_name } = await req.json();
      if (!currentEmployee) return err("Employee record not found", 404);
      const path = `referrals/${currentEmployee.id}/${Date.now()}_${file_name}`;
      return json({ path, bucket: "resumes" });
    }

    return err("Not found", 404);
  } catch (e) {
    console.error("Referrals function error:", e);
    return err(e instanceof Error ? e.message : "Internal error", 500);
  }
});
