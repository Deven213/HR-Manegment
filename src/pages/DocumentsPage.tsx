import { useState, useMemo, useRef, useCallback } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { DocumentsPageSkeleton } from "@/components/shared/skeletons";
import SearchInput from "@/components/shared/SearchInput";
import EmptyState from "@/components/shared/EmptyState";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { usePaginatedDocuments, useCurrentEmployee, useEmployees } from "@/hooks/useSupabaseQuery";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Upload, File, Award, FileCheck, Briefcase, User, Eye, Check, X, History, Loader2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, FilePlus, Download } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import type { Document } from "@/types";
import { documentService } from "@/services/documentService";
import { documentRequestService, type DocumentRequest, type DocumentTemplate } from "@/services/documentRequestService";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

// ── Shared styles ──────────────────────────────────────
const typeIcons: Record<string, React.ElementType> = {
  offer_letter: FileText, id_proof: User, certificate: Award, contract: FileCheck, resume: Briefcase, pan_card: FileText, aadhaar_card: FileText,
};
const typeLabels: Record<string, string> = {
  offer_letter: "Offer Letter", id_proof: "ID Proof", certificate: "Certificate", contract: "Contract", resume: "Resume", pan_card: "PAN Card", aadhaar_card: "Aadhaar Card",
};

const docStatusStyles: Record<string, string> = {
  pending: "bg-warning/10 text-warning border-warning/20",
  approved: "bg-success/10 text-success border-success/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
};
const docStatusLabels: Record<string, string> = {
  pending: "Pending Approval", approved: "Approved", rejected: "Rejected",
};

const reqStatusStyles: Record<string, string> = {
  pending: "bg-warning/10 text-warning border-warning/20",
  approved: "bg-primary/10 text-primary border-primary/20",
  completed: "bg-success/10 text-success border-success/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
};
const reqStatusLabels: Record<string, string> = {
  pending: "Pending", approved: "Approved", completed: "Generated", rejected: "Rejected",
};

// ── Document Card (uploads tab) ────────────────────────
function DocumentCard({ doc, onPreview, onApprove, onReject, onVersions, canManage }: {
  doc: Document; onPreview: (id: string) => void; onApprove: (id: string) => void;
  onReject: (id: string) => void; onVersions: (id: string) => void; canManage: boolean;
}) {
  const Icon = typeIcons[doc.type] || File;
  const status = (doc as any).status || "pending";
  const version = (doc as any).version || 1;

  return (
    <div className="stat-card">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm truncate">{doc.name}</h3>
          <p className="text-xs text-muted-foreground">{typeLabels[doc.type] || doc.type}</p>
        </div>
        <Badge variant="outline" className={`text-[10px] shrink-0 ${docStatusStyles[status] || ""}`}>
          {docStatusLabels[status] || status}
        </Badge>
      </div>
      <div className="mt-3 pt-3 border-t">
        <div className="flex items-center justify-between text-xs mb-2">
          <div>
            <p className="text-muted-foreground">{doc.employees?.name || "—"}</p>
            <p className="text-muted-foreground">{new Date(doc.created_at).toLocaleDateString()} • {doc.file_size || "—"} • v{version}</p>
          </div>
        </div>
        <div className="flex gap-1 flex-wrap">
          {doc.file_path && (
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => onPreview(doc.id)}>
              <Eye className="w-3 h-3" /> Preview
            </Button>
          )}
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => onVersions(doc.id)}>
            <History className="w-3 h-3" /> Versions
          </Button>
          {canManage && status === "pending" && (
            <>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-success hover:text-success" onClick={() => onApprove(doc.id)}>
                <Check className="w-3 h-3" /> Approve
              </Button>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-destructive hover:text-destructive" onClick={() => onReject(doc.id)}>
                <X className="w-3 h-3" /> Reject
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Request Card (generation tab) ──────────────────────
function RequestCard({ req, canManage, onGenerate, onReject, onPreview, onDownload }: {
  req: DocumentRequest; canManage: boolean;
  onGenerate: (r: DocumentRequest) => void;
  onReject: (r: DocumentRequest) => void;
  onPreview: (path: string) => void;
  onDownload: (path: string, name: string) => void;
}) {
  return (
    <div className="stat-card">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
          <FileText className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm truncate">{req.document_templates?.name || "Document"}</h3>
          <p className="text-xs text-muted-foreground">{req.employees?.name || "—"}</p>
        </div>
        <Badge variant="outline" className={`text-[10px] shrink-0 ${reqStatusStyles[req.status] || ""}`}>
          {reqStatusLabels[req.status] || req.status}
        </Badge>
      </div>
      {req.reason && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">Reason: {req.reason}</p>}
      {req.rejected_reason && <p className="text-xs text-destructive mt-2">Rejected: {req.rejected_reason}</p>}
      <div className="mt-3 pt-3 border-t">
        <p className="text-xs text-muted-foreground mb-2">{new Date(req.created_at).toLocaleDateString()}</p>
        <div className="flex gap-1 flex-wrap">
          {req.generated_file_path && (
            <>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => onPreview(req.generated_file_path!)}>
                <Eye className="w-3 h-3" /> View
              </Button>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-primary" onClick={() => onDownload(req.generated_file_path!, `${req.document_templates?.name || "document"}_${req.employees?.name || "employee"}`)}>
                <Download className="w-3 h-3" /> Download
              </Button>
            </>
          )}
          {canManage && req.status === "pending" && (
            <>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-success hover:text-success" onClick={() => onGenerate(req)}>
                <FileCheck className="w-3 h-3" /> Generate
              </Button>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-destructive hover:text-destructive" onClick={() => onReject(req)}>
                <X className="w-3 h-3" /> Reject
              </Button>
            </>
          )}
          {canManage && req.status === "approved" && (
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-primary" onClick={() => onGenerate(req)}>
              <FileCheck className="w-3 h-3" /> Generate
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────
export default function DocumentsPage() {
  const { user } = useAuth();
  const canManage = isHROrAdmin(user?.role);
  const { data: currentEmployee } = useCurrentEmployee();
  const { data: employees = [] } = useEmployees();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState("uploads");

  // ── Uploads tab state ──
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 18;
  const handleSearchChange = useCallback((v: string) => { setSearch(v); setPage(1); }, []);
  const { data: result, isLoading } = usePaginatedDocuments({ page, pageSize, search });
  const documents = result?.data || [];
  const total = result?.total || 0;

  const [showUpload, setShowUpload] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [uploadType, setUploadType] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);
  const [docPreviewLoading, setDocPreviewLoading] = useState(false);
  const [versions, setVersions] = useState<Document[]>([]);
  const [showVersions, setShowVersions] = useState(false);

  const uploadMutation = useMutation({
    mutationFn: () => {
      if (!uploadFile || !uploadName || !uploadType) throw new Error("Fill all fields");
      const empId = currentEmployee?.id;
      if (!empId) throw new Error("Employee profile not found");
      return documentService.upload(uploadFile, uploadName, uploadType, empId);
    },
    onSuccess: () => {
      toast.success("Document uploaded successfully");
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["documents_paginated"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
      resetUpload();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => documentService.approve(id),
    onSuccess: () => { toast.success("Document approved"); qc.invalidateQueries({ queryKey: ["documents"] }); qc.invalidateQueries({ queryKey: ["documents_paginated"] }); qc.invalidateQueries({ queryKey: ["notifications"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const docRejectMutation = useMutation({
    mutationFn: (id: string) => documentService.reject(id),
    onSuccess: () => { toast.success("Document rejected"); qc.invalidateQueries({ queryKey: ["documents"] }); qc.invalidateQueries({ queryKey: ["documents_paginated"] }); qc.invalidateQueries({ queryKey: ["notifications"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  function resetUpload() {
    setShowUpload(false); setUploadName(""); setUploadType(""); setUploadFile(null);
  }

  async function handleDocPreview(id: string) {
    setDocPreviewLoading(true);
    try {
      const url = await documentService.getPreviewUrl(id);
      setDocPreviewUrl(url);
    } catch (e: any) { toast.error(e.message); }
    finally { setDocPreviewLoading(false); }
  }

  async function handleVersions(id: string) {
    try {
      const v = await documentService.getVersions(id);
      setVersions(v);
      setShowVersions(true);
    } catch (e: any) { toast.error(e.message); }
  }

  const filtered = useMemo(() =>
    documents.filter(d => {
      const matchStatus = statusFilter === "all" || (d as any).status === statusFilter;
      return matchStatus;
    }),
    [documents, statusFilter]
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // ── Generation tab state ──
  const [reqStatusFilter, setReqStatusFilter] = useState("all");
  const [reqPage, setReqPage] = useState(1);
  const [showRequest, setShowRequest] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [requestReason, setRequestReason] = useState("");
  const [showGenerate, setShowGenerate] = useState(false);
  const [generateTemplate, setGenerateTemplate] = useState("");
  const [generateEmployee, setGenerateEmployee] = useState("");
  const [rejectRequest, setRejectRequest] = useState<DocumentRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [reqPreviewUrl, setReqPreviewUrl] = useState<string | null>(null);

  const { data: templates = [] } = useQuery({
    queryKey: ["document_templates"],
    queryFn: () => documentRequestService.getTemplates(),
  });

  const { data: reqResult } = useQuery({
    queryKey: ["document_requests", reqPage, reqStatusFilter],
    queryFn: () => documentRequestService.getRequests({ page: reqPage, pageSize, status: reqStatusFilter }),
  });

  const requests = reqResult?.data || [];
  const reqTotal = reqResult?.total || 0;
  const reqTotalPages = Math.max(1, Math.ceil(reqTotal / pageSize));

  const submitMutation = useMutation({
    mutationFn: () => documentRequestService.submitRequest(selectedTemplate, requestReason || undefined),
    onSuccess: () => {
      toast.success("Document request submitted");
      qc.invalidateQueries({ queryKey: ["document_requests"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
      setShowRequest(false); setSelectedTemplate(""); setRequestReason("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const generateMutation = useMutation({
    mutationFn: (params: { templateId: string; employeeId: string; requestId?: string }) =>
      documentRequestService.generateDocument(params.templateId, params.employeeId, params.requestId),
    onSuccess: () => {
      toast.success("Document generated successfully");
      qc.invalidateQueries({ queryKey: ["document_requests"] });
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["documents_paginated"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
      setShowGenerate(false); setGenerateTemplate(""); setGenerateEmployee("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rejectMutation = useMutation({
    mutationFn: () => documentRequestService.updateRequestStatus(rejectRequest!.id, "rejected", rejectReason || undefined),
    onSuccess: () => {
      toast.success("Request rejected");
      qc.invalidateQueries({ queryKey: ["document_requests"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
      setRejectRequest(null); setRejectReason("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function handleGenerateFromRequest(req: DocumentRequest) {
    generateMutation.mutate({ templateId: req.template_id, employeeId: req.employee_id, requestId: req.id });
  }

  async function handleReqPreview(path: string) {
    try {
      const url = await documentRequestService.getPreviewUrl(path);
      setReqPreviewUrl(url);
    } catch (e: any) { toast.error(e.message); }
  }

  async function handleDownload(path: string, name: string) {
    try {
      await documentRequestService.downloadDocument(path, `${name}.html`);
      toast.success("Document downloaded");
    } catch (e: any) { toast.error(e.message); }
  }

  if (isLoading && !result) return <DocumentsPageSkeleton />;

  return (
    <ErrorBoundary>
      <PageHeader title="Documents" subtitle="Manage uploads and generate official documents" />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="uploads" className="gap-2">
            <Upload className="w-4 h-4" /> Uploaded Documents
          </TabsTrigger>
          <TabsTrigger value="generation" className="gap-2">
            <FilePlus className="w-4 h-4" /> Document Generation
          </TabsTrigger>
        </TabsList>

        {/* ── Uploads Tab ── */}
        <TabsContent value="uploads">
          <div className="flex gap-3 mb-6 flex-wrap items-center">
            <SearchInput value={search} onChange={handleSearchChange} placeholder="Search documents..." />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex-1" />
            {currentEmployee && (
              <Button onClick={() => setShowUpload(true)} className="gap-2">
                <Upload className="w-4 h-4" /> Upload Document
              </Button>
            )}
          </div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} canManage={canManage}
                onPreview={handleDocPreview} onApprove={(id) => approveMutation.mutate(id)}
                onReject={(id) => docRejectMutation.mutate(id)} onVersions={handleVersions} />
            ))}
            {filtered.length === 0 && <div className="col-span-full"><EmptyState title="No documents found" /></div>}
          </motion.div>

          {total > 0 && (
            <div className="flex items-center justify-between px-4 py-3 mt-4 border rounded-lg bg-card">
              <p className="text-sm text-muted-foreground">
                {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)} of {total.toLocaleString()}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={page <= 1} onClick={() => setPage(1)}><ChevronsLeft className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                <span className="text-sm px-2 font-medium">{page} / {totalPages}</span>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={page >= totalPages} onClick={() => setPage(totalPages)}><ChevronsRight className="h-4 w-4" /></Button>
              </div>
            </div>
          )}
        </TabsContent>

        {/* ── Generation Tab ── */}
        <TabsContent value="generation">
          <div className="flex gap-3 mb-6 flex-wrap items-center">
            <Select value={reqStatusFilter} onValueChange={(v) => { setReqStatusFilter(v); setReqPage(1); }}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="completed">Generated</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex-1" />
            {canManage ? (
              <Button onClick={() => setShowGenerate(true)} className="gap-2">
                <FilePlus className="w-4 h-4" /> Generate Document
              </Button>
            ) : (
              <Button onClick={() => setShowRequest(true)} className="gap-2">
                <FilePlus className="w-4 h-4" /> Request Document
              </Button>
            )}
          </div>

          {/* Templates Overview */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Available Templates</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {templates.map(t => (
                <div key={t.id} className="stat-card flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-accent/50 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-4 h-4 text-accent-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{t.name}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">{t.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {requests.map(r => (
              <RequestCard key={r.id} req={r} canManage={canManage}
                onGenerate={handleGenerateFromRequest}
                onReject={(r) => setRejectRequest(r)}
                onPreview={handleReqPreview}
                onDownload={handleDownload}
              />
            ))}
            {requests.length === 0 && <div className="col-span-full"><EmptyState title="No document requests found" /></div>}
          </motion.div>

          {reqTotal > 0 && (
            <div className="flex items-center justify-between px-4 py-3 mt-4 border rounded-lg bg-card">
              <p className="text-sm text-muted-foreground">
                {((reqPage - 1) * pageSize) + 1}–{Math.min(reqPage * pageSize, reqTotal)} of {reqTotal}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={reqPage <= 1} onClick={() => setReqPage(1)}><ChevronsLeft className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={reqPage <= 1} onClick={() => setReqPage(p => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                <span className="text-sm px-2 font-medium">{reqPage} / {reqTotalPages}</span>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={reqPage >= reqTotalPages} onClick={() => setReqPage(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={reqPage >= reqTotalPages} onClick={() => setReqPage(reqTotalPages)}><ChevronsRight className="h-4 w-4" /></Button>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ── Shared Dialogs ── */}

      {/* Upload Dialog */}
      <Dialog open={showUpload} onOpenChange={(open) => { if (!open) resetUpload(); else setShowUpload(true); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
            <DialogDescription>Upload a document. It will be sent for HR approval.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Document Name</Label><Input placeholder="e.g. PAN Card - John Doe" value={uploadName} onChange={e => setUploadName(e.target.value)} /></div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={uploadType} onValueChange={setUploadType}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pan_card">PAN Card</SelectItem>
                  <SelectItem value="aadhaar_card">Aadhaar Card</SelectItem>
                  <SelectItem value="certificate">Certificate</SelectItem>
                  <SelectItem value="offer_letter">Offer Letter</SelectItem>
                  <SelectItem value="id_proof">ID Proof</SelectItem>
                  <SelectItem value="contract">Contract</SelectItem>
                  <SelectItem value="resume">Resume</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <input ref={fileRef} type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={e => setUploadFile(e.target.files?.[0] || null)} />
              <div className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors" onClick={() => fileRef.current?.click()}>
                <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                {uploadFile
                  ? <p className="text-sm font-medium">{uploadFile.name} ({(uploadFile.size / 1024).toFixed(0)} KB)</p>
                  : <p className="text-sm text-muted-foreground">Click to select a file (PDF, JPG, PNG, DOC)</p>}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={resetUpload}>Cancel</Button>
              <Button onClick={() => uploadMutation.mutate()} disabled={uploadMutation.isPending || !uploadFile || !uploadName || !uploadType}>
                {uploadMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-1" />} Upload
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Doc Preview Dialog */}
      <Dialog open={!!docPreviewUrl} onOpenChange={() => setDocPreviewUrl(null)}>
        <DialogContent className="max-w-4xl h-[80vh]">
          <DialogHeader><DialogTitle>Document Preview</DialogTitle><DialogDescription>Preview the document below.</DialogDescription></DialogHeader>
          {docPreviewLoading ? (
            <div className="flex-1 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>
          ) : docPreviewUrl ? (
            <iframe src={docPreviewUrl} className="flex-1 w-full h-full rounded-md border" title="Document preview" />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Versions Dialog */}
      <Dialog open={showVersions} onOpenChange={setShowVersions}>
        <DialogContent>
          <DialogHeader><DialogTitle>Version History</DialogTitle><DialogDescription>All versions of this document.</DialogDescription></DialogHeader>
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {versions.map(v => (
              <div key={v.id} className="flex items-center justify-between p-3 rounded-lg border">
                <div>
                  <p className="text-sm font-medium">v{(v as any).version} — {v.name}</p>
                  <p className="text-xs text-muted-foreground">{new Date(v.created_at).toLocaleString()} • {v.file_size || "—"}</p>
                </div>
                <Badge variant="outline" className={`text-[10px] ${docStatusStyles[(v as any).status] || ""}`}>
                  {docStatusLabels[(v as any).status] || (v as any).status}
                </Badge>
              </div>
            ))}
            {versions.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No version history found.</p>}
          </div>
        </DialogContent>
      </Dialog>

      {/* Employee Request Dialog */}
      <Dialog open={showRequest} onOpenChange={setShowRequest}>
        <DialogContent>
          <DialogHeader><DialogTitle>Request a Document</DialogTitle><DialogDescription>Select the document type you need. HR will review and generate it for you.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Document Type</Label>
              <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                <SelectTrigger><SelectValue placeholder="Select document type" /></SelectTrigger>
                <SelectContent>{templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reason (optional)</Label>
              <Textarea placeholder="Why do you need this document?" value={requestReason} onChange={e => setRequestReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowRequest(false)}>Cancel</Button>
              <Button onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending || !selectedTemplate}>
                {submitMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-1" />} Submit Request
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* HR Generate Dialog */}
      <Dialog open={showGenerate} onOpenChange={setShowGenerate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Generate Document</DialogTitle><DialogDescription>Select an employee and template to generate a document directly.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Employee</Label>
              <Select value={generateEmployee} onValueChange={setGenerateEmployee}>
                <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>{employees.map(e => <SelectItem key={e.id} value={e.id}>{e.name} ({e.employee_id})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Document Template</Label>
              <Select value={generateTemplate} onValueChange={setGenerateTemplate}>
                <SelectTrigger><SelectValue placeholder="Select template" /></SelectTrigger>
                <SelectContent>{templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowGenerate(false)}>Cancel</Button>
              <Button onClick={() => generateMutation.mutate({ templateId: generateTemplate, employeeId: generateEmployee })}
                disabled={generateMutation.isPending || !generateTemplate || !generateEmployee}>
                {generateMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-1" />} Generate
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reject Request Dialog */}
      <Dialog open={!!rejectRequest} onOpenChange={() => { setRejectRequest(null); setRejectReason(""); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject Request</DialogTitle><DialogDescription>Provide a reason for rejecting this document request.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea placeholder="Reason for rejection..." value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectRequest(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => rejectMutation.mutate()} disabled={rejectMutation.isPending}>
                {rejectMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-1" />} Reject
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Request Preview Dialog */}
      <Dialog open={!!reqPreviewUrl} onOpenChange={() => setReqPreviewUrl(null)}>
        <DialogContent className="max-w-4xl h-[80vh]">
          <DialogHeader><DialogTitle>Document Preview</DialogTitle><DialogDescription>Preview the generated document.</DialogDescription></DialogHeader>
          {reqPreviewUrl && <iframe src={reqPreviewUrl} className="flex-1 w-full h-full rounded-md border" title="Document preview" />}
        </DialogContent>
      </Dialog>
    </ErrorBoundary>
  );
}
