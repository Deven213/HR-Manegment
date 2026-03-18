import { useSkills } from "@/hooks/useLMS";
import { Badge } from "@/components/ui/badge";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { Zap } from "lucide-react";
import { TableSkeleton } from "@/components/shared/skeletons";
import type { EmployeeSkill } from "@/services/lmsService";

const PROFICIENCY_COLORS: Record<string, string> = {
  beginner: "bg-info/10 text-info",
  intermediate: "bg-success/10 text-success",
  advanced: "bg-primary/10 text-primary",
  expert: "bg-warning/10 text-warning",
};

export default function SkillsTab({ employeeId }: { employeeId?: string }) {
  const params: Record<string, string> = {};
  if (employeeId) params.employee_id = employeeId;

  const { data, isLoading } = useSkills(params);

  const columns: Column<EmployeeSkill>[] = [
    {
      key: "skill_name",
      header: "Skill",
      render: (row) => (
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-primary" />
          <span className="font-medium">{row.skill_name.replace("_", " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}</span>
        </div>
      ),
    },
    {
      key: "proficiency_level",
      header: "Proficiency",
      render: (row) => (
        <Badge variant="secondary" className={PROFICIENCY_COLORS[row.proficiency_level] || ""}>
          {row.proficiency_level}
        </Badge>
      ),
    },
    {
      key: "course",
      header: "Acquired From",
      render: (row) => row.courses?.title || "—",
    },
    {
      key: "acquired_at",
      header: "Acquired Date",
      render: (row) => new Date(row.acquired_at).toLocaleDateString(),
    },
  ];

  if (isLoading) return <TableSkeleton />;

  return (
    <div>
      {data?.data.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Zap className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No skills acquired yet. Complete courses to build your skill profile.</p>
        </div>
      ) : (
        <DataTable columns={columns} data={data?.data || []} keyExtractor={(r) => r.id} />
      )}
    </div>
  );
}
