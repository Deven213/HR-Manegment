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

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Get user role
  const { data: roleData } = await supabase.rpc("get_user_role", { _user_id: user.id });
  const role = roleData || "employee";
  const isHRAdmin = role === "super_admin" || role === "hr";
  const isManager = role === "manager";

  const isEmployee = role === "employee";

  // Employees can only access job-openings (GET) for referral submissions
  const allowedForEmployees = action === "job-openings" && req.method === "GET";
  if (!isHRAdmin && !isManager && !isEmployee) return err("Forbidden", 403);
  if (isEmployee && !allowedForEmployees) return err("Forbidden", 403);
  const action = url.searchParams.get("action") || "";
  const id = url.searchParams.get("id") || "";

  try {
    // ── JOB OPENINGS ──────────────────────────────────
    if (action === "job-openings") {
      if (req.method === "GET" && id) {
        const { data, error } = await supabase
          .from("job_openings")
          .select("*, departments(name)")
          .eq("id", id)
          .single();
        if (error) return err(error.message);
        return json(data);
      }

      if (req.method === "GET") {
        const { search, from, to } = parsePagination(url);
        const statusFilter = url.searchParams.get("status");
        let query = supabase.from("job_openings").select("*, departments(name)", { count: "exact" });
        if (search) query = query.ilike("title", `%${search}%`);
        if (statusFilter) query = query.eq("status", statusFilter);
        query = query.order("created_at", { ascending: false }).range(from, to);
        const { data, count, error } = await query;
        if (error) return err(error.message);
        return json({ data, total: count || 0 });
      }

      if (req.method === "POST" && isHRAdmin) {
        const body = await req.json();
        const { data, error } = await supabase
          .from("job_openings")
          .insert({ ...body, created_by: user.id })
          .select()
          .single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      if (req.method === "PUT" && isHRAdmin && id) {
        const body = await req.json();
        const { data, error } = await supabase
          .from("job_openings")
          .update(body)
          .eq("id", id)
          .select()
          .single();
        if (error) return err(error.message);
        return json(data);
      }

      if (req.method === "DELETE" && isHRAdmin && id) {
        const { error } = await supabase.from("job_openings").delete().eq("id", id);
        if (error) return err(error.message);
        return json({ success: true });
      }
    }

    // ── CANDIDATES ────────────────────────────────────
    if (action === "candidates") {
      if (req.method === "GET" && id) {
        const { data, error } = await supabase.from("candidates").select("*").eq("id", id).single();
        if (error) return err(error.message);
        return json(data);
      }

      if (req.method === "GET") {
        const { search, from, to } = parsePagination(url);
        let query = supabase.from("candidates").select("*", { count: "exact" });
        if (search) query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
        query = query.order("created_at", { ascending: false }).range(from, to);
        const { data, count, error } = await query;
        if (error) return err(error.message);
        return json({ data, total: count || 0 });
      }

      if (req.method === "POST" && isHRAdmin) {
        const body = await req.json();
        const { data, error } = await supabase.from("candidates").insert(body).select().single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      if (req.method === "PUT" && isHRAdmin && id) {
        const body = await req.json();
        const { data, error } = await supabase.from("candidates").update(body).eq("id", id).select().single();
        if (error) return err(error.message);
        return json(data);
      }

      if (req.method === "DELETE" && isHRAdmin && id) {
        const { error } = await supabase.from("candidates").delete().eq("id", id);
        if (error) return err(error.message);
        return json({ success: true });
      }
    }

    // ── JOB APPLICATIONS ──────────────────────────────
    if (action === "applications") {
      if (req.method === "GET") {
        const jobId = url.searchParams.get("job_id");
        const { search, from, to } = parsePagination(url);
        const statusFilter = url.searchParams.get("status");
        let query = supabase
          .from("job_applications")
          .select("*, candidates(*), job_openings(title, skills)", { count: "exact" });
        if (jobId) query = query.eq("job_opening_id", jobId);
        if (statusFilter) query = query.eq("status", statusFilter);
        if (search) query = query.ilike("candidates.name", `%${search}%`);
        query = query.order("applied_at", { ascending: false }).range(from, to);
        const { data, count, error } = await query;
        if (error) return err(error.message);
        return json({ data, total: count || 0 });
      }

      if (req.method === "POST" && isHRAdmin) {
        const body = await req.json();
        // Calculate match score based on skills overlap
        let matchScore = 0;
        if (body.candidate_id && body.job_opening_id) {
          const { data: candidate } = await supabase.from("candidates").select("skills, experience_years").eq("id", body.candidate_id).single();
          const { data: job } = await supabase.from("job_openings").select("skills, experience_min").eq("id", body.job_opening_id).single();
          if (candidate && job) {
            const candidateSkills = (candidate.skills || []).map((s: string) => s.toLowerCase());
            const jobSkills = (job.skills || []).map((s: string) => s.toLowerCase());
            const matched = jobSkills.filter((s: string) => candidateSkills.includes(s)).length;
            const skillScore = jobSkills.length > 0 ? (matched / jobSkills.length) * 70 : 50;
            const expScore = (candidate.experience_years || 0) >= (job.experience_min || 0) ? 30 : 15;
            matchScore = Math.round(skillScore + expScore);
          }
        }
        const { data, error } = await supabase
          .from("job_applications")
          .insert({ ...body, match_score: matchScore })
          .select("*, candidates(*), job_openings(title, skills)")
          .single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      if (req.method === "PUT" && id) {
        if (!isHRAdmin) return err("Forbidden", 403);
        const body = await req.json();
        // If hiring, update filled_positions
        if (body.status === "hired") {
          const { data: app } = await supabase.from("job_applications").select("job_opening_id").eq("id", id).single();
          if (app) {
            await supabase.rpc("increment_filled_positions" as any, { job_id: app.job_opening_id }).catch(() => {
              // Fallback: manual increment
              supabase.from("job_openings")
                .select("filled_positions")
                .eq("id", app.job_opening_id)
                .single()
                .then(({ data: job }) => {
                  if (job) {
                    supabase.from("job_openings")
                      .update({ filled_positions: (job.filled_positions || 0) + 1 })
                      .eq("id", app.job_opening_id);
                  }
                });
            });
          }
        }
        const { data, error } = await supabase
          .from("job_applications")
          .update(body)
          .eq("id", id)
          .select("*, candidates(*), job_openings(title, skills)")
          .single();
        if (error) return err(error.message);
        return json(data);
      }
    }

    // ── INTERVIEWS ────────────────────────────────────
    if (action === "interviews") {
      if (req.method === "GET") {
        const appId = url.searchParams.get("application_id");
        const { from, to } = parsePagination(url);
        let query = supabase
          .from("interviews")
          .select("*, job_applications(*, candidates(name, email), job_openings(title)), employees:interviewer_id(name)", { count: "exact" });
        if (appId) query = query.eq("job_application_id", appId);
        query = query.order("scheduled_at", { ascending: true }).range(from, to);
        const { data, count, error } = await query;
        if (error) return err(error.message);
        return json({ data, total: count || 0 });
      }

      if (req.method === "POST" && isHRAdmin) {
        const body = await req.json();
        // Check for overlapping interviews for the same interviewer
        if (body.interviewer_id && body.scheduled_at) {
          const startTime = new Date(body.scheduled_at);
          const endTime = new Date(startTime.getTime() + (body.duration_minutes || 60) * 60000);
          const { data: conflicts } = await supabase
            .from("interviews")
            .select("id")
            .eq("interviewer_id", body.interviewer_id)
            .eq("status", "scheduled")
            .gte("scheduled_at", startTime.toISOString())
            .lt("scheduled_at", endTime.toISOString());
          if (conflicts && conflicts.length > 0) {
            return err("Interviewer has a conflicting schedule at this time");
          }
        }
        // Update application status
        if (body.job_application_id) {
          await supabase.from("job_applications").update({ status: "interview_scheduled" }).eq("id", body.job_application_id);
        }
        const { data, error } = await supabase
          .from("interviews")
          .insert(body)
          .select("*, job_applications(*, candidates(name, email), job_openings(title)), employees:interviewer_id(name)")
          .single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      if (req.method === "PUT" && id) {
        const body = await req.json();
        const { data, error } = await supabase
          .from("interviews")
          .update(body)
          .eq("id", id)
          .select("*, job_applications(*, candidates(name, email), job_openings(title)), employees:interviewer_id(name)")
          .single();
        if (error) return err(error.message);
        return json(data);
      }
    }

    // ── INTERVIEW QUESTIONS ───────────────────────────
    if (action === "questions") {
      if (req.method === "GET") {
        const jobId = url.searchParams.get("job_id");
        if (!jobId) return err("job_id required");
        const { data, error } = await supabase
          .from("interview_questions")
          .select("*")
          .eq("job_opening_id", jobId)
          .order("created_at", { ascending: true });
        if (error) return err(error.message);
        return json(data);
      }

      if (req.method === "POST" && isHRAdmin) {
        const body = await req.json();
        const { data, error } = await supabase
          .from("interview_questions")
          .insert({ ...body, created_by: user.id })
          .select()
          .single();
        if (error) return err(error.message);
        return json(data, 201);
      }

      if (req.method === "DELETE" && isHRAdmin && id) {
        const { error } = await supabase.from("interview_questions").delete().eq("id", id);
        if (error) return err(error.message);
        return json({ success: true });
      }
    }

    // ── AI QUESTION GENERATION ────────────────────────
    if (action === "generate-questions") {
      if (req.method !== "POST") return err("Method not allowed", 405);
      if (!isHRAdmin) return err("Forbidden", 403);

      const { job_opening_id } = await req.json();
      if (!job_opening_id) return err("job_opening_id required");

      const { data: job } = await supabase.from("job_openings").select("*").eq("id", job_opening_id).single();
      if (!job) return err("Job opening not found", 404);

      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
      if (!LOVABLE_API_KEY) return err("AI not configured", 500);

      const prompt = `Generate 8 interview questions for a "${job.title}" role.
Required skills: ${(job.skills || []).join(", ") || "general"}.
Experience: ${job.experience_min || 0}-${job.experience_max || "any"} years.
Requirements: ${job.requirements || "N/A"}.

Return questions as a JSON array of objects with:
- question: the question text
- category: one of "technical", "behavioral", "situational", "cultural_fit"
- difficulty: one of "easy", "medium", "hard"
- expected_answer: a brief expected answer guideline`;

      const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: "You are an expert HR interviewer. Return only valid JSON array, no markdown." },
            { role: "user", content: prompt },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "return_questions",
                description: "Return generated interview questions",
                parameters: {
                  type: "object",
                  properties: {
                    questions: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          question: { type: "string" },
                          category: { type: "string", enum: ["technical", "behavioral", "situational", "cultural_fit"] },
                          difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
                          expected_answer: { type: "string" },
                        },
                        required: ["question", "category", "difficulty"],
                        additionalProperties: false,
                      },
                    },
                  },
                  required: ["questions"],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "return_questions" } },
        }),
      });

      if (!aiResponse.ok) {
        if (aiResponse.status === 429) return err("Rate limited, try again later", 429);
        if (aiResponse.status === 402) return err("AI credits exhausted", 402);
        return err("AI generation failed", 500);
      }

      const aiData = await aiResponse.json();
      let questions: any[] = [];
      try {
        const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
        if (toolCall) {
          const parsed = JSON.parse(toolCall.function.arguments);
          questions = parsed.questions || [];
        }
      } catch {
        return err("Failed to parse AI response");
      }

      // Insert questions into DB
      const inserts = questions.map((q: any) => ({
        job_opening_id,
        question: q.question,
        category: q.category || "general",
        difficulty: q.difficulty || "medium",
        expected_answer: q.expected_answer || null,
        generated_by_ai: true,
        created_by: user.id,
      }));

      if (inserts.length > 0) {
        const { data, error } = await supabase.from("interview_questions").insert(inserts).select();
        if (error) return err(error.message);
        return json(data);
      }
      return json([]);
    }

    // ── DASHBOARD STATS ───────────────────────────────
    if (action === "dashboard") {
      const { count: totalOpenings } = await supabase.from("job_openings").select("*", { count: "exact", head: true }).eq("status", "open");
      const { count: totalCandidates } = await supabase.from("candidates").select("*", { count: "exact", head: true });
      const { count: totalApplications } = await supabase.from("job_applications").select("*", { count: "exact", head: true });
      const { count: shortlisted } = await supabase.from("job_applications").select("*", { count: "exact", head: true }).eq("status", "shortlisted");
      const { count: interviewScheduled } = await supabase.from("job_applications").select("*", { count: "exact", head: true }).eq("status", "interview_scheduled");
      const { count: selected } = await supabase.from("job_applications").select("*", { count: "exact", head: true }).eq("status", "selected");
      const { count: hired } = await supabase.from("job_applications").select("*", { count: "exact", head: true }).eq("status", "hired");
      const { count: rejected } = await supabase.from("job_applications").select("*", { count: "exact", head: true }).eq("status", "rejected");

      // Pipeline data
      const { data: pipelineData } = await supabase
        .from("job_applications")
        .select("status");

      const pipeline: Record<string, number> = {
        applied: 0, shortlisted: 0, interview_scheduled: 0, offer: 0, hired: 0, rejected: 0,
      };
      (pipelineData || []).forEach((a: any) => {
        if (pipeline[a.status] !== undefined) pipeline[a.status]++;
      });

      return json({
        totalOpenings: totalOpenings || 0,
        totalCandidates: totalCandidates || 0,
        totalApplications: totalApplications || 0,
        shortlisted: shortlisted || 0,
        interviewScheduled: interviewScheduled || 0,
        selected: selected || 0,
        hired: hired || 0,
        rejected: rejected || 0,
        pipeline,
      });
    }

    // ── RESUME UPLOAD URL ─────────────────────────────
    if (action === "resume-upload" && req.method === "POST" && isHRAdmin) {
      const { candidate_id, file_name } = await req.json();
      const path = `${candidate_id}/${Date.now()}_${file_name}`;
      // Return the path for client-side upload
      return json({ path, bucket: "resumes" });
    }

    return err("Not found", 404);
  } catch (e) {
    console.error("Recruitment function error:", e);
    return err(e instanceof Error ? e.message : "Internal error", 500);
  }
});
