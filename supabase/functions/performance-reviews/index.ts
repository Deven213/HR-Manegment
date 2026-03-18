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

  const { data: { user: authUser }, error: userError } = await authClient.auth.getUser();
  if (userError || !authUser) return err("Unauthorized", 401);

  const userId = authUser.id;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: roleData } = await supabase.rpc("get_user_role", { _user_id: userId });
  const role = roleData as string | null;
  const isAdmin = ["super_admin", "hr"].includes(role || "");

  const { data: empIdData } = await supabase.rpc("get_employee_id_for_user", { _user_id: userId });
  const myEmployeeId = empIdData as string | null;

  const url = new URL(req.url);
  const action = url.searchParams.get("action");
  const id = url.searchParams.get("id");

  try {
    switch (req.method) {
      case "GET": {
        // ── Review Templates ──
        if (action === "templates") {
          const { data, error } = await supabase
            .from("review_templates")
            .select("*, review_template_criteria(*)")
            .order("created_at", { ascending: false });
          if (error) return err(error.message);
          return json(data || []);
        }

        if (action === "template" && id) {
          const { data, error } = await supabase
            .from("review_templates")
            .select("*, review_template_criteria(*)")
            .eq("id", id)
            .single();
          if (error) return err(error.message, 404);
          return json(data);
        }

        // ── Review Cycles ──
        if (action === "cycles") {
          let query = supabase.from("review_cycles").select("*, review_templates(id, name)").order("created_at", { ascending: false });
          if (!isAdmin) query = query.eq("status", "active");
          const { data, error } = await query;
          if (error) return err(error.message);
          return json(data || []);
        }

        // ── My Reviews (employee view) ──
        if (action === "my-reviews") {
          if (!myEmployeeId) return json([]);
          const { data, error } = await supabase
            .from("performance_reviews")
            .select("*, review_cycles(*), review_criteria_ratings(*), self_assessments(*)")
            .eq("employee_id", myEmployeeId)
            .order("created_at", { ascending: false });
          if (error) return err(error.message);
          return json(data || []);
        }

        // ── Team Reviews (manager view) ──
        if (action === "team-reviews") {
          if (role !== "manager" && !isAdmin) return err("Forbidden", 403);
          const cycleId = url.searchParams.get("cycle_id");
          let query = supabase
            .from("performance_reviews")
            .select("*, employees!performance_reviews_employee_id_fkey(id, name, employee_id, departments(name), avatar_url), review_cycles(*), review_criteria_ratings(*), self_assessments(*), peer_feedback(*)")
            .order("created_at", { ascending: false });

          if (cycleId) query = query.eq("cycle_id", cycleId);

          if (role === "manager" && !isAdmin) {
            const { data: managedIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: userId });
            const allIds = [...(managedIds || [])];
            if (myEmployeeId) allIds.push(myEmployeeId);
            if (allIds.length === 0) return json([]);
            query = query.in("employee_id", allIds);
          }

          const { data, error } = await query;
          if (error) return err(error.message);
          return json(data || []);
        }

        // ── All Reviews (HR/admin view) ──
        if (action === "all-reviews") {
          if (!isAdmin) return err("Forbidden", 403);
          const cycleId = url.searchParams.get("cycle_id");
          let query = supabase
            .from("performance_reviews")
            .select("*, employees!performance_reviews_employee_id_fkey(id, name, employee_id, departments(name), avatar_url), review_cycles(*), review_criteria_ratings(*), self_assessments(*), peer_feedback(*)")
            .order("created_at", { ascending: false });
          if (cycleId) query = query.eq("cycle_id", cycleId);
          const { data, error } = await query;
          if (error) return err(error.message);
          return json(data || []);
        }

        // ── Single Review Detail ──
        if (action === "review" && id) {
          const { data, error } = await supabase
            .from("performance_reviews")
            .select("*, employees!performance_reviews_employee_id_fkey(id, name, employee_id, departments(name), avatar_url), review_cycles(*, review_templates(id, name, review_template_criteria(*))), review_criteria_ratings(*), self_assessments(*), peer_feedback(*, reviewer_emp:reviewer_employee_id(name))")
            .eq("id", id)
            .single();
          if (error) return err(error.message, 404);

          if (!isAdmin && role !== "manager") {
            if (data.employee_id !== myEmployeeId) return err("Forbidden", 403);
          }
          if (role === "manager" && !isAdmin) {
            const { data: managedIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: userId });
            const allIds = [...(managedIds || [])];
            if (myEmployeeId) allIds.push(myEmployeeId);
            if (!allIds.includes(data.employee_id)) return err("Forbidden", 403);
          }
          return json(data);
        }

        // ── Dashboard Stats ──
        if (action === "dashboard-stats") {
          const cycleId = url.searchParams.get("cycle_id");
          let query = supabase.from("performance_reviews").select("status, overall_score, employee_id, employees!performance_reviews_employee_id_fkey(departments(name))");
          if (cycleId) query = query.eq("cycle_id", cycleId);

          if (role === "manager" && !isAdmin) {
            const { data: managedIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: userId });
            const allIds = [...(managedIds || [])];
            if (myEmployeeId) allIds.push(myEmployeeId);
            if (allIds.length === 0) return json({ total: 0, pending_self: 0, pending_manager: 0, pending_hr: 0, finalized: 0, avg_score: 0, dept_stats: [], score_distribution: [] });
            query = query.in("employee_id", allIds);
          } else if (!isAdmin) {
            if (!myEmployeeId) return json({ total: 0, pending_self: 0, pending_manager: 0, pending_hr: 0, finalized: 0, avg_score: 0, dept_stats: [], score_distribution: [] });
            query = query.eq("employee_id", myEmployeeId);
          }

          const { data: reviews } = await query;
          const all = reviews || [];
          const scored = all.filter((r: any) => r.overall_score > 0);
          const avgScore = scored.length > 0 ? Math.round(scored.reduce((s: number, r: any) => s + Number(r.overall_score), 0) / scored.length) : 0;

          // Department stats
          const deptMap: Record<string, { scores: number[]; count: number }> = {};
          all.forEach((r: any) => {
            const dept = r.employees?.departments?.name || "Unassigned";
            if (!deptMap[dept]) deptMap[dept] = { scores: [], count: 0 };
            deptMap[dept].count++;
            if (Number(r.overall_score) > 0) deptMap[dept].scores.push(Number(r.overall_score));
          });
          const deptStats = Object.entries(deptMap).map(([name, d]) => ({
            name,
            count: d.count,
            avg_score: d.scores.length > 0 ? Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length) : 0,
          }));

          // Score distribution for charts
          const buckets = [
            { label: "0-20", min: 0, max: 20 },
            { label: "21-40", min: 21, max: 40 },
            { label: "41-60", min: 41, max: 60 },
            { label: "61-80", min: 61, max: 80 },
            { label: "81-100", min: 81, max: 100 },
          ];
          const scoreDistribution = buckets.map(b => ({
            range: b.label,
            count: scored.filter((r: any) => Number(r.overall_score) >= b.min && Number(r.overall_score) <= b.max).length,
          }));

          return json({
            total: all.length,
            pending_self: all.filter((r: any) => r.status === "pending_self_review").length,
            pending_manager: all.filter((r: any) => r.status === "pending_manager_review").length,
            pending_hr: all.filter((r: any) => r.status === "pending_hr_review").length,
            finalized: all.filter((r: any) => r.status === "finalized").length,
            avg_score: avgScore,
            dept_stats: deptStats,
            score_distribution: scoreDistribution,
          });
        }

        // ── Peer feedback for a review ──
        if (action === "peer-feedback" && id) {
          const { data, error } = await supabase
            .from("peer_feedback")
            .select("*, reviewer_emp:reviewer_employee_id(name)")
            .eq("review_id", id);
          if (error) return err(error.message);
          return json(data || []);
        }

        // ── AI Summary ──
        if (action === "ai-summary" && id) {
          const { data: review } = await supabase
            .from("performance_reviews")
            .select("*, employees!performance_reviews_employee_id_fkey(name, employee_id), review_criteria_ratings(*), self_assessments(*), peer_feedback(*)")
            .eq("id", id)
            .single();
          if (!review) return err("Review not found", 404);

          const ratings = review.review_criteria_ratings || [];
          const selfAssessment = review.self_assessments;
          const peerFeedback = review.peer_feedback || [];

          const criteriaNames: Record<string, string> = {
            work_quality: "Work Quality", productivity: "Productivity", communication: "Communication",
            team_collaboration: "Team Collaboration", problem_solving: "Problem Solving", attendance: "Attendance"
          };

          const strengths: string[] = [];
          const improvements: string[] = [];
          ratings.forEach((r: any) => {
            const name = criteriaNames[r.criteria] || r.criteria;
            const avgRating = ((r.self_rating || 0) + (r.manager_rating || 0)) / 2;
            if (avgRating >= 4) strengths.push(name);
            else if (avgRating <= 2.5) improvements.push(name);
          });

          const peerStrengths = peerFeedback.map((p: any) => p.strengths).filter(Boolean);
          const peerImprovements = peerFeedback.map((p: any) => p.areas_for_improvement).filter(Boolean);

          const trainingRecs: string[] = [];
          improvements.forEach(area => {
            const trainings: Record<string, string> = {
              "Communication": "Communication Skills Workshop",
              "Team Collaboration": "Team Building & Collaboration Training",
              "Problem Solving": "Critical Thinking & Problem Solving Course",
              "Productivity": "Time Management & Productivity Bootcamp",
              "Work Quality": "Quality Assurance Best Practices",
              "Attendance": "Time Management & Work-Life Balance",
            };
            if (trainings[area]) trainingRecs.push(trainings[area]);
          });

          return json({
            employee_name: review.employees?.name,
            overall_score: review.overall_score,
            strengths,
            areas_for_improvement: improvements,
            peer_strengths: peerStrengths,
            peer_improvements: peerImprovements,
            training_recommendations: trainingRecs,
            achievements: selfAssessment?.achievements || "",
            skill_gaps: improvements.length > 0 ? improvements : ["None identified"],
          });
        }

        return err("Invalid action");
      }

      case "POST": {
        // ── Create Review Template ──
        if (action === "create-template") {
          if (!isAdmin) return err("Forbidden", 403);
          const body = await req.json();
          const { name, description, criteria, self_weight, manager_weight, peer_weight } = body;
          if (!name || !criteria?.length) return err("Name and criteria required");

          const { data: template, error: tErr } = await supabase
            .from("review_templates")
            .insert({
              name,
              description: description || null,
              self_weight: self_weight ?? 30,
              manager_weight: manager_weight ?? 50,
              peer_weight: peer_weight ?? 20,
              created_by: userId,
            })
            .select()
            .single();
          if (tErr) return err(tErr.message);

          const criteriaRows = criteria.map((c: any, i: number) => ({
            template_id: template.id,
            key: c.key,
            label: c.label,
            description: c.description || null,
            weight: c.weight || 1,
            sort_order: i + 1,
          }));
          const { error: cErr } = await supabase.from("review_template_criteria").insert(criteriaRows);
          if (cErr) return err(cErr.message);

          return json(template, 201);
        }

        // ── Update Review Template ──
        if (action === "update-template" && id) {
          if (!isAdmin) return err("Forbidden", 403);
          const body = await req.json();
          const { name, description, criteria, self_weight, manager_weight, peer_weight } = body;

          await supabase.from("review_templates").update({
            name, description, self_weight, manager_weight, peer_weight,
          }).eq("id", id);

          if (criteria?.length) {
            await supabase.from("review_template_criteria").delete().eq("template_id", id);
            const criteriaRows = criteria.map((c: any, i: number) => ({
              template_id: id,
              key: c.key,
              label: c.label,
              description: c.description || null,
              weight: c.weight || 1,
              sort_order: i + 1,
            }));
            await supabase.from("review_template_criteria").insert(criteriaRows);
          }

          return json({ success: true });
        }

        // ── Create Review Cycle ──
        if (action === "create-cycle") {
          if (!isAdmin) return err("Forbidden", 403);
          const body = await req.json();
          const { title, period_type, year, start_date, end_date, status, template_id, self_weight, manager_weight, peer_weight } = body;
          if (!title || !start_date || !end_date) return err("Title, start_date, end_date required");

          const { data: cycle, error } = await supabase
            .from("review_cycles")
            .insert({
              title,
              period_type: period_type || "quarterly",
              year: year || new Date().getFullYear(),
              start_date,
              end_date,
              status: status || "draft",
              created_by: userId,
              template_id: template_id || null,
              self_weight: self_weight ?? 30,
              manager_weight: manager_weight ?? 50,
              peer_weight: peer_weight ?? 20,
            })
            .select()
            .single();
          if (error) return err(error.message);

          if ((status || "draft") === "active") {
            await createReviewsForCycle(supabase, cycle.id, template_id);
          }

          return json(cycle, 201);
        }

        // ── Activate Cycle ──
        if (action === "activate-cycle" && id) {
          if (!isAdmin) return err("Forbidden", 403);
          const { data: cycle } = await supabase.from("review_cycles").select("template_id").eq("id", id).single();
          const { error } = await supabase.from("review_cycles").update({ status: "active" }).eq("id", id);
          if (error) return err(error.message);
          await createReviewsForCycle(supabase, id, cycle?.template_id);
          return json({ success: true });
        }

        // ── Submit Self Review ──
        if (action === "submit-self-review" && id) {
          const body = await req.json();
          const { ratings, self_assessment } = body;

          const { data: review } = await supabase.from("performance_reviews").select("employee_id, status").eq("id", id).single();
          if (!review) return err("Review not found", 404);
          if (review.employee_id !== myEmployeeId) return err("Forbidden", 403);
          if (review.status !== "pending_self_review") return err("Self review already submitted");

          if (ratings && Array.isArray(ratings)) {
            for (const r of ratings) {
              await supabase.from("review_criteria_ratings").upsert(
                { review_id: id, criteria: r.criteria, self_rating: r.rating, self_comment: r.comment },
                { onConflict: "review_id,criteria" }
              );
            }
          }

          if (self_assessment) {
            await supabase.from("self_assessments").upsert(
              { review_id: id, ...self_assessment },
              { onConflict: "review_id" }
            );
          }

          await supabase.from("performance_reviews").update({
            status: "pending_manager_review",
            self_review_submitted_at: new Date().toISOString(),
          }).eq("id", id);

          return json({ success: true });
        }

        // ── Save Self Review Draft ──
        if (action === "save-self-review-draft" && id) {
          const body = await req.json();
          const { ratings, self_assessment } = body;

          const { data: review } = await supabase.from("performance_reviews").select("employee_id, status").eq("id", id).single();
          if (!review) return err("Review not found", 404);
          if (review.employee_id !== myEmployeeId) return err("Forbidden", 403);
          if (review.status !== "pending_self_review") return err("Cannot edit submitted review");

          if (ratings && Array.isArray(ratings)) {
            for (const r of ratings) {
              await supabase.from("review_criteria_ratings").upsert(
                { review_id: id, criteria: r.criteria, self_rating: r.rating, self_comment: r.comment },
                { onConflict: "review_id,criteria" }
              );
            }
          }

          if (self_assessment) {
            await supabase.from("self_assessments").upsert(
              { review_id: id, ...self_assessment },
              { onConflict: "review_id" }
            );
          }

          return json({ success: true, message: "Draft saved" });
        }

        // ── Submit Manager Review ──
        if (action === "submit-manager-review" && id) {
          if (role !== "manager" && !isAdmin) return err("Forbidden", 403);
          const body = await req.json();
          const { ratings, recommendation } = body;

          const { data: review } = await supabase.from("performance_reviews").select("employee_id, status, cycle_id").eq("id", id).single();
          if (!review) return err("Review not found", 404);
          if (review.status !== "pending_manager_review") return err("Not pending manager review");

          if (role === "manager" && !isAdmin) {
            const { data: managedIds } = await supabase.rpc("get_managed_employee_ids", { _user_id: userId });
            if (!(managedIds || []).includes(review.employee_id)) return err("Forbidden", 403);
          }

          if (ratings && Array.isArray(ratings)) {
            for (const r of ratings) {
              await supabase.from("review_criteria_ratings").upsert(
                { review_id: id, criteria: r.criteria, manager_rating: r.rating, manager_comment: r.comment },
                { onConflict: "review_id,criteria" }
              );
            }
          }

          // Get cycle weights for score calculation
          const { data: cycle } = await supabase.from("review_cycles").select("self_weight, manager_weight, peer_weight").eq("id", review.cycle_id).single();
          const selfW = cycle?.self_weight ?? 30;
          const mgrW = cycle?.manager_weight ?? 50;
          const peerW = cycle?.peer_weight ?? 20;

          // Calculate weighted score
          const { data: allRatings } = await supabase.from("review_criteria_ratings").select("self_rating, manager_rating").eq("review_id", id);
          const ratingRows = allRatings || [];

          const selfAvg = ratingRows.filter((r: any) => r.self_rating != null).length > 0
            ? ratingRows.filter((r: any) => r.self_rating != null).reduce((s: number, r: any) => s + r.self_rating, 0) / ratingRows.filter((r: any) => r.self_rating != null).length
            : 0;
          const mgrAvg = ratingRows.filter((r: any) => r.manager_rating != null).length > 0
            ? ratingRows.filter((r: any) => r.manager_rating != null).reduce((s: number, r: any) => s + r.manager_rating, 0) / ratingRows.filter((r: any) => r.manager_rating != null).length
            : 0;

          // Get peer ratings
          const { data: peerData } = await supabase.from("peer_feedback").select("overall_rating").eq("review_id", id);
          const peerRatings = (peerData || []).filter((p: any) => p.overall_rating != null);
          const peerAvg = peerRatings.length > 0
            ? peerRatings.reduce((s: number, p: any) => s + p.overall_rating, 0) / peerRatings.length
            : 0;

          // Weighted score: each avg is on 5-point scale, convert to 100
          const totalWeight = selfW + mgrW + (peerRatings.length > 0 ? peerW : 0);
          const weightedScore = totalWeight > 0
            ? ((selfAvg * selfW + mgrAvg * mgrW + (peerRatings.length > 0 ? peerAvg * peerW : 0)) / totalWeight) * 20
            : mgrAvg * 20;

          const overallScore = Math.round(weightedScore);

          await supabase.from("performance_reviews").update({
            status: "pending_hr_review",
            manager_recommendation: recommendation || null,
            overall_score: overallScore,
            manager_review_submitted_at: new Date().toISOString(),
            reviewer_user_id: userId,
          }).eq("id", id);

          return json({ success: true, overall_score: overallScore });
        }

        // ── HR Finalize Review ──
        if (action === "finalize-review" && id) {
          if (!isAdmin) return err("Forbidden", 403);
          const body = await req.json();
          const { hr_comments, final_score } = body;

          const updates: any = {
            status: "finalized",
            is_locked: true,
            hr_comments: hr_comments || null,
            hr_finalized_at: new Date().toISOString(),
          };
          if (final_score != null) updates.overall_score = final_score;

          const { error } = await supabase.from("performance_reviews").update(updates).eq("id", id);
          if (error) return err(error.message);
          return json({ success: true });
        }

        // ── Submit Peer Feedback ──
        if (action === "submit-peer-feedback" && id) {
          if (!myEmployeeId) return err("Employee not found", 404);
          const body = await req.json();
          const { overall_rating, strengths, areas_for_improvement, comments, relationship } = body;

          const { error } = await supabase.from("peer_feedback").upsert(
            {
              review_id: id,
              reviewer_employee_id: myEmployeeId,
              relationship: relationship || "peer",
              overall_rating,
              strengths,
              areas_for_improvement,
              comments,
            },
            { onConflict: "review_id,reviewer_employee_id" }
          );
          if (error) return err(error.message);
          return json({ success: true });
        }

        // ── Export Reviews ──
        if (action === "export-reviews") {
          if (!isAdmin) return err("Forbidden", 403);
          const body = await req.json();
          const cycleId = body.cycle_id;

          let query = supabase
            .from("performance_reviews")
            .select("*, employees!performance_reviews_employee_id_fkey(name, employee_id, departments(name)), review_criteria_ratings(*)")
            .order("overall_score", { ascending: false });
          if (cycleId) query = query.eq("cycle_id", cycleId);

          const { data, error } = await query;
          if (error) return err(error.message);
          return json(data || []);
        }

        return err("Invalid action");
      }

      case "PUT": {
        if (action === "update-cycle" && id) {
          if (!isAdmin) return err("Forbidden", 403);
          const body = await req.json();
          const { error } = await supabase.from("review_cycles").update(body).eq("id", id);
          if (error) return err(error.message);
          return json({ success: true });
        }
        return err("Invalid action");
      }

      case "DELETE": {
        if (action === "delete-cycle" && id) {
          if (!isAdmin) return err("Forbidden", 403);
          const { error } = await supabase.from("review_cycles").delete().eq("id", id);
          if (error) return err(error.message);
          return json({ success: true });
        }
        if (action === "delete-template" && id) {
          if (!isAdmin) return err("Forbidden", 403);
          const { error } = await supabase.from("review_templates").delete().eq("id", id);
          if (error) return err(error.message);
          return json({ success: true });
        }
        return err("Invalid action");
      }

      default:
        return err("Method not allowed", 405);
    }
  } catch (e) {
    return err(e.message, 500);
  }
});

async function createReviewsForCycle(supabase: ReturnType<typeof createClient>, cycleId: string, templateId?: string | null) {
  const { data: employees } = await supabase
    .from("employees")
    .select("id, manager_id")
    .eq("status", "active");

  if (!employees || employees.length === 0) return;

  const reviews = employees.map((emp: any) => ({
    cycle_id: cycleId,
    employee_id: emp.id,
    reviewer_id: emp.manager_id || null,
    status: "pending_self_review",
  }));

  await supabase.from("performance_reviews").upsert(reviews, { onConflict: "cycle_id,employee_id", ignoreDuplicates: true });

  // Get criteria from template or use defaults
  let criteriaKeys: string[];
  if (templateId) {
    const { data: templateCriteria } = await supabase
      .from("review_template_criteria")
      .select("key")
      .eq("template_id", templateId)
      .order("sort_order");
    criteriaKeys = (templateCriteria || []).map((c: any) => c.key);
  } else {
    criteriaKeys = ["work_quality", "productivity", "communication", "team_collaboration", "problem_solving", "attendance"];
  }

  if (criteriaKeys.length === 0) return;

  const { data: insertedReviews } = await supabase
    .from("performance_reviews")
    .select("id")
    .eq("cycle_id", cycleId);

  if (insertedReviews) {
    for (const rev of insertedReviews) {
      const criteriaRows = criteriaKeys.map(c => ({
        review_id: rev.id,
        criteria: c,
      }));
      await supabase.from("review_criteria_ratings").upsert(criteriaRows, { onConflict: "review_id,criteria", ignoreDuplicates: true });
    }
  }
}
