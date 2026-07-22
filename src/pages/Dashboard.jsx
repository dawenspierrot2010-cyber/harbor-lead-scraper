import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import PipelineMetrics from "@/components/pipeline/PipelineMetrics";
import { LayoutDashboard, ArrowRight, Star, Phone, Mail } from "lucide-react";

export default function Dashboard() {
  const { toast } = useToast();
  const [leads, setLeads] = useState([]);
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, l] = await Promise.all([
          base44.entities.Stage.list("order", 100),
          base44.entities.Prospect.list("-date_added", 500),
        ]);
        setStages(s.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        setLeads(l);
      } catch (e) {
        toast({ title: "Error loading dashboard", description: e.message, variant: "destructive" });
      }
      setLoading(false);
    })();
  }, []);

  const firstStageId = stages[0]?.id;
  const effStage = (lead) =>
    !lead.stage_id || !stages.some((s) => s.id === lead.stage_id) ? firstStageId : lead.stage_id;

  const recent = leads.slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold flex items-center gap-2">
          <LayoutDashboard className="w-6 h-6 text-blue-400" />Dashboard
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Your Harbor Digital sales overview at a glance.
        </p>
      </div>

      <PipelineMetrics leads={leads} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Leads by Stage</h2>
            <Link to="/pipeline" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
              View Pipeline <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {stages.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No stages yet. Create them in the CRM.</p>
          ) : (
            <div className="space-y-3">
              {stages.map((s) => {
                const count = leads.filter((l) => effStage(l) === s.id).length;
                const pct = leads.length ? Math.round((count / leads.length) * 100) : 0;
                return (
                  <div key={s.id} className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color || "#3b82f6" }} />
                    <span className="text-sm text-muted-foreground w-32 truncate">{s.name}</span>
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: s.color || "#3b82f6" }} />
                    </div>
                    <span className="text-sm font-medium w-8 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Recent Leads</h2>
            <Link to="/crm" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
              CRM <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {loading ? (
            <p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>
          ) : recent.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No leads yet.</p>
          ) : (
            <div className="space-y-2">
              {recent.map((l) => (
                <Link key={l.id} to="/pipeline" className="block rounded-lg p-2 hover:bg-accent/40 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">{l.business_name}</span>
                    {l.google_rating ? (
                      <span className="flex items-center gap-1 text-xs text-amber-400 shrink-0">
                        <Star className="w-3 h-3" />{Number(l.google_rating).toFixed(1)}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                    {l.niche && <span className="truncate">{l.niche}</span>}
                    {l.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{l.phone}</span>}
                    {l.email && <span className="flex items-center gap-1 text-primary"><Mail className="w-3 h-3" /></span>}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}