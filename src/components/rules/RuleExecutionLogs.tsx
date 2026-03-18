import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ruleService, RuleExecutionLog } from "@/services/ruleService";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, CheckCircle2, XCircle, Clock } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export function RuleExecutionLogs() {
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const { data, isLoading } = useQuery({
    queryKey: ["rule-logs", page],
    queryFn: () => ruleService.getLogs(page, pageSize),
  });

  const logs = data?.data || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  if (isLoading) return <LoadingSpinner size="lg" />;

  if (logs.length === 0) {
    return <EmptyState icon={Clock} title="No execution logs" description="Logs will appear here after rules are executed" />;
  }

  return (
    <div className="space-y-3">
      {logs.map((log) => (
        <Collapsible key={log.id}>
          <Card>
            <CardContent className="p-4">
              <CollapsibleTrigger className="w-full text-left">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {log.status === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    ) : (
                      <XCircle className="w-4 h-4 text-destructive" />
                    )}
                    <div>
                      <p className="font-medium text-sm">{log.rule_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(log.executed_at), "MMM d, yyyy h:mm a")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{log.trigger_type}</Badge>
                    <Badge variant="secondary">{log.affected_employees} affected</Badge>
                  </div>
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-3 pt-3 border-t">
                {log.details && log.details.length > 0 ? (
                  <ul className="text-xs space-y-1 text-muted-foreground max-h-40 overflow-y-auto">
                    {log.details.map((d, i) => (
                      <li key={i}>• {d}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">No details recorded</p>
                )}
                {log.error_message && (
                  <p className="text-xs text-destructive mt-2">Error: {log.error_message}</p>
                )}
              </CollapsibleContent>
            </CardContent>
          </Card>
        </Collapsible>
      ))}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
          <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
