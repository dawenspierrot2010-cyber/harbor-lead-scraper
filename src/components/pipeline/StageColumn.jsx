import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { cn } from "@/lib/utils";
import ProspectCard from "@/components/pipeline/ProspectCard";

export default function StageColumn({ stage, prospects, onOpenCard }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });

  return (
    <div className="w-72 shrink-0 flex flex-col">
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: stage.color || "#3b82f6" }} />
          <span className="font-semibold text-slate-800 text-sm">{stage.name}</span>
        </div>
        <span className="text-xs font-medium text-slate-500 bg-slate-200/70 rounded-full px-2 py-0.5">{prospects.length}</span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "flex-1 space-y-2.5 min-h-[120px] rounded-xl p-2 transition-colors",
          isOver ? "bg-blue-100/70 ring-2 ring-blue-300" : "bg-slate-200/40"
        )}
      >
        <SortableContext items={prospects.map((p) => p.id)} strategy={verticalListSortingStrategy}>
          {prospects.map((p) => (
            <ProspectCard key={p.id} prospect={p} onOpen={onOpenCard} />
          ))}
        </SortableContext>
        {prospects.length === 0 && (
          <div className="text-xs text-slate-400 text-center py-8">No leads</div>
        )}
      </div>
    </div>
  );
}