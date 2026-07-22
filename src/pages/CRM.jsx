import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import StageManager from "@/components/StageManager";
import LeadDetailPanel from "@/components/LeadDetailPanel";
import PriorityBadge from "@/components/PriorityBadge";
import { Download, Phone, Mail, Settings2, Inbox, CalendarClock, CheckCircle2, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

const fmtDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const AI_STATUS_LABEL = {
  not_sent: "Not Sent",
  draft_ready: "Draft Ready",
  sent: "Sent",
};
const AI_STATUS_STYLE = {
  not_sent: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  draft_ready: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  sent: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

export default function CRM() {
  const { toast } = useToast();
  const [leads, setLeads] = useState([]);
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [nicheFilter, setNicheFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [stageManagerOpen, setStageManagerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const loadStages = async () => {
    try {
      const all = await base44.entities.Stage.list("order", 100);
      setStages(all.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    } catch (e) {
      toast({ title: "Error loading stages", description: e.message, variant: "destructive" });
    }
  };

  const loadLeads = async () => {
    try {
      const all = await base44.entities.Prospect.list("-date_added", 500);
      setLeads(all.filter((l) => l.crm_status || l.date_added));
    } catch (e) {
      toast({ title: "Error loading leads", description: e.message, variant: "destructive" });
    }
  };

  const load = async () => {
    setLoading(true);
    await Promise.all([loadStages(), loadLeads()]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const niches = [...new Set(leads.map((l) => l.niche).filter(Boolean))];

  const filtered = leads.filter((l) => {
    if (nicheFilter !== "all" && l.niche !== nicheFilter) return false;
    if (priorityFilter !== "all" && (l.priority || "medium") !== priorityFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!l.business_name?.toLowerCase().includes(q) && !l.city?.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  // Build pipeline columns: "New / Unassigned" first, then stages ordered.
  const stageLookup = new Map(stages.map((s) => [s.id, s]));
  const columns = [
    { id: "new", name: "New / Unassigned", color: "#64748b" },
    ...stages.map((s) => ({ id: s.id, name: s.name, color: s.color })),
  ];

  const grouped = columns.map((col) => ({
    ...col,
    items: filtered
      .filter((l) => (l.stage_id || "new") === col.id)
      .sort((a, b) => (PRIORITY_RANK[a.priority || "medium"] - PRIORITY_RANK[b.priority || "medium"]) || 0),
  }));

  const moveStage = async (lead, stageId) => {
    const target = stageId || "new";
    setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, stage_id: target } : l)));
    try {
      await base44.entities.Prospect.update(lead.id, { stage_id: target });
    } catch (e) {
      toast({ title: "Couldn't move lead", description: e.message, variant: "destructive" });
      loadLeads();
    }
  };

  const openLead = (l) => { setEditing(l); setPanelOpen(true); };

  const saveLead = async (form) => {
    const payload = {
      crm_status: form.crm_status,
      stage_id: form.stage_id || "new",
      notes: form.notes,
      phone: form.phone,
      email: form.email,
      website: form.website,
      address: form.address,
      priority: form.priority || "medium",
      next_step: form.next_step,
      next_follow_up: form.next_follow_up ? new Date(form.next_follow_up).toISOString() : null,
      last_contacted_at: form.last_contacted_at ? new Date(form.last_contacted_at).toISOString() : null,
      lead_source: form.lead_source,
      assigned_to: form.assigned_to,
      company_website: form.company_website,
      ai_follow_up_status: form.ai_follow_up_status || "not_sent",
    };
    try {
      await base44.entities.Prospect.update(form.id, payload);
      setPanelOpen(false);
      toast({ title: "Lead updated" });
      loadLeads();
    } catch (e) {
      toast({ title: "Error saving lead", description: e.message, variant: "destructive" });
    }
  };

  const exportCsv = () => {
    const headers = [
      "Business Name", "Phone", "Email", "Website", "Company Website", "Address",
      "Rating", "Niche", "Stage", "CRM Status", "Priority", "Assigned To",
      "Lead Source", "Next Step", "Next Follow-Up", "Last Contacted", "AI Follow-Up", "Date Added", "Notes",
    ];
    const rows = filtered.map((l) => {
      const stageName = stageLookup.get(l.stage_id)?.name || (l.stage_id === "new" || !l.stage_id ? "New / Unassigned" : l.stage_id);
      return [
        l.business_name, l.phone, l.email, l.website, l.company_website, l.address,
        l.google_rating, l.niche, stageName, l.crm_status, l.priority || "medium",
        l.assigned_to, l.lead_source, l.next_step,
        l.next_follow_up ? new Date(l.next_follow_up).toLocaleString() : "",
        l.last_contacted_at ? new Date(l.last_contacted_at).toLocaleString() : "",
        AI_STATUS_LABEL[l.ai_follow_up_status] || "Not Sent",
        l.date_added ? new Date(l.date_added).toLocaleDateString() : "",
        l.notes,
      ];
    });
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "harbor_crm_leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold">CRM Pipeline</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {leads.length} lead{leads.length !== 1 ? "s" : ""} · {stages.length} stage{stages.length !== 1 ? "s" : ""}.
            Move prospects through your pipeline from discovery to closed client.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button variant="outline" size="sm" onClick={() => setStageManagerOpen(true)} className="border-border">
            <Settings2 className="w-4 h-4 mr-1.5" />Manage Stages
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv} className="border-border">
            <Download className="w-4 h-4 mr-1.5" />Export CSV
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Search by name or city…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-card flex-1"
        />
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="bg-card sm:w-40"><SelectValue placeholder="Priority" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select value={nicheFilter} onValueChange={setNicheFilter}>
          <SelectTrigger className="bg-card sm:w-40"><SelectValue placeholder="Niche" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Niches</SelectItem>
            {niches.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="py-20 text-center text-muted-foreground text-sm">Loading pipeline…</div>
      ) : stages.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Inbox className="w-10 h-10 mb-3 text-muted-foreground opacity-60" />
          <p className="text-sm font-medium text-foreground mb-1">No pipeline stages yet</p>
          <p className="text-sm text-muted-foreground max-w-md mb-4">
            Create your sales stages (e.g. Discovery, Contacted, Qualified, Proposal, Closed) to start moving prospects through your pipeline.
          </p>
          <Button onClick={() => setStageManagerOpen(true)} className="bg-primary hover:bg-primary/90">
            <Settings2 className="w-4 h-4 mr-1.5" />Create Stages
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto pb-4 -mx-2 px-2">
          <div className="flex gap-4 min-w-max">
            {grouped.map((col) => (
              <div key={col.id} className="w-72 shrink-0">
                <div className="flex items-center justify-between mb-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col.color }} />
                    <span className="font-medium text-sm">{col.name}</span>
                  </div>
                  <span className="text-xs text-muted-foreground bg-muted/60 rounded-full px-2 py-0.5">{col.items.length}</span>
                </div>
                <div className="space-y-2 min-h-[60px]">
                  {col.items.length === 0 && (
                    <div className="text-xs text-muted-foreground/60 text-center py-6 border border-dashed border-border/60 rounded-lg">
                      Drop leads here
                    </div>
                  )}
                  {col.items.map((l) => (
                    <div
                      key={l.id}
                      onClick={() => openLead(l)}
                      className="bg-card border border-border rounded-lg p-3 cursor-pointer hover:border-primary/50 hover:shadow-md transition-all space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-medium text-sm truncate">{l.business_name}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {l.niche}{l.city ? ` · ${l.city}` : ""}
                          </div>
                        </div>
                        <PriorityBadge priority={l.priority || "medium"} />
                      </div>

                      {(l.phone || l.email) && (
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          {l.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{l.phone}</span>}
                          {l.email && <span className="flex items-center gap-1 text-primary truncate"><Mail className="w-3 h-3" />{l.email}</span>}
                        </div>
                      )}

                      {l.next_step && (
                        <div className="text-xs text-foreground/90 flex items-start gap-1.5">
                          <Pencil className="w-3 h-3 mt-0.5 text-muted-foreground shrink-0" />
                          <span className="line-clamp-2">{l.next_step}</span>
                        </div>
                      )}
                      {l.next_follow_up && (
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <CalendarClock className="w-3 h-3" />Follow up {fmtDate(l.next_follow_up)}
                        </div>
                      )}
                      {l.last_contacted_at && (
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400/70" />Contacted {fmtDate(l.last_contacted_at)}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className={cn("text-[10px] px-1.5 py-0.5 rounded border font-medium", AI_STATUS_STYLE[l.ai_follow_up_status || "not_sent"])}>
                          {AI_STATUS_LABEL[l.ai_follow_up_status || "not_sent"]}
                        </span>
                        <div onClick={(e) => e.stopPropagation()}>
                          <Select value={l.stage_id || "new"} onValueChange={(v) => moveStage(l, v)}>
                            <SelectTrigger className="h-7 w-[120px] text-xs bg-background/60 border-border/70">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {columns.map((c) => (
                                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <StageManager
        open={stageManagerOpen}
        stages={stages}
        onClose={() => setStageManagerOpen(false)}
        onChange={load}
      />
      <LeadDetailPanel
        lead={editing}
        stages={stages}
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        onSave={saveLead}
      />
    </div>
  );
}