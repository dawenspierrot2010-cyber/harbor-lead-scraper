import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES = {
  "New Lead": "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Contacted: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  Qualified: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  "Proposal Sent": "bg-purple-500/15 text-purple-400 border-purple-500/30",
  "Closed Won": "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  "Closed Lost": "bg-red-500/15 text-red-400 border-red-500/30",
};

export default function StatusBadge({ status }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-medium",
        STATUS_STYLES[status] || "bg-muted text-muted-foreground border-border"
      )}
    >
      {status || "—"}
    </Badge>
  );
}