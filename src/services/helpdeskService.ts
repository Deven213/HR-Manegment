import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function callHelpdesk<T>(
  method: string,
  params?: Record<string, string>,
  body?: unknown
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`https://${PROJECT_ID}.supabase.co/functions/v1/helpdesk`);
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

export interface HelpdeskTicket {
  id: string;
  ticket_id: string;
  employee_id: string;
  category: string;
  subject: string;
  description: string | null;
  priority: string;
  status: string;
  assigned_to: string | null;
  assignee_name?: string | null;
  sla_due_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  employees?: { name: string } | null;
  comments?: TicketComment[];
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string;
  author_name: string | null;
  author_role: string | null;
  content: string;
  is_internal: boolean;
  created_at: string;
}

export const helpdeskService = {
  getAll: (params?: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    priority?: string;
    category?: string;
  }) => {
    const p: Record<string, string> = {};
    if (params?.page) p.page = String(params.page);
    if (params?.pageSize) p.page_size = String(params.pageSize);
    if (params?.search) p.search = params.search;
    if (params?.status) p.status = params.status;
    if (params?.priority) p.priority = params.priority;
    if (params?.category) p.category = params.category;
    return callHelpdesk<{ data: HelpdeskTicket[]; total: number }>("GET", p);
  },

  getById: (id: string) => callHelpdesk<HelpdeskTicket>("GET", { id }),

  create: (body: {
    category: string;
    subject: string;
    description?: string;
    priority?: string;
  }) => callHelpdesk<HelpdeskTicket>("POST", undefined, body),

  addComment: (ticketId: string, content: string, isInternal = false) =>
    callHelpdesk<TicketComment>("POST", { id: ticketId, action: "comment" }, { content, is_internal: isInternal }),

  assign: (ticketId: string, assignedTo: string) =>
    callHelpdesk<HelpdeskTicket>("PUT", { id: ticketId, action: "assign" }, { assigned_to: assignedTo }),

  updateStatus: (ticketId: string, status: string) =>
    callHelpdesk<HelpdeskTicket>("PUT", { id: ticketId, action: "status" }, { status }),
};
