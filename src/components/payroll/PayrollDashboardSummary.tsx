import { useMemo } from "react";
import StatCard from "@/components/shared/StatCard";
import { usePayrollSummary } from "@/hooks/usePayrollExtended";
import { DollarSign, TrendingUp, Users, AlertTriangle, CheckCircle, XCircle, Clock } from "lucide-react";

interface Props {
  month?: string;
}

export default function PayrollDashboardSummary({ month }: Props) {
  const { data: summary, isLoading } = usePayrollSummary(month);

  if (isLoading || !summary) return null;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Payroll Overview</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Salary"
          value={`$${Number(summary.total_salary || 0).toLocaleString()}`}
          icon={DollarSign}
          color="primary"
          delay={0}
        />
        <StatCard
          title="Total Paid"
          value={`$${Number(summary.total_paid || 0).toLocaleString()}`}
          subtitle={`${summary.paid_records || 0} employees`}
          icon={CheckCircle}
          color="success"
          delay={0.05}
        />
        <StatCard
          title="Pending Payment"
          value={`$${Number(summary.total_pending || 0).toLocaleString()}`}
          subtitle={`${summary.pending_records || 0} pending`}
          icon={Clock}
          color="warning"
          delay={0.1}
        />
        <StatCard
          title="Transactions"
          value={`${summary.txn_pending_count || 0} active`}
          subtitle={`${summary.txn_failed_count || 0} failed`}
          icon={TrendingUp}
          color="info"
          delay={0.15}
        />
      </div>
    </div>
  );
}
