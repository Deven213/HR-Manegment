import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function callRuleFunction<T>(
  method: string,
  id?: string,
  body?: unknown,
  params?: Record<string, string>
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`https://${PROJECT_ID}.supabase.co/functions/v1/business-rules`);
  if (id) url.searchParams.set("id", id);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v) url.searchParams.set(k, v);
    }
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export interface BusinessRule {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  conditions: RuleCondition[];
  actions: RuleAction[];
  condition_logic: "AND" | "OR";
  schedule: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface RuleCondition {
  module: string;
  field: string;
  operator: string;
  value: string | number;
}

export interface RuleAction {
  type: string;
  target_field?: string;
  target_value?: string | number;
  notification_title?: string;
  notification_message?: string;
  notification_to?: string;
}

export interface RuleExecutionLog {
  id: string;
  rule_id: string;
  rule_name: string;
  trigger_type: string;
  status: string;
  affected_employees: number;
  details: string[];
  error_message: string | null;
  executed_by: string | null;
  executed_at: string;
}

export const ruleService = {
  getAll: () =>
    callRuleFunction<{ data: BusinessRule[]; total: number }>("GET"),

  getById: (id: string) =>
    callRuleFunction<BusinessRule>("GET", id),

  create: (body: Partial<BusinessRule>) =>
    callRuleFunction<BusinessRule>("POST", undefined, body),

  update: (id: string, body: Partial<BusinessRule>) =>
    callRuleFunction<BusinessRule>("PUT", id, body),

  remove: (id: string) =>
    callRuleFunction<{ success: boolean }>("DELETE", id),

  toggle: (id: string) =>
    callRuleFunction<BusinessRule>("PUT", id, undefined, { action: "toggle" }),

  execute: (id: string) =>
    callRuleFunction<{ success: boolean; affected: number; details: string[] }>(
      "POST", id, undefined, { action: "execute" }
    ),

  getLogs: (page = 1, pageSize = 20, ruleId?: string) => {
    const params: Record<string, string> = {
      action: "logs",
      page: String(page),
      page_size: String(pageSize),
    };
    if (ruleId) params.rule_id = ruleId;
    return callRuleFunction<{ data: RuleExecutionLog[]; total: number }>(
      "GET", undefined, undefined, params
    );
  },
};
