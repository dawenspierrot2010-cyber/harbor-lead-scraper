import { useEffect, useState, useMemo } from "react";
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCorners } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import PipelineMetrics from "@/components/pipeline/PipelineMetrics";
import StageColumn from "@/components/pipeline/StageColumn";
import ProspectDetailPanel from "@/components/pipeline/ProspectDetailPanel";
import { Settings2, Columns3, Loader2, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

export default function Pipeline() {
  const { toast } = useToast();
  const [leads, setLeads] = useState([]);
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [active, setActive] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [stageList, leadList] = await Promise.all([
        base44.entities.Stage.list("order", 100),
        base44.entities.Prospect.list("-date_added", 500),
      ]);
      const orderedStages = stageList.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      setStages(orderedStages);
      setLeads(leadList);
      if (orderedStages.length === 0) {
        setError("No pipeline stages found. Create stages in the CRM to use the Pipeline board.");
      }
    } catch (e) {
      setError(e.message || "Failed to load pipeline");
      toast({ title: "Error loading pipeline", description: e.message, variant: "destructive" });
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const firstStageId = stages[0]?.id;

  const effectiveStageId = (lead) => {
    if (!lead.stage_id || !stages.some((s) => s.id === lead.stage_id)) return firstStageId;
    return lead.stage_id;
  };

  const grouped = useMemo(() => {
    return stages.map((stage) => ({
      stage,
      items: leads
        .filter((l) => effectiveStageId(l) === stage.id)
        .sort((a, b) => (PRIORITY_RANK[a.priority || "medium"] - PRIORITY_RANK[b.priority || "medium"]) || 0),
    }));
  }, [stages, leads, firstStageId]);

  const onDragEnd = async (event) => {
    const { active, over } = event;
    if (!over) return;
    const lead = leads.find((l) => l.id === active.id);
    if (!lead) return;

    let targetStageId;
    const stage = stages.find((s) => s.id === over.id);
    if (stage) {
      targetStageId = over.id;
    } else {
      const overLead = leads.find((l) => l.id === over.id);
      targetStageId = overLead ? effectiveStageId(overLead) : effectiveStageId(lead);
    }

    const currentStageId = effectiveStageId(lead);
    if (!targetStageId || targetStageId === currentStageId) return;

    // Optimistic update for instant feel
    setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, stage_id: targetStageId } : l)));
    const stageName = stages.find((s) => s.id === targetStageId)?.name;
    toast({ title: `Moved ${lead.business_name} → ${stageName}` });

    try {
      await base44.entities.Prospect.update(lead.id, { stage_id: targetStageId });
    } catch (e) {
      toast({ title: "Move failed", description: e.message, variant: "destructive" });
      setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, stage_id: lead.stage_id } : l)));
    }
  };

  const onSaved = async (id, payload) => {
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, ...payload } : l)));
    setActive(null);
    toast({ title: "Lead Updated" });
    try {
      await base44.entities.Prospect.update(id, payload);
    } catch (e) {
      toast({ title: "Error updating lead", description: e.message, variant: "destructive" });
      load();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Columns3 className="w-6 h-6 text-blue-400" />Pipeline
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage every Harbor Digital lead from discovery to closed client.
          </p>
        </div>
        <Link to="/crm" className="text-sm text-primary hover:underline inline-flex items-center gap-1.5">
          <Settings2 className="w-4 h-4" />Manage Stages
        </Link>
      </div>

      <PipelineMetrics leads={leads} />

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mb-2" />
          <p className="text-sm">Loading pipeline…</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="w-10 h-10 text-amber-400 mb-3" />
          <p className="text-sm font-medium mb-1">No stages yet</p>
          <p className="text-sm text-muted-foreground max-w-md mb-4">{error}</p>
          <Link to="/crm" className="text-sm text-primary hover:underline">Go to CRM to create stages →</Link>
        </div>
      ) : (
        <div className="bg-slate-100 rounded-xl p-4 sm:p-5 border border-slate-200">
          <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={(e) => setActive(e.active.id)} onDragEnd={onDragEnd} onDragCancel={() => setActive(null)}>
            <div className="overflow-x-auto pb-3">
              <div className="flex gap-4 min-w-max items-start">
                {grouped.map(({ stage, items }) => (
                  <StageColumn key={stage.id} stage={stage} prospects={items} onOpenCard={setActive} />
                ))}
              </div>
            </div>
          </DndContext>
        </div>
      )}

      <ProspectDetailPanel
        lead={active ? leads.find((l) => l.id === active) : null}
        stages={stages}
        open={!!active}
        onClose={() => setActive(null)}
        onSaved={onSaved}
      />
    </div>
  );
}