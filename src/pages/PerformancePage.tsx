import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { performanceService, EmployeePerformance } from "@/services/performanceService";
import { reviewService } from "@/services/performanceReviewService";
import PageHeader from "@/components/shared/PageHeader";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import SearchInput from "@/components/shared/SearchInput";
import { toast } from "sonner";
import { Target, TrendingUp, CheckCircle, Clock, Calculator, FileText, Plus, BarChart3, Users, ClipboardList, Settings, LayoutTemplate } from "lucide-react";
import { isHROrAdmin } from "@/types";
import { motion } from "framer-motion";

// New performance review components
import { ReviewCycleManager } from "@/components/performance/ReviewCycleManager";
import { ReviewList, ExportButton } from "@/components/performance/ReviewList";
import { PerformanceDashboard } from "@/components/performance/PerformanceDashboard";
import { ReviewTemplateManager } from "@/components/performance/ReviewTemplateManager";

function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 60) return "text-warning";
  if (score >= 40) return "text-orange-500";
  return "text-destructive";
}

function getScoreLabel(score: number): string {
  if (score >= 90) return "Exceptional";
  if (score >= 80) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 60) return "Satisfactory";
  if (score >= 40) return "Needs Improvement";
  return "Unsatisfactory";
}

function getProgressBarColor(score: number): string {
  if (score >= 80) return "bg-success";
  if (score >= 60) return "bg-warning";
  if (score >= 40) return "bg-orange-500";
  return "bg-destructive";
}

function EmployeeProgressCard({ perf, onViewGoals }: { perf: EmployeePerformance; onViewGoals: (id: string) => void }) {
  const initials = perf.employee.name.split(" ").map(n => n[0]).join("").slice(0, 2);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <div>
                  <h4 className="font-semibold text-sm truncate">{perf.employee.name}</h4>
                  <p className="text-xs text-muted-foreground">{perf.employee.departments?.name || "—"} · {perf.employee.employee_id}</p>
                </div>
                <div className="text-right">
                  <p className={`text-2xl font-bold ${getScoreColor(perf.overallScore)}`}>{perf.overallScore}%</p>
                  <Badge variant="outline" className="text-[10px]">{getScoreLabel(perf.overallScore)}</Badge>
                </div>
              </div>

              <div className="mt-3 mb-4">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Overall Performance</span>
                  <span>{perf.overallScore}%</span>
                </div>
                <div className="h-3 w-full bg-secondary rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(perf.overallScore)}`}
                    style={{ width: `${perf.overallScore}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-3">
                <div className="text-center p-2 rounded-lg bg-muted/50">
                  <Target className="w-4 h-4 mx-auto mb-1 text-primary" />
                  <p className="text-xs text-muted-foreground">Goals</p>
                  <p className="text-sm font-bold">{perf.goalProgress}%</p>
                  <p className="text-[10px] text-muted-foreground">{perf.completedGoals}/{perf.totalGoals}</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-muted/50">
                  <CheckCircle className="w-4 h-4 mx-auto mb-1 text-success" />
                  <p className="text-xs text-muted-foreground">Tasks</p>
                  <p className="text-sm font-bold">{perf.taskRate}%</p>
                  <p className="text-[10px] text-muted-foreground">{perf.doneTasks}/{perf.totalTasks}</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-muted/50">
                  <Clock className="w-4 h-4 mx-auto mb-1 text-info" />
                  <p className="text-xs text-muted-foreground">Attendance</p>
                  <p className="text-sm font-bold">{perf.attendanceRate}%</p>
                </div>
              </div>

              <div className="space-y-2">
                {[
                  { label: "Goal Completion", value: perf.goalProgress },
                  { label: "Task Completion", value: perf.taskRate },
                  { label: "Attendance", value: perf.attendanceRate },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="flex justify-between text-[11px] text-muted-foreground mb-0.5">
                      <span>{item.label}</span>
                      <span>{item.value}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(item.value)}`}
                        style={{ width: `${item.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={() => onViewGoals(perf.employee.id)}>
                View Goals
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function AddGoalDialog({
  open,
  onOpenChange,
  employees,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: { id: string; name: string }[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    employee_id: "",
    title: "",
    description: "",
    category: "task",
    target_value: "100",
    weight: "1",
    due_date: "",
  });

  const createMutation = useMutation({
    mutationFn: (goal: any) => performanceService.createGoal(goal),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["performance"] });
      onOpenChange(false);
      toast.success("Goal created");
      setForm({ employee_id: "", title: "", description: "", category: "task", target_value: "100", weight: "1", due_date: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Employee Goal</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Employee</Label>
            <Select value={form.employee_id} onValueChange={(v) => setForm({ ...form, employee_id: v })}>
              <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
              <SelectContent>
                {employees.map((e) => (
                  <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="task">Task</SelectItem>
                  <SelectItem value="kpi">KPI</SelectItem>
                  <SelectItem value="skill">Skill</SelectItem>
                  <SelectItem value="project">Project</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Weight</Label>
              <Input type="number" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} min="1" max="10" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Target Value</Label>
              <Input type="number" value={form.target_value} onChange={(e) => setForm({ ...form, target_value: e.target.value })} />
            </div>
            <div>
              <Label>Due Date</Label>
              <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={() => createMutation.mutate({
              ...form,
              target_value: parseInt(form.target_value),
              weight: parseInt(form.weight),
              due_date: form.due_date || null,
            })}
            disabled={!form.employee_id || !form.title || createMutation.isPending}
          >
            {createMutation.isPending ? "Creating..." : "Create Goal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function GoalsView({ employeeId, onBack }: { employeeId: string; onBack: () => void }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isAdmin = isHROrAdmin(user?.role);
  const currentYear = new Date().getFullYear();

  const { data, isLoading } = useQuery({
    queryKey: ["performance-goals", employeeId],
    queryFn: () => performanceService.getGoals(employeeId, currentYear),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: any }) => performanceService.updateGoal(id, updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["performance"] });
      qc.invalidateQueries({ queryKey: ["performance-goals"] });
      toast.success("Goal updated");
    },
  });

  const goals = data?.data || [];

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">← Back to Overview</Button>
      {isLoading ? (
        <LoadingSpinner />
      ) : goals.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">No goals set for this year</p>
      ) : (
        <div className="space-y-3">
          {goals.map((goal: any) => (
            <Card key={goal.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-semibold text-sm">{goal.title}</h4>
                    <p className="text-xs text-muted-foreground">{goal.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">{goal.category}</Badge>
                    <Badge variant={goal.status === "completed" ? "default" : "secondary"} className="capitalize">{goal.status}</Badge>
                  </div>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Progress: {goal.current_value} / {goal.target_value}</span>
                  <span>Weight: {goal.weight}</span>
                </div>
                <Progress value={Math.min(100, (goal.current_value / goal.target_value) * 100)} className="h-2" />
                {isAdmin && (
                  <div className="flex items-center gap-2 mt-3">
                    <Input
                      type="number"
                      className="w-24 h-8 text-sm"
                      placeholder="Value"
                      min={0}
                      max={goal.target_value}
                      defaultValue={goal.current_value}
                      onBlur={(e) => {
                        const val = parseInt(e.target.value);
                        if (!isNaN(val) && val !== goal.current_value) {
                          updateMutation.mutate({
                            id: goal.id,
                            updates: {
                              current_value: val,
                              status: val >= goal.target_value ? "completed" : "in_progress",
                            },
                          });
                        }
                      }}
                    />
                    <span className="text-xs text-muted-foreground">Update progress</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AppraisalReport() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const qc = useQueryClient();

  const { data: report = [], isLoading } = useQuery({
    queryKey: ["appraisal-report", year],
    queryFn: () => performanceService.getAppraisalReport(year),
  });

  const calculateMutation = useMutation({
    mutationFn: () => performanceService.calculatePerformance(year),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["appraisal-report"] });
      qc.invalidateQueries({ queryKey: ["performance"] });
      toast.success(data.message);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <Select value={String(year)} onValueChange={(v) => setYear(parseInt(v))}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => calculateMutation.mutate()} disabled={calculateMutation.isPending}>
          <Calculator className="w-4 h-4 mr-2" />
          {calculateMutation.isPending ? "Calculating..." : "Calculate All Scores"}
        </Button>
      </div>

      {isLoading ? (
        <LoadingSpinner />
      ) : report.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">No performance data. Click "Calculate All Scores" to generate.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Employee</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Department</th>
                <th className="text-center py-3 px-4 text-muted-foreground font-medium">Goals</th>
                <th className="text-center py-3 px-4 text-muted-foreground font-medium">Tasks</th>
                <th className="text-center py-3 px-4 text-muted-foreground font-medium">Attendance</th>
                <th className="text-center py-3 px-4 text-muted-foreground font-medium">Overall</th>
                <th className="text-center py-3 px-4 text-muted-foreground font-medium">Rating</th>
              </tr>
            </thead>
            <tbody>
              {report.map((r: any) => (
                <tr key={r.id} className="border-b last:border-0 hover:bg-muted/50">
                  <td className="py-3 px-4 font-medium">{r.employees?.name || "—"}</td>
                  <td className="py-3 px-4 text-muted-foreground">{r.employees?.departments?.name || "—"}</td>
                  <td className="py-3 px-4 text-center">{r.goal_completion_rate}%</td>
                  <td className="py-3 px-4 text-center">{r.task_completion_rate}%</td>
                  <td className="py-3 px-4 text-center">{r.attendance_rate}%</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`font-bold ${getScoreColor(r.overall_score)}`}>{r.overall_score}%</span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Badge variant="outline">{getScoreLabel(r.overall_score)}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function PerformancePage() {
  const { user } = useAuth();
  const isAdmin = isHROrAdmin(user?.role);
  const isManager = user?.role === "manager";
  const isEmployee = user?.role === "employee";
  const currentYear = new Date().getFullYear();
  const [search, setSearch] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState<string | undefined>();

  const { data: cycles = [] } = useQuery({
    queryKey: ["review-cycles"],
    queryFn: reviewService.getCycles,
  });

  const { data: performanceData = [], isLoading } = useQuery({
    queryKey: ["performance", currentYear],
    queryFn: () => performanceService.getDashboard(currentYear),
  });

  const filtered = performanceData.filter((p) =>
    p.employee.name.toLowerCase().includes(search.toLowerCase())
  );

  const avgScore = performanceData.length > 0
    ? Math.round(performanceData.reduce((s, p) => s + p.overallScore, 0) / performanceData.length)
    : 0;

  const employees = performanceData.map((p) => ({ id: p.employee.id, name: p.employee.name }));

  if (selectedEmployee) {
    return (
      <ErrorBoundary>
        <PageHeader title="Performance" subtitle="Employee goal details" />
        <GoalsView employeeId={selectedEmployee} onBack={() => setSelectedEmployee(null)} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <PageHeader
        title="Performance & Reviews"
        subtitle={`Performance management and structured reviews for ${currentYear}`}
        action={isAdmin ? {
          label: "Add Goal",
          icon: Plus,
          onClick: () => setShowAddGoal(true),
        } : undefined}
      />

      <Tabs defaultValue={isEmployee ? "my-reviews" : "overview"}>
        <div className="flex items-center justify-between mb-4">
          <TabsList className="flex-wrap">
            <TabsTrigger value="overview"><BarChart3 className="w-4 h-4 mr-1" /> Overview</TabsTrigger>
            {isEmployee && <TabsTrigger value="my-reviews"><ClipboardList className="w-4 h-4 mr-1" /> My Reviews</TabsTrigger>}
            {(isManager || isAdmin) && <TabsTrigger value="team-reviews"><Users className="w-4 h-4 mr-1" /> {isAdmin ? "All Reviews" : "Team Reviews"}</TabsTrigger>}
            {isAdmin && <TabsTrigger value="appraisal"><FileText className="w-4 h-4 mr-1" /> Appraisal</TabsTrigger>}
            {isAdmin && <TabsTrigger value="cycles"><Settings className="w-4 h-4 mr-1" /> Cycles</TabsTrigger>}
            {isAdmin && <TabsTrigger value="templates"><LayoutTemplate className="w-4 h-4 mr-1" /> Templates</TabsTrigger>}
          </TabsList>

          {/* Cycle filter */}
          {cycles.length > 0 && (
            <Select value={selectedCycleId || "all"} onValueChange={(v) => setSelectedCycleId(v === "all" ? undefined : v)}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Cycles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cycles</SelectItem>
                {cycles.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Overview Tab - Combined Dashboard + Progress */}
        <TabsContent value="overview" className="mt-0">
          <PerformanceDashboard cycleId={selectedCycleId} />

          {/* Employee Progress Cards */}
          {isAdmin && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 mt-6">
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Employees Tracked</p>
                    <p className="text-xl font-bold">{performanceData.length}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Avg Performance</p>
                    <p className={`text-xl font-bold ${getScoreColor(avgScore)}`}>{avgScore}%</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                    <Target className="w-5 h-5 text-warning" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Goals</p>
                    <p className="text-xl font-bold">{performanceData.reduce((s, p) => s + p.totalGoals, 0)}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-info" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">High Performers</p>
                    <p className="text-xl font-bold">{performanceData.filter((p) => p.overallScore >= 80).length}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="mb-4">
            <SearchInput value={search} onChange={setSearch} placeholder="Search employees..." />
          </div>

          {isLoading ? (
            <LoadingSpinner />
          ) : filtered.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No performance data found</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((perf) => (
                <EmployeeProgressCard
                  key={perf.employee.id}
                  perf={perf}
                  onViewGoals={setSelectedEmployee}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Appraisal Report Tab */}
        {isAdmin && (
          <TabsContent value="appraisal" className="mt-0">
            <AppraisalReport />
          </TabsContent>
        )}

        {/* Review Cycles Management Tab */}
        {isAdmin && (
          <TabsContent value="cycles" className="mt-0">
            <ReviewCycleManager />
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="templates" className="mt-0">
            <ReviewTemplateManager />
          </TabsContent>
        )}
      </Tabs>

      <AddGoalDialog
        open={showAddGoal}
        onOpenChange={setShowAddGoal}
        employees={employees}
      />
    </ErrorBoundary>
  );
}
