import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import GmailDraftButton from "@/components/GmailDraftButton";

const CRM_STATUSES = ["New Lead", "Contacted", "Qualified", "Proposal Sent", "Closed Won", "Closed Lost"];
const PRIORITIES = ["low", "medium", "high"];
const AI_STATUSES = [
  { value: "not_sent", label: "Not Sent" },
  { value: "draft_ready", label: "Draft Ready" },
  { value: "sent", label: "Sent" },
];

const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function LeadDetailPanel({ lead, stages = [], open, onClose, onSave }) {
  const [form, setForm] = useState({});

  useEffect(() => {
    if (lead) {
      setForm({
        ...lead,
        notes: lead.notes || "",
        next_step: lead.next_step || "",
        lead_source: lead.lead_source || "",
        assigned_to: lead.assigned_to || "",
        company_website: lead.company_website || "",
        priority: lead.priority || "medium",
        stage_id: lead.stage_id || "new",
        ai_follow_up_status: lead.ai_follow_up_status || "not_sent",
        last_contacted_at: toLocalInput(lead.last_contacted_at),
        next_follow_up: toLocalInput(lead.next_follow_up),
      });
    }
  }, [lead]);

  if (!lead) return null;

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const stageOptions = [{ id: "new", name: "New / Unassigned", color: "#64748b" }, ...stages];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-card border-border max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground">{form.business_name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-muted-foreground text-xs">Phone</Label>
              <Input value={form.phone || ""} onChange={(e) => update("phone", e.target.value)} className="bg-background mt-1" />
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">Email</Label>
              <Input value={form.email || ""} onChange={(e) => update("email", e.target.value)} className="bg-background mt-1" />
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">Website</Label>
              <Input value={form.website || ""} onChange={(e) => update("website", e.target.value)} className="bg-background mt-1" />
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">Company Website</Label>
              <Input value={form.company_website || ""} onChange={(e) => update("company_website", e.target.value)} className="bg-background mt-1" />
            </div>
          </div>
          <div>
            <Label className="text-muted-foreground text-xs">Address</Label>
            <Input value={form.address || ""} onChange={(e) => update("address", e.target.value)} className="bg-background mt-1" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-muted-foreground text-xs">Pipeline Stage</Label>
              <Select value={form.stage_id || "new"} onValueChange={(v) => update("stage_id", v)}>
                <SelectTrigger className="bg-background mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {stageOptions.map((s) => (
                    <SelectItem key={s.id || "new"} value={s.id || "new"}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">Priority</Label>
              <Select value={form.priority || "medium"} onValueChange={(v) => update("priority", v)}>
                <SelectTrigger className="bg-background mt-1 capitalize"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">CRM Status</Label>
              <Select value={form.crm_status || ""} onValueChange={(v) => update("crm_status", v)}>
                <SelectTrigger className="bg-background mt-1"><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {CRM_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">AI Follow-Up</Label>
              <Select value={form.ai_follow_up_status || "not_sent"} onValueChange={(v) => update("ai_follow_up_status", v)}>
                <SelectTrigger className="bg-background mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AI_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-muted-foreground text-xs">Lead Source</Label>
              <Input value={form.lead_source || ""} onChange={(e) => update("lead_source", e.target.value)} className="bg-background mt-1" placeholder="e.g. Lead Finder" />
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">Assigned To</Label>
              <Input value={form.assigned_to || ""} onChange={(e) => update("assigned_to", e.target.value)} className="bg-background mt-1" placeholder="Owner / rep" />
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">Last Contacted</Label>
              <Input type="datetime-local" value={form.last_contacted_at || ""} onChange={(e) => update("last_contacted_at", e.target.value)} className="bg-background mt-1" />
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">Next Follow-Up</Label>
              <Input type="datetime-local" value={form.next_follow_up || ""} onChange={(e) => update("next_follow_up", e.target.value)} className="bg-background mt-1" />
            </div>
          </div>

          <div>
            <Label className="text-muted-foreground text-xs">Next Step</Label>
            <Input value={form.next_step || ""} onChange={(e) => update("next_step", e.target.value)} className="bg-background mt-1" placeholder="What's the next action?" />
          </div>

          <div>
            <Label className="text-muted-foreground text-xs">Notes</Label>
            <Textarea
              value={form.notes || ""}
              onChange={(e) => update("notes", e.target.value)}
              rows={4}
              className="bg-background mt-1"
              placeholder="Add outreach notes…"
            />
          </div>

          <GmailDraftButton prospect={form} />

          <Button onClick={() => onSave(form)} className="w-full bg-primary hover:bg-primary/90">
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}