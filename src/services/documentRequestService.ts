import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function getAuthHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return {
    Authorization: `Bearer ${session.access_token}`,
    apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  };
}

const BASE = `https://${PROJECT_ID}.supabase.co/functions/v1/document-requests`;

export interface DocumentTemplate {
  id: string;
  name: string;
  type: string;
  content_template: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface DocumentRequest {
  id: string;
  employee_id: string;
  template_id: string;
  status: string;
  reason: string | null;
  generated_file_path: string | null;
  generated_at: string | null;
  generated_by: string | null;
  rejected_reason: string | null;
  created_at: string;
  updated_at: string;
  document_templates?: { name: string; type: string; description: string | null } | null;
  employees?: { name: string } | null;
}

export const documentRequestService = {
  async getTemplates(): Promise<DocumentTemplate[]> {
    const headers = await getAuthHeaders();
    const res = await fetch(`${BASE}?action=templates`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to fetch templates");
    return data;
  },

  async getRequests(params?: { page?: number; pageSize?: number; status?: string }): Promise<{ data: DocumentRequest[]; total: number }> {
    const headers = await getAuthHeaders();
    const url = new URL(BASE);
    if (params?.page) url.searchParams.set("page", String(params.page));
    if (params?.pageSize) url.searchParams.set("page_size", String(params.pageSize));
    if (params?.status) url.searchParams.set("status", params.status);
    const res = await fetch(url.toString(), { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to fetch requests");
    return data;
  },

  async submitRequest(templateId: string, reason?: string): Promise<DocumentRequest> {
    const headers = await getAuthHeaders();
    const res = await fetch(BASE, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ template_id: templateId, reason }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to submit request");
    return data;
  },

  async generateDocument(templateId: string, employeeId: string, requestId?: string): Promise<{ document: any; file_path: string }> {
    const headers = await getAuthHeaders();
    const res = await fetch(`${BASE}?action=generate`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ template_id: templateId, employee_id: employeeId, request_id: requestId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to generate document");
    return data;
  },

  async updateRequestStatus(id: string, status: string, rejectedReason?: string): Promise<DocumentRequest> {
    const headers = await getAuthHeaders();
    const res = await fetch(`${BASE}?id=${id}`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ status, rejected_reason: rejectedReason }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to update request");
    return data;
  },

  async getPreviewUrl(filePath: string): Promise<string> {
    const headers = await getAuthHeaders();
    // Use the document-requests edge function to get a signed URL
    const res = await fetch(`${BASE}?action=preview&file_path=${encodeURIComponent(filePath)}`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to get preview URL");
    return data.url;
  },

  async downloadDocument(filePath: string, fileName?: string): Promise<void> {
    const url = await this.getPreviewUrl(filePath);
    const response = await fetch(url);
    const blob = await response.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName || filePath.split("/").pop() || "document";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
  },
};
