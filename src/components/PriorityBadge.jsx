import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const PRIORITY_STYLES = {
  high: "bg-red-500/15 text-red-400 border-red-500/30",
  medium: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  low: "bg-slate-500/15 text-slate-300 border-slate-500/30",
};

export default function PriorityBadge({ priority }) {
  const label = priority || "medium";
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-medium capitalize px-1.5 py-0",
        PRIORITY_STYLES[label] || PRIORITY_STYLES.medium
      )}
    >
      {label}
    </Badge>
  );
}