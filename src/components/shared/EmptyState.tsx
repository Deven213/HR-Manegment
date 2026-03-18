import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title?: string;
  description?: string;
  colSpan?: number;
  asTableRow?: boolean;
}

export default function EmptyState({
  icon: Icon = Inbox,
  title = "No data found",
  description,
  colSpan,
  asTableRow = false,
}: EmptyStateProps) {
  const content = (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
        <Icon className="w-6 h-6 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
    </div>
  );

  if (asTableRow) {
    return (
      <tr>
        <td colSpan={colSpan} className="py-0">
          {content}
        </td>
      </tr>
    );
  }

  return content;
}
