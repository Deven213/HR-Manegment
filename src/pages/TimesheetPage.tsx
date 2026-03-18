import { useState, useMemo } from "react";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { StatCardsSkeleton, TableSkeleton } from "@/components/shared/skeletons";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { useTimesheets, useTimesheetSummary, useTimesheetEntries, useSubmitTimesheet, useDeleteTimesheetEntry } from "@/hooks/useTimesheetQuery";
import TimesheetEntryDialog from "@/components/timesheet/TimesheetEntryDialog";
import TimesheetReviewDialog from "@/components/timesheet/TimesheetReviewDialog";
import TimesheetEntriesView from "@/components/timesheet/TimesheetEntriesView";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock, Plus, Send, Eye, CalendarDays, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const STATUS_COLORS: Record<string, string> = {
  draft: "badge-warning",
  submitted: "badge-info",
  approved: "badge-success",
  rejected: "badge-destructive",
};

export default function TimesheetPage() {
  const { user } = useAuth();
  const isAdmin = isHROrAdmin(user?.role);
  const isManager = user?.role === "manager";

  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [entryDialogOpen, setEntryDialogOpen] = useState(false);
  const [reviewTimesheet, setReviewTimesheet] = useState<any>(null);
  const [selectedTimesheet, setSelectedTimesheet] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("my-timesheets");

  const { data: summary, isLoading: summaryLoading } = useTimesheetSummary();
  const { data: timesheetsData, isLoading: tsLoading } = useTimesheets({
    page,
    pageSize,
    status: statusFilter && statusFilter !== "all" ? statusFilter : undefined,
  });
  const { data: entriesData } = useTimesheetEntries(selectedTimesheet?.id || null);
  const submitTs = useSubmitTimesheet();
  const deleteEntry = useDeleteTimesheetEntry();

  const timesheets = timesheetsData?.data || [];
  const totalTimesheets = timesheetsData?.total || 0;
  const entries = entriesData?.data || [];

  const handleSubmit = (tsId: string) => {
    submitTs.mutate(tsId, {
      onSuccess: () => toast.success("Timesheet submitted for approval"),
      onError: (e) => toast.error(e.message),
    });
  };

  const handleDeleteEntry = (entryId: string) => {
    deleteEntry.mutate(entryId, {
      onSuccess: () => toast.success("Entry deleted"),
      onError: (e) => toast.error(e.message),
    });
  };

  const columns: Column<any>[] = useMemo(() => {
    const cols: Column<any>[] = [];

    if (isAdmin || isManager) {
      cols.push({
        key: "employees",
        header: "Employee",
        render: (row: any) => row.employees?.name || "—",
      });
    }

    cols.push(
      { key: "month", header: "Month", render: (row: any) => row.month },
      {
        key: "total_hours",
        header: "Total Hours",
        render: (row: any) => <span className="font-medium">{Number(row.total_hours).toFixed(1)}h</span>,
      },
      {
        key: "status",
        header: "Status",
        render: (row: any) => {
          const s = row.status;
          return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[s] || "badge-info"}`}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </span>
          );
        },
      },
      {
        key: "submitted_at",
        header: "Submitted",
        render: (row: any) => row.submitted_at ? new Date(row.submitted_at).toLocaleDateString() : "—",
      },
      {
        key: "actions",
        header: "Actions",
        render: (row: any) => (
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => { setSelectedTimesheet(row); setActiveTab("entries"); }}>
              <Eye className="w-4 h-4" />
            </Button>
            {row.status === "submitted" && (isManager || isAdmin) && (
              <Button size="sm" variant="outline" onClick={() => setReviewTimesheet(row)}>
                Review
              </Button>
            )}
            {row.status === "approved" && (isManager || isAdmin) && (
              <Button size="sm" variant="outline" onClick={() => setReviewTimesheet(row)}>
                View & Download
              </Button>
            )}
            {(row.status === "draft" || row.status === "rejected") && !isAdmin && !isManager && (
              <Button size="sm" variant="default" onClick={() => handleSubmit(row.id)} disabled={submitTs.isPending}>
                <Send className="w-4 h-4 mr-1" /> Submit
              </Button>
            )}
          </div>
        ),
      }
    );

    return cols;
  }, [isAdmin, isManager, submitTs.isPending]);

  return (
    <ErrorBoundary>
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        <PageHeader
          title="Timesheet Management"
          subtitle="Track daily work hours by project and task"
          {...(!isAdmin && !isManager ? {
            action: {
              label: "Log Hours",
              icon: Plus,
              onClick: () => setEntryDialogOpen(true),
            },
          } : {})}
        />

        {summaryLoading ? (
          <StatCardsSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Today's Hours" value={`${summary?.daily?.toFixed(1) || 0}h`} icon={Clock} color="primary" />
            <StatCard title="This Week" value={`${summary?.weekly?.toFixed(1) || 0}h`} icon={CalendarDays} color="accent" />
            <StatCard title="This Month" value={`${summary?.monthly?.toFixed(1) || 0}h`} icon={TrendingUp} color="success" />
            {(isManager || isAdmin) ? (
              <StatCard title="Pending Approvals" value={summary?.pending || 0} icon={Users} color="warning" />
            ) : (
              <StatCard title="This Month" value={`${summary?.monthly?.toFixed(1) || 0}h`} icon={TrendingUp} color="info" />
            )}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="my-timesheets">Timesheets</TabsTrigger>
            {selectedTimesheet && <TabsTrigger value="entries">Entries</TabsTrigger>}
          </TabsList>

          <TabsContent value="my-timesheets" className="space-y-4">
            <div className="flex gap-3 items-center">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {tsLoading ? (
              <TableSkeleton columns={5} rows={5} />
            ) : (
              <DataTable
                columns={columns}
                data={timesheets}
                keyExtractor={(item: any) => item.id}
                pagination={{
                  page,
                  pageSize,
                  total: totalTimesheets,
                  onPageChange: setPage,
                }}
              />
            )}
          </TabsContent>

          <TabsContent value="entries">
            <TimesheetEntriesView
              entries={entries}
              onDeleteEntry={handleDeleteEntry}
              onBack={() => { setSelectedTimesheet(null); setActiveTab("my-timesheets"); }}
              timesheetStatus={selectedTimesheet?.status}
              employeeName={selectedTimesheet?.employees?.name}
              month={selectedTimesheet?.month}
              showDownload={isAdmin || isManager}
            />
          </TabsContent>
        </Tabs>

        <TimesheetEntryDialog open={entryDialogOpen} onOpenChange={setEntryDialogOpen} />
        <TimesheetReviewDialog open={!!reviewTimesheet} onOpenChange={(v) => !v && setReviewTimesheet(null)} timesheet={reviewTimesheet} />
      </div>
    </ErrorBoundary>
  );
}