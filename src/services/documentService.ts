import { supabase } from "@/integrations/supabase/client";
import { createApiService } from "./apiClient";
import type { Document } from "@/types";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function getAuthHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return {
    Authorization: `Bearer ${session.access_token}`,
    apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  };
}

const base = createApiService<Document>("documents");

export const documentService = {
  ...base,

  async upload(file: File, name: string, type: string, employeeId: string): Promise<Document> {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append("file", file);
    formData.append("name", name);
    formData.append("type", type);
    formData.append("employee_id", employeeId);

    const url = `https://${PROJECT_ID}.supabase.co/functions/v1/documents?action=upload`;
    const res = await fetch(url, { method: "POST", headers, body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data as Document;
  },

  async approve(id: string): Promise<Document> {
    const headers = await getAuthHeaders();
    const url = `https://${PROJECT_ID}.supabase.co/functions/v1/documents?id=${id}&action=approve`;
    const res = await fetch(url, { method: "PUT", headers: { ...headers, "Content-Type": "application/json" } });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Approve failed");
    return data as Document;
  },

  async reject(id: string): Promise<Document> {
    const headers = await getAuthHeaders();
    const url = `https://${PROJECT_ID}.supabase.co/functions/v1/documents?id=${id}&action=reject`;
    const res = await fetch(url, { method: "PUT", headers: { ...headers, "Content-Type": "application/json" } });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Reject failed");
    return data as Document;
  },

  async getPreviewUrl(id: string): Promise<string> {
    const headers = await getAuthHeaders();
    const url = `https://${PROJECT_ID}.supabase.co/functions/v1/documents?id=${id}&action=preview`;
    const res = await fetch(url, { method: "GET", headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Preview failed");
    return data.url;
  },

  async getVersions(id: string): Promise<Document[]> {
    const headers = await getAuthHeaders();
    const url = `https://${PROJECT_ID}.supabase.co/functions/v1/documents?id=${id}&action=versions`;
    const res = await fetch(url, { method: "GET", headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to fetch versions");
    return data as Document[];
  },
};
