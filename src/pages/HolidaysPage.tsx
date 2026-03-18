import { useState, useMemo, useCallback } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { useAuth } from "@/contexts/AuthContext";
import { useHolidays, useDeleteHoliday, useCreateBulkHolidays } from "@/hooks/useHolidays";
import type { Holiday } from "@/hooks/useHolidays";
import { isHROrAdmin } from "@/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Plus, CalendarDays, List, Trash2, Edit, Download, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import EmptyState from "@/components/shared/EmptyState";
import StatCard from "@/components/shared/StatCard";
import HolidayDialog from "@/components/holidays/HolidayDialog";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { cn } from "@/lib/utils";

const INDIAN_HOLIDAYS_2026 = [
  { name: "Republic Day", date: "2026-01-26", holiday_type: "national", description: "Celebrates the adoption of the Constitution of India" },
  { name: "Maha Shivaratri", date: "2026-02-15", holiday_type: "national", description: "Hindu festival dedicated to Lord Shiva" },
  { name: "Holi", date: "2026-03-10", holiday_type: "national", description: "Festival of Colors" },
  { name: "Good Friday", date: "2026-04-03", holiday_type: "national", description: "Christian holiday commemorating the crucifixion of Jesus" },
  { name: "Eid ul-Fitr", date: "2026-03-21", holiday_type: "national", description: "Marks the end of Ramadan" },
  { name: "May Day", date: "2026-05-01", holiday_type: "national", description: "International Workers' Day" },
  { name: "Independence Day", date: "2026-08-15", holiday_type: "national", description: "Celebrates India's independence from British rule" },
  { name: "Janmashtami", date: "2026-08-25", holiday_type: "national", description: "Celebrates the birth of Lord Krishna" },
  { name: "Gandhi Jayanti", date: "2026-10-02", holiday_type: "national", description: "Birthday of Mahatma Gandhi" },
  { name: "Dussehra", date: "2026-10-20", holiday_type: "national", description: "Victory of good over evil" },
  { name: "Diwali", date: "2026-11-08", holiday_type: "national", description: "Festival of Lights" },
  { name: "Eid ul-Adha", date: "2026-06-07", holiday_type: "national", description: "Festival of Sacrifice" },
  { name: "Christmas", date: "2026-12-25", holiday_type: "national", description: "Celebrates the birth of Jesus Christ" },
];

function getHolidayTypeBadge(type: string) {
  switch (type) {
    case "national": return <Badge variant="default">National</Badge>;
    case "company": return <Badge variant="secondary">Company</Badge>;
    case "optional": return <Badge variant="outline">Optional</Badge>;
    default: return <Badge variant="outline">{type}</Badge>;
  }
}

export default function HolidaysPage() {
  const { user } = useAuth();
  const admin = isHROrAdmin(user?.role);
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [view, setView] = useState<"calendar" | "list">("list");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editHoliday, setEditHoliday] = useState<Holiday | null>(null);
  const deleteHoliday = useDeleteHoliday();
  const createBulk = useCreateBulkHolidays();

  const { data: holidays = [], isLoading } = useHolidays(selectedYear);

  const holidayDates = useMemo(() => holidays.map(h => new Date(h.date + "T00:00:00")), [holidays]);

  const stats = useMemo(() => ({
    total: holidays.length,
    national: holidays.filter(h => h.holiday_type === "national").length,
    company: holidays.filter(h => h.holiday_type === "company").length,
    optional: holidays.filter(h => h.holiday_type === "optional").length,
    upcoming: holidays.filter(h => new Date(h.date) >= new Date()).length,
  }), [holidays]);

  const handleDelete = useCallback(async (id: string) => {
    try {
      await deleteHoliday.mutateAsync(id);
      toast.success("Holiday removed");
    } catch (e: any) {
      toast.error(e.message);
    }
  }, [deleteHoliday]);

  const handleSeedIndianHolidays = useCallback(async () => {
    try {
      await createBulk.mutateAsync(INDIAN_HOLIDAYS_2026);
      toast.success("Indian holidays added for 2026");
    } catch (e: any) {
      toast.error(e.message);
    }
  }, [createBulk]);

  const handleExportCSV = useCallback(() => {
    const rows = [["Name", "Date", "Type", "Description", "Location"]];
    holidays.forEach(h => rows.push([h.name, h.date, h.holiday_type, h.description || "", h.applicable_location || ""]));
    const csv = rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `holidays-${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported");
  }, [holidays, selectedYear]);

  if (isLoading) return <LoadingSpinner size="lg" />;

  return (
    <ErrorBoundary>
      <PageHeader
        title="Holiday Calendar"
        subtitle="View company holidays and important dates"
        action={admin ? { label: "Add Holiday", icon: Plus, onClick: () => { setEditHoliday(null); setDialogOpen(true); } } : undefined}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <StatCard title="Total Holidays" value={stats.total} icon={CalendarDays} color="primary" />
        <StatCard title="National" value={stats.national} icon={CalendarDays} color="info" />
        <StatCard title="Company" value={stats.company} icon={CalendarDays} color="accent" />
        <StatCard title="Optional" value={stats.optional} icon={CalendarDays} color="warning" />
        <StatCard title="Upcoming" value={stats.upcoming} icon={CalendarDays} color="success" />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[currentYear - 1, currentYear, currentYear + 1].map(y => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Tabs value={view} onValueChange={v => setView(v as any)}>
            <TabsList>
              <TabsTrigger value="list"><List className="w-4 h-4 mr-1" /> List</TabsTrigger>
              <TabsTrigger value="calendar"><CalendarDays className="w-4 h-4 mr-1" /> Calendar</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="flex gap-2">
          {admin && holidays.length === 0 && (
            <Button variant="outline" onClick={handleSeedIndianHolidays} disabled={createBulk.isPending}>
              <Sparkles className="w-4 h-4 mr-1" /> Add Indian Holidays {selectedYear}
            </Button>
          )}
          {holidays.length > 0 && (
            <Button variant="outline" onClick={handleExportCSV}>
              <Download className="w-4 h-4 mr-1" /> Export CSV
            </Button>
          )}
        </div>
      </div>

      {/* Views */}
      {view === "list" ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="table-container">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Holiday</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Day</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Type</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Description</th>
                  {admin && <th className="text-left py-3 px-4 font-medium text-muted-foreground">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {holidays.map(h => {
                  const d = new Date(h.date + "T00:00:00");
                  const isPast = d < new Date(new Date().toDateString());
                  return (
                    <tr key={h.id} className={cn("border-b last:border-0 hover:bg-muted/30", isPast && "opacity-60")}>
                      <td className="py-3 px-4 font-medium">{h.name}</td>
                      <td className="py-3 px-4">{d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                      <td className="py-3 px-4 text-muted-foreground">{d.toLocaleDateString("en-IN", { weekday: "long" })}</td>
                      <td className="py-3 px-4">{getHolidayTypeBadge(h.holiday_type)}</td>
                      <td className="py-3 px-4 text-muted-foreground max-w-xs truncate">{h.description || "—"}</td>
                      {admin && (
                        <td className="py-3 px-4">
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => { setEditHoliday(h); setDialogOpen(true); }}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => handleDelete(h.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
                {holidays.length === 0 && <EmptyState asTableRow colSpan={admin ? 6 : 5} title="No holidays found" />}
              </tbody>
            </table>
          </div>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col lg:flex-row gap-6">
          <div className="bg-card rounded-xl border p-4 flex-1 flex justify-center">
            <Calendar
              mode="multiple"
              selected={holidayDates}
              month={new Date(selectedYear, new Date().getMonth())}
              className={cn("p-3 pointer-events-auto")}
              modifiers={{ holiday: holidayDates }}
              modifiersClassNames={{ holiday: "bg-primary text-primary-foreground rounded-md" }}
            />
          </div>
          <div className="w-full lg:w-80 space-y-2">
            <h3 className="font-semibold text-lg mb-3">Upcoming Holidays</h3>
            {holidays.filter(h => new Date(h.date) >= new Date()).slice(0, 10).map(h => (
              <div key={h.id} className="p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{h.name}</span>
                  {getHolidayTypeBadge(h.holiday_type)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(h.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}
                </p>
              </div>
            ))}
            {holidays.filter(h => new Date(h.date) >= new Date()).length === 0 && (
              <p className="text-sm text-muted-foreground">No upcoming holidays</p>
            )}
          </div>
        </motion.div>
      )}

      <HolidayDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        holiday={editHoliday}
      />
    </ErrorBoundary>
  );
}
