import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Phone, Globe, CalendarClock, AlertCircle, GripVertical } from "lucide-react";

const PRIORITY_DOT = {
  high: "bg-rose-500",
  medium: "bg-amber-400",
  low: "bg-slate-300",
};
const PRIORITY_LABEL = { high: "High", medium: "Medium", low: "Low" };

export default function ProspectCard({ prospect, onOpen }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: prospect.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const priority = prospect.priority || "medium";
  const overdue = prospect.next_follow_up && new Date(prospect.next_follow_up) < new Date();

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(prospect)}
      className="group bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-blue-300 transition-all duration-200 cursor-grab active:cursor-grabbing p-3.5 space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold text-slate-900 text-sm leading-snug truncate">{prospect.business_name}</div>
          {prospect.niche && <div className="text-xs text-slate-500 truncate">{prospect.niche}</div>}
        </div>
        <GripVertical className="w-4 h-4 text-slate-300 group-hover:text-slate-400 shrink-0 mt-0.5" />
      </div>

      {(prospect.city || prospect.state) && (
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <span>{[prospect.city, prospect.state].filter(Boolean).join(", ")}</span>
        </div>
      )}

      <div className="flex items-center gap-3 text-xs">
        {prospect.phone && (
          <span className="flex items-center gap-1 text-slate-600">
            <Phone className="w-3 h-3" />{prospect.phone}
          </span>
        )}
        {prospect.website && (
          <a
            href={prospect.website.startsWith("http") ? prospect.website : `https://${prospect.website}`}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1 text-blue-600 hover:text-blue-700"
            title={prospect.website}
          >
            <Globe className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <span className={`w-2.5 h-2.5 rounded-full ${PRIORITY_DOT[priority]}`} />
          {PRIORITY_LABEL[priority]}
        </span>
        {prospect.next_follow_up && (
          <span className={`flex items-center gap-1 text-xs ${overdue ? "text-rose-600 font-medium" : "text-slate-500"}`}>
            {overdue ? <AlertCircle className="w-3 h-3" /> : <CalendarClock className="w-3 h-3" />}
            {new Date(prospect.next_follow_up).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </span>
        )}
      </div>
    </div>
  );
}