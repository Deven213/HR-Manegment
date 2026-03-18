import { useMemo, useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import { ProjectsPageSkeleton } from "@/components/shared/skeletons";
import EmptyState from "@/components/shared/EmptyState";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { usePaginatedProjects, usePaginatedTasks } from "@/hooks/useSupabaseQuery";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import type { Project, Task } from "@/types";

// ── Project Card ───────────────────────────────────────
function ProjectCard({ project }: { project: Project }) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold">{project.name}</h3>
          <p className="text-xs text-muted-foreground font-mono">{project.project_id}</p>
        </div>
        <StatusBadge status={project.status} />
      </div>
      <p className="text-sm text-muted-foreground mb-4">Client: {project.client || "—"}</p>
      <div className="space-y-2">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-medium">{project.progress}%</span>
        </div>
        <Progress value={project.progress} className="h-2" />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground mt-3 pt-3 border-t">
        <span>Start: {project.start_date || "—"}</span>
        <span>End: {project.end_date || "—"}</span>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────
export default function ProjectsPage() {
  const [projectPage, setProjectPage] = useState(1);
  const [taskPage, setTaskPage] = useState(1);
  const projectPageSize = 20;
  const taskPageSize = 20;

  const { data: projectResult, isLoading: loadingProjects } = usePaginatedProjects({ page: projectPage, pageSize: projectPageSize });
  const { data: taskResult, isLoading: loadingTasks } = usePaginatedTasks({ page: taskPage, pageSize: taskPageSize });

  const projects = projectResult?.data || [];
  const projectTotal = projectResult?.total || 0;
  const tasks = taskResult?.data || [];
  const taskTotal = taskResult?.total || 0;

  const taskColumns: Column<Task>[] = useMemo(() => [
    {
      key: "title", header: "Task",
      render: (task) => (
        <div>
          <p className="font-medium">{task.title}</p>
          <p className="text-xs text-muted-foreground">{task.description || ""}</p>
        </div>
      ),
    },
    { key: "project", header: "Project", render: (task) => <>{task.projects?.name || "—"}</> },
    { key: "assigned", header: "Assigned To", render: (task) => <>{task.employees?.name || "—"}</> },
    { key: "due", header: "Due Date", render: (task) => <>{task.due_date || "—"}</> },
    { key: "status", header: "Status", render: (task) => <StatusBadge status={task.status} variant="task" /> },
  ], []);

  if ((loadingProjects && !projectResult) || (loadingTasks && !taskResult)) return <ProjectsPageSkeleton />;

  return (
    <ErrorBoundary>
      <PageHeader title="Projects" subtitle="Track projects and tasks" />

      <Tabs defaultValue="projects">
        <TabsList className="mb-6">
          <TabsTrigger value="projects">Projects ({projectTotal})</TabsTrigger>
          <TabsTrigger value="tasks">Tasks ({taskTotal})</TabsTrigger>
        </TabsList>

        <TabsContent value="projects">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
            {projects.length === 0 && <div className="col-span-full"><EmptyState title="No projects yet" /></div>}
          </motion.div>
        </TabsContent>

        <TabsContent value="tasks">
          <DataTable
            columns={taskColumns}
            data={tasks}
            keyExtractor={(task) => task.id}
            emptyMessage="No tasks yet"
            pagination={{ page: taskPage, pageSize: taskPageSize, total: taskTotal, onPageChange: setTaskPage }}
          />
        </TabsContent>
      </Tabs>
    </ErrorBoundary>
  );
}
