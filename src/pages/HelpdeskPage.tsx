import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { helpdeskService, type HelpdeskTicket, type TicketComment } from "@/services/helpdeskService";
import { useEmployees } from "@/hooks/useSupabaseQuery";
import PageHeader from "@/components/shared/PageHeader";
import DataTable from "@/components/shared/DataTable";
import SearchInput from "@/components/shared/SearchInput";
import EmptyState from "@/components/shared/EmptyState";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { isHROrAdmin } from "@/types";
import {
  Plus, Ticket, Clock, AlertTriangle, CheckCircle2,
  MessageSquare, User, Send, Shield
} from "lucide-react";
import { formatDistanceToNow, format, isPast } from "date-fns";

const CATEGORIES = [
  { value: "payroll", label: "Payroll Problem" },
  { value: "leave", label: "Leave Balance Error" },
  { value: "asset", label: "Laptop / Asset Repair" },
  { value: "access", label: "Access Request" },
  { value: "other", label: "Other" },
];

const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const STATUSES = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const priorityColor: Record<string, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-warning/15 text-warning border-warning/30",
  high: "bg-destructive/15 text-destructive border-destructive/30",
};

const statusColor: Record<string, string> = {
  open: "bg-info/15 text-info border-info/30",
  in_progress: "bg-warning/15 text-warning border-warning/30",
  resolved: "bg-success/15 text-success border-success/30",
  closed: "bg-muted text-muted-foreground",
};

export default function HelpdeskPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const pageSize = 15;

  const { data: ticketsRes, isLoading } = useQuery({
    queryKey: ["helpdesk_tickets", page, search, statusFilter, priorityFilter],
    queryFn: () =>
      helpdeskService.getAll({ page, pageSize, search, status: statusFilter, priority: priorityFilter }),
  });

  const tickets = ticketsRes?.data || [];
  const total = ticketsRes?.total || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="HR Helpdesk"
        subtitle="Raise and track support tickets"
        action={{
          label: "New Ticket",
          icon: Plus,
          onClick: () => setCreateOpen(true),
        }}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Ticket} label="Total" value={total} color="text-primary" />
        <StatCard icon={Clock} label="Open" value={tickets.filter(t => t.status === "open").length} color="text-info" />
        <StatCard icon={AlertTriangle} label="In Progress" value={tickets.filter(t => t.status === "in_progress").length} color="text-warning" />
        <StatCard icon={CheckCircle2} label="Resolved" value={tickets.filter(t => t.status === "resolved").length} color="text-success" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search tickets..." className="w-64" />
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={(v) => { setPriorityFilter(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Priorities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            {PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {isLoading ? (
        <LoadingSpinner />
      ) : tickets.length === 0 ? (
        <EmptyState title="No tickets found" description="No helpdesk tickets match your criteria." />
      ) : (
        <DataTable
          columns={[
            { key: "ticket_id", header: "Ticket", render: (row: HelpdeskTicket) => (
              <button onClick={() => setDetailId(row.id)} className="font-mono text-sm text-primary hover:underline">
                {row.ticket_id}
              </button>
            )},
            { key: "subject", header: "Subject", render: (row: HelpdeskTicket) => (
              <button onClick={() => setDetailId(row.id)} className="text-left hover:text-primary transition-colors">
                {row.subject}
              </button>
            )},
            { key: "category", header: "Category", render: (row: HelpdeskTicket) => (
              <span className="capitalize">{CATEGORIES.find(c => c.value === row.category)?.label || row.category}</span>
            )},
            { key: "priority", header: "Priority", render: (row: HelpdeskTicket) => (
              <Badge variant="outline" className={priorityColor[row.priority]}>{row.priority}</Badge>
            )},
            { key: "status", header: "Status", render: (row: HelpdeskTicket) => (
              <Badge variant="outline" className={statusColor[row.status]}>
                {STATUSES.find(s => s.value === row.status)?.label || row.status}
              </Badge>
            )},
            { key: "employees", header: "Raised By", render: (row: HelpdeskTicket) => row.employees?.name || "—" },
            { key: "sla_due_at", header: "SLA", render: (row: HelpdeskTicket) => {
              if (!row.sla_due_at || row.status === "resolved" || row.status === "closed") return "—";
              const due = new Date(row.sla_due_at);
              const overdue = isPast(due);
              return (
                <span className={overdue ? "text-destructive font-medium" : "text-muted-foreground"}>
                  {overdue ? "⚠ Overdue" : formatDistanceToNow(due, { addSuffix: true })}
                </span>
              );
            }},
            { key: "created_at", header: "Created", render: (row: HelpdeskTicket) => (
              <span className="text-muted-foreground text-sm">{formatDistanceToNow(new Date(row.created_at), { addSuffix: true })}</span>
            )},
          ]}
          data={tickets}
          keyExtractor={(row: HelpdeskTicket) => row.id}
          pagination={{ page, pageSize, total, onPageChange: setPage }}
        />
      )}

      <CreateTicketDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      {detailId && (
        <TicketDetailDialog
          ticketId={detailId}
          onClose={() => setDetailId(null)}
          isHR={isHROrAdmin(user?.role)}
        />
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: number; color: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <Icon className={`w-8 h-8 ${color}`} />
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Create Ticket Dialog ──────────────────────────────────
function CreateTicketDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ category: "", subject: "", description: "", priority: "medium" });

  const createMut = useMutation({
    mutationFn: () => helpdeskService.create(form),
    onSuccess: () => {
      toast.success("Ticket created successfully");
      qc.invalidateQueries({ queryKey: ["helpdesk_tickets"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
      setForm({ category: "", subject: "", description: "", priority: "medium" });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Raise a Helpdesk Ticket</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Category *</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Subject *</Label>
            <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Brief description of the issue" />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Provide details..." rows={4} />
          </div>
          <div>
            <Label>Priority</Label>
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => createMut.mutate()} disabled={!form.category || !form.subject || createMut.isPending}>
            {createMut.isPending ? "Creating..." : "Submit Ticket"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Ticket Detail Dialog ──────────────────────────────────
function TicketDetailDialog({ ticketId, onClose, isHR }: { ticketId: string; onClose: () => void; isHR: boolean }) {
  const qc = useQueryClient();
  const { data: ticket, isLoading } = useQuery({
    queryKey: ["helpdesk_ticket", ticketId],
    queryFn: () => helpdeskService.getById(ticketId),
  });
  const { data: employees } = useEmployees();
  const [comment, setComment] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  const commentMut = useMutation({
    mutationFn: () => helpdeskService.addComment(ticketId, comment, isInternal),
    onSuccess: () => {
      toast.success("Comment added");
      setComment("");
      qc.invalidateQueries({ queryKey: ["helpdesk_ticket", ticketId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const statusMut = useMutation({
    mutationFn: (status: string) => helpdeskService.updateStatus(ticketId, status),
    onSuccess: () => {
      toast.success("Status updated");
      qc.invalidateQueries({ queryKey: ["helpdesk_ticket", ticketId] });
      qc.invalidateQueries({ queryKey: ["helpdesk_tickets"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const assignMut = useMutation({
    mutationFn: (assignedTo: string) => helpdeskService.assign(ticketId, assignedTo),
    onSuccess: () => {
      toast.success("Ticket assigned");
      qc.invalidateQueries({ queryKey: ["helpdesk_ticket", ticketId] });
      qc.invalidateQueries({ queryKey: ["helpdesk_tickets"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const hrEmployees = employees?.filter(e => e.role === "HR" || e.role === "Super Admin" || e.role === "hr" || e.role === "super_admin") || [];

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        {isLoading || !ticket ? (
          <LoadingSpinner />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <span className="font-mono text-sm text-muted-foreground">{ticket.ticket_id}</span>
                <span>·</span>
                <span>{ticket.subject}</span>
              </DialogTitle>
            </DialogHeader>

            <div className="flex flex-wrap gap-2 mb-2">
              <Badge variant="outline" className={priorityColor[ticket.priority]}>
                {ticket.priority} priority
              </Badge>
              <Badge variant="outline" className={statusColor[ticket.status]}>
                {STATUSES.find(s => s.value === ticket.status)?.label || ticket.status}
              </Badge>
              <Badge variant="outline">{CATEGORIES.find(c => c.value === ticket.category)?.label || ticket.category}</Badge>
              {ticket.sla_due_at && ticket.status !== "resolved" && ticket.status !== "closed" && (
                <Badge variant="outline" className={isPast(new Date(ticket.sla_due_at)) ? "bg-destructive/15 text-destructive" : ""}>
                  SLA: {isPast(new Date(ticket.sla_due_at)) ? "Overdue" : formatDistanceToNow(new Date(ticket.sla_due_at), { addSuffix: true })}
                </Badge>
              )}
            </div>

            <div className="text-sm text-muted-foreground space-y-1">
              <p><strong>Raised by:</strong> {ticket.employees?.name} · {format(new Date(ticket.created_at), "PPp")}</p>
              {ticket.assignee_name && <p><strong>Assigned to:</strong> {ticket.assignee_name}</p>}
              {ticket.description && <p className="pt-2 text-foreground">{ticket.description}</p>}
            </div>

            <Separator />

            {/* HR Actions */}
            {isHR && (
              <div className="flex flex-wrap gap-2">
                <Select onValueChange={(v) => statusMut.mutate(v)}>
                  <SelectTrigger className="w-40"><SelectValue placeholder="Change status" /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select onValueChange={(v) => assignMut.mutate(v)}>
                  <SelectTrigger className="w-48"><SelectValue placeholder="Assign to agent" /></SelectTrigger>
                  <SelectContent>
                    {hrEmployees.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Comments */}
            <ScrollArea className="flex-1 min-h-0 max-h-[300px]">
              <div className="space-y-3 pr-3">
                {(ticket.comments || []).map((c: TicketComment) => (
                  <div key={c.id} className={`rounded-lg p-3 ${c.is_internal ? "bg-warning/10 border border-warning/20" : "bg-muted/50"}`}>
                    <div className="flex items-center gap-2 mb-1">
                      {c.is_internal ? <Shield className="w-3.5 h-3.5 text-warning" /> : <User className="w-3.5 h-3.5 text-muted-foreground" />}
                      <span className="text-sm font-medium">{c.author_name || "Unknown"}</span>
                      <span className="text-xs text-muted-foreground capitalize">({c.author_role})</span>
                      {c.is_internal && <Badge variant="outline" className="text-[10px] bg-warning/15 text-warning">Internal</Badge>}
                      <span className="text-xs text-muted-foreground ml-auto">
                        {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm">{c.content}</p>
                  </div>
                ))}
                {(ticket.comments || []).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No comments yet</p>
                )}
              </div>
            </ScrollArea>

            {/* Add Comment */}
            {ticket.status !== "closed" && (
              <div className="space-y-2">
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write a comment..."
                  rows={2}
                />
                <div className="flex items-center justify-between">
                  {isHR && (
                    <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                      <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} className="rounded" />
                      <Shield className="w-3.5 h-3.5" />
                      Internal note (not visible to employee)
                    </label>
                  )}
                  <Button
                    size="sm"
                    onClick={() => commentMut.mutate()}
                    disabled={!comment.trim() || commentMut.isPending}
                    className="ml-auto"
                  >
                    <Send className="w-4 h-4 mr-1" />
                    {commentMut.isPending ? "Sending..." : "Send"}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
