import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Clock, LogIn, LogOut, AlertTriangle, CheckCircle2, CalendarCheck, Timer } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { attendanceService, type AttendanceRecord } from "@/services/attendanceService";
import { isHROrAdmin } from "@/types";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
import SearchInput from "@/components/shared/SearchInput";
import StatusBadge from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { TableSkeleton } from "@/components/shared/skeletons";

export default function AttendancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const isAdmin = isHROrAdmin(user?.role);

  const { data, isLoading } = useQuery({
    queryKey: ["attendance", page, search, dateFilter, statusFilter],
    queryFn: () =>
      attendanceService.getAll({
        page,
        pageSize: 20,
        search,
        filters: {
          ...(dateFilter ? { date: dateFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        },
      }),
  });

  // Today's record for current employee
  const today = new Date().toISOString().split("T")[0];
  const { data: todayData, isLoading: todayLoading } = useQuery({
    queryKey: ["attendance", "today"],
    queryFn: () => attendanceService.getAll({ page: 1, pageSize: 1, filters: { date: today } }),
  });

  const todayRecord = todayData?.data?.[0] || null;
  const isCheckedIn = !!todayRecord && !todayRecord.check_out_time;
  const isCheckedOut = !!todayRecord?.check_out_time;

  const checkInMutation = useMutation({
    mutationFn: () => attendanceService.checkIn(),
    onSuccess: () => {
      toast({ title: "Checked In", description: "Your attendance has been recorded." });
      qc.invalidateQueries({ queryKey: ["attendance"] });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const checkOutMutation = useMutation({
    mutationFn: () => attendanceService.checkOut(),
    onSuccess: (data) => {
      const msg = data.leave_deducted
        ? `You worked ${data.total_working_hours} hours. 1 leave deducted due to insufficient hours.`
        : `You worked ${data.total_working_hours} hours. Great job!`;
      toast({ title: "Checked Out", description: msg, variant: data.leave_deducted ? "destructive" : "default" });
      qc.invalidateQueries({ queryKey: ["attendance"] });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  // Stats
  const records = data?.data || [];
  const totalPresent = records.filter((r) => r.status === "present").length;
  const totalDeducted = records.filter((r) => r.leave_deducted).length;
  const avgHours = records.length > 0
    ? (records.reduce((sum, r) => sum + (r.total_working_hours || 0), 0) / records.filter(r => r.total_working_hours > 0).length || 0).toFixed(1)
    : "0";

  const columns: Column<AttendanceRecord>[] = [
    ...(isAdmin
      ? [{ key: "employee", header: "Employee", render: (r: AttendanceRecord) => r.employees?.name || "—" }]
      : []),
    ...(isAdmin
      ? [{ key: "department", header: "Department", render: (r: AttendanceRecord) => r.employees?.departments?.name || "—" }]
      : []),
    { key: "date", header: "Date", render: (r: AttendanceRecord) => format(new Date(r.date), "MMM dd, yyyy") },
    {
      key: "check_in",
      header: "Check-In",
      render: (r: AttendanceRecord) => r.check_in_time ? format(new Date(r.check_in_time), "hh:mm a") : "—",
    },
    {
      key: "check_out",
      header: "Check-Out",
      render: (r: AttendanceRecord) => r.check_out_time ? format(new Date(r.check_out_time), "hh:mm a") : "—",
    },
    {
      key: "hours",
      header: "Hours Worked",
      align: "right" as const,
      render: (r: AttendanceRecord) => {
        const h = r.total_working_hours;
        if (!h) return "—";
        return (
          <span className={h < 9 ? "text-destructive font-medium" : "text-foreground font-medium"}>
            {h.toFixed(1)}h
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (r: AttendanceRecord) => <StatusBadge status={r.status} variant="default" />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" subtitle="Track daily check-in/check-out and working hours" />

      {/* Check-in/Check-out Card */}
      <Card className="border-primary/20">
        <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Clock className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Today's Attendance</h3>
              <p className="text-sm text-muted-foreground">
                {isCheckedOut
                  ? `Completed — ${todayRecord!.total_working_hours.toFixed(1)} hours`
                  : isCheckedIn
                  ? `Checked in at ${format(new Date(todayRecord!.check_in_time), "hh:mm a")}`
                  : "You haven't checked in yet"}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {!isCheckedIn && !isCheckedOut && (
              <Button onClick={() => checkInMutation.mutate()} disabled={checkInMutation.isPending}>
                <LogIn className="w-4 h-4 mr-1" /> Check In
              </Button>
            )}
            {isCheckedIn && (
              <Button variant="destructive" onClick={() => checkOutMutation.mutate()} disabled={checkOutMutation.isPending}>
                <LogOut className="w-4 h-4 mr-1" /> Check Out
              </Button>
            )}
            {isCheckedOut && (
              <Button variant="secondary" disabled>
                <CheckCircle2 className="w-4 h-4 mr-1" /> Done for today
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Present Days" value={totalPresent} color="success" icon={CheckCircle2} />
        <StatCard title="Leave Deductions" value={totalDeducted} color="destructive" icon={AlertTriangle} />
        <StatCard title="Avg Hours/Day" value={avgHours} color="info" icon={Timer} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {isAdmin && (
          <SearchInput value={search} onChange={setSearch} placeholder="Search employee..." className="w-64" />
        )}
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
          className="w-44"
        />
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="present">Present</SelectItem>
            <SelectItem value="leave_deducted">Leave Deducted</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {isLoading ? (
        <TableSkeleton />
      ) : (
        <DataTable
          columns={columns}
          data={records}
          keyExtractor={(r) => r.id}
          emptyMessage="No attendance records found"
          pagination={{
            page,
            pageSize: 20,
            total: data?.total || 0,
            onPageChange: setPage,
          }}
        />
      )}
    </div>
  );
}
