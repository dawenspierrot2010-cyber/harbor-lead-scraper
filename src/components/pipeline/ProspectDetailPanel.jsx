import { useEffect, useState } from "react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Mail, MessageSquare, PhoneCall, NotebookPen, MapPin, Phone, Globe, Save, X } from "lucide-react";

const PRIORITIES = ["low", "medium", "high"];

const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function ProspectDetailPanel({ lead, stages = [], open, onClose, onSaved }) {
  const { toast } = useToast();
  const [form, setForm] = useState({});

  useEffect(() => {
    if (lead) {
      setForm({
        ...lead,
        notes: lead.notes || "",
        next_step: lead.next_step || "",
        priority: lead.priority || "medium",
        stage_id: lead.stage_id || (stages[0]?.id ?? "new"),
        last_contacted_at: toLocalInput(lead.last_contacted_at),
        next_follow_up: toLocalInput(lead.next_follow_up),
      });
    }
  }, [lead, stages]);

  if (!lead) return null;

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const quickAction = (label) =>
    toast({ title: label, description: "Placeholder — backend logic not wired yet." });

  const save = () => {
    const payload = {
      stage_id: form.stage_id || stages[0]?.id || "new",
      priority: form.priority || "medium",
      last_contacted_at: form.last_contacted_at ? new Date(form.last_contacted_at).toISOString() : null,
      next_follow_up: form.next_follow_up ? new Date(form.next_follow_up).toISOString() : null,
      next_step: form.next_step,
      notes: form.notes,
    };
    onSaved(lead.id, payload);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="bg-white text-slate-900 border-slate-200 sm:max-w-md w-full overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-slate-900 text-lg">{form.business_name}</SheetTitle>
          <SheetDescription className="sr-only">Edit lead details</SheetDescription>
        </SheetHeader>

        <div className="space-y-5 mt-4">
          {/* Read-only */}
          <div className="space-y-2 bg-slate-50 rounded-xl border border-slate-200 p-3">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Details</div>
            {form.address && (
              <div className="flex items-start gap-2 text-sm text-slate-700">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <span>{form.address}</span>
              </div>
            )}
            {form.phone && (
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{form.phone}</span>
              </div>
            )}
            {form.email && (
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">{form.email}</span>
              </div>
            )}
            {form.website && (
              <a
                href={form.website.startsWith("http") ? form.website : `https://${form.website}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
              >
                <Globe className="w-4 h-4 shrink-0" />
                <span className="truncate">{form.website}</span>
              </a>
            )}
          </div>

          {/* Quick Actions */}
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Quick Actions</div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => quickAction("Generate AI Email")} className="border-slate-200 justify-start">
                <Mail className="w-4 h-4 mr-2 text-blue-600" />AI Email
              </Button>
              <Button variant="outline" size="sm" onClick={() => quickAction("Generate AI Text Message")} className="border-slate-200 justify-start">
                <MessageSquare className="w-4 h-4 mr-2 text-emerald-600" />AI Text
              </Button>
              <Button variant="outline" size="sm" onClick={() => quickAction("Log Phone Call")} className="border-slate-200 justify-start">
                <PhoneCall className="w-4 h-4 mr-2 text-amber-600" />Log Call
              </Button>
              <Button variant="outline" size="sm" onClick={() => quickAction("Add Note")} className="border-slate-200 justify-start">
                <NotebookPen className="w-4 h-4 mr-2 text-violet-600" />Add Note
              </Button>
            </div>
          </div>

          {/* Editable */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-slate-500">Stage</Label>
              <Select value={form.stage_id || stages[0]?.id || "new"} onValueChange={(v) => update("stage_id", v)}>
                <SelectTrigger className="bg-white mt-1 border-slate-200"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {stages.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-slate-500">Priority</Label>
              <Select value={form.priority || "medium"} onValueChange={(v) => update("priority", v)}>
                <SelectTrigger className="bg-white mt-1 border-slate-200 capitalize"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-slate-500">Last Contacted</Label>
              <Input type="datetime-local" value={form.last_contacted_at || ""} onChange={(e) => update("last_contacted_at", e.target.value)} className="bg-white mt-1 border-slate-200" />
            </div>
            <div>
              <Label className="text-xs text-slate-500">Next Follow-up</Label>
              <Input type="datetime-local" value={form.next_follow_up || ""} onChange={(e) => update("next_follow_up", e.target.value)} className="bg-white mt-1 border-slate-200" />
            </div>
          </div>

          <div>
            <Label className="text-xs text-slate-500">Next Step</Label>
            <Input value={form.next_step || ""} onChange={(e) => update("next_step", e.target.value)} placeholder="What's the next action?" className="bg-white mt-1 border-slate-200" />
          </div>

          <div>
            <Label className="text-xs text-slate-500">Notes</Label>
            <Textarea value={form.notes || ""} onChange={(e) => update("notes", e.target.value)} rows={4} placeholder="Add outreach notes…" className="bg-white mt-1 border-slate-200" />
          </div>
        </div>

        <SheetFooter className="mt-6 flex-row gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1 border-slate-200">
            <X className="w-4 h-4 mr-1.5" />Cancel
          </Button>
          <Button onClick={save} className="flex-1 bg-blue-600 hover:bg-blue-700">
            <Save className="w-4 h-4 mr-1.5" />Save
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}