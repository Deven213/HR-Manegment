import { Skeleton } from "@/components/ui/skeleton";

// ── Shimmer wrapper ────────────────────────────────────
function ShimmerBlock({ className = "" }: { className?: string }) {
  return <Skeleton className={`shimmer ${className}`} />;
}

// ── Stat Cards Skeleton ────────────────────────────────
export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="stat-card">
          <div className="flex items-start justify-between">
            <div className="space-y-2 flex-1">
              <ShimmerBlock className="h-4 w-24" />
              <ShimmerBlock className="h-8 w-20" />
              <ShimmerBlock className="h-3 w-16" />
            </div>
            <ShimmerBlock className="h-10 w-10 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Table Skeleton ─────────────────────────────────────
export function TableSkeleton({ columns = 6, rows = 8 }: { columns?: number; rows?: number }) {
  return (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              {Array.from({ length: columns }).map((_, i) => (
                <th key={i} className="py-3 px-4 text-left">
                  <ShimmerBlock className="h-4 w-20" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, row) => (
              <tr key={row} className="border-b last:border-0">
                {Array.from({ length: columns }).map((_, col) => (
                  <td key={col} className="py-3 px-4">
                    {col === 0 ? (
                      <div className="flex items-center gap-3">
                        <ShimmerBlock className="h-8 w-8 rounded-full flex-shrink-0" />
                        <div className="space-y-1.5">
                          <ShimmerBlock className="h-4 w-28" />
                          <ShimmerBlock className="h-3 w-36" />
                        </div>
                      </div>
                    ) : (
                      <ShimmerBlock className={`h-4 ${col === columns - 1 ? "w-16" : "w-20"}`} />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Card Grid Skeleton ─────────────────────────────────
export function CardGridSkeleton({ count = 6, cols = 3 }: { count?: number; cols?: number }) {
  const gridClass = cols === 2
    ? "grid grid-cols-1 md:grid-cols-2 gap-4"
    : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4";

  return (
    <div className={gridClass}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="stat-card">
          <div className="flex items-start gap-3 mb-4">
            <ShimmerBlock className="h-10 w-10 rounded-lg flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <ShimmerBlock className="h-4 w-3/4" />
              <ShimmerBlock className="h-3 w-1/2" />
            </div>
          </div>
          <div className="space-y-2 pt-3 border-t">
            <ShimmerBlock className="h-3 w-full" />
            <ShimmerBlock className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Dashboard Skeleton ─────────────────────────────────
export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <StatCardsSkeleton count={4} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="stat-card">
          <ShimmerBlock className="h-5 w-40 mb-4" />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <ShimmerBlock className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <ShimmerBlock className="h-4 w-3/4" />
                  <ShimmerBlock className="h-3 w-1/2" />
                </div>
                <ShimmerBlock className="h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="stat-card">
          <ShimmerBlock className="h-5 w-40 mb-4" />
          <ShimmerBlock className="h-[200px] w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

// ── Page Header Skeleton ───────────────────────────────
export function PageHeaderSkeleton() {
  return (
    <div className="mb-8 space-y-2">
      <ShimmerBlock className="h-7 w-48" />
      <ShimmerBlock className="h-4 w-72" />
    </div>
  );
}

// ── Filter Bar Skeleton ────────────────────────────────
export function FilterBarSkeleton() {
  return (
    <div className="flex flex-wrap gap-3 mb-6">
      <ShimmerBlock className="h-10 w-64 rounded-md" />
      <ShimmerBlock className="h-10 w-[180px] rounded-md" />
      <ShimmerBlock className="h-10 w-[140px] rounded-md" />
    </div>
  );
}

// ── Full Page Skeletons (composed) ─────────────────────
export function EmployeesPageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton />
      <FilterBarSkeleton />
      <TableSkeleton columns={7} rows={8} />
    </div>
  );
}

export function LeavePageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton />
      <div className="flex gap-2 mb-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <ShimmerBlock key={i} className="h-9 w-24 rounded-md" />
        ))}
      </div>
      <TableSkeleton columns={7} rows={6} />
    </div>
  );
}

export function PayrollPageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton />
      <StatCardsSkeleton count={4} />
      <TableSkeleton columns={8} rows={8} />
    </div>
  );
}

export function AssetsPageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton />
      <StatCardsSkeleton count={4} />
      <FilterBarSkeleton />
      <CardGridSkeleton count={6} cols={3} />
    </div>
  );
}

export function DocumentsPageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton />
      <FilterBarSkeleton />
      <CardGridSkeleton count={6} cols={3} />
    </div>
  );
}

export function ProjectsPageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton />
      <div className="flex gap-2 mb-6">
        <ShimmerBlock className="h-9 w-24 rounded-md" />
        <ShimmerBlock className="h-9 w-24 rounded-md" />
      </div>
      <CardGridSkeleton count={4} cols={2} />
    </div>
  );
}

export function ReportsPageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="stat-card">
          <ShimmerBlock className="h-5 w-48 mb-4" />
          <ShimmerBlock className="h-[280px] w-full rounded-lg" />
        </div>
        <div className="stat-card">
          <ShimmerBlock className="h-5 w-40 mb-4" />
          <ShimmerBlock className="h-[280px] w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
