import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Loader2 } from "lucide-react";

const DEFAULT_COLOR = "#3b82f6";

export default function StageManager({ open, stages, onClose, onChange }) {
  const { toast } = useToast();
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setRows(
        stages
          .slice()
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((s) => ({ id: s.id, name: s.name, order: s.order ?? 0, color: s.color || DEFAULT_COLOR, _deleted: false }))
      );
    }
  }, [open, stages]);

  const updateRow = (i, patch) =>
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const addRow = () =>
    setRows((rs) => [
      ...rs,
      { id: "", name: "", order: rs.length, color: DEFAULT_COLOR, _deleted: false, _new: true },
    ]);

  const removeRow = (i) =>
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, _deleted: true } : r)));

  const save = async () => {
    setSaving(true);
    try {
      const visible = rows.filter((r) => !r._deleted);
      for (const r of visible) {
        if (!r.name?.trim()) {
          toast({ title: "Each stage needs a name", variant: "destructive" });
          setSaving(false);
          return;
        }
        if (r.order === "" || r.order === null || Number.isNaN(Number(r.order))) {
          toast({ title: "Each stage needs an order number", variant: "destructive" });
          setSaving(false);
          return;
        }
      }
      for (const r of rows) {
        if (r._deleted && r.id) {
          await base44.entities.Stage.delete(r.id);
        } else if (!r._deleted && r._new && r.name?.trim()) {
          await base44.entities.Stage.create({
            name: r.name.trim(),
            order: Number(r.order),
            color: r.color || DEFAULT_COLOR,
          });
        } else if (!r._deleted && r.id) {
          await base44.entities.Stage.update(r.id, {
            name: r.name.trim(),
            order: Number(r.order),
            color: r.color || DEFAULT_COLOR,
          });
        }
      }
      toast({ title: "Stages saved" });
      onChange();
      onClose();
    } catch (e) {
      toast({ title: "Error saving stages", description: e.message, variant: "destructive" });
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-card border-border max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-foreground">Manage Pipeline Stages</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
          {rows.filter((r) => !r._deleted).length === 0 && (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No stages yet. Add the stages of your sales pipeline (e.g. Discovery, Contacted, Qualified, Proposal, Closed).
            </p>
          )}
          {rows.map((r, i) =>
            r._deleted ? null : (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="color"
                  value={r.color}
                  onChange={(e) => updateRow(i, { color: e.target.value })}
                  className="w-8 h-9 rounded-md bg-transparent border border-border cursor-pointer p-0.5"
                  title="Stage color"
                />
                <Input
                  value={r.name}
                  onChange={(e) => updateRow(i, { name: e.target.value })}
                  placeholder="Stage name"
                  className="bg-background flex-1"
                />
                <Input
                  type="number"
                  value={r.order}
                  onChange={(e) => updateRow(i, { order: e.target.value })}
                  className="bg-background w-20"
                  title="Display order"
                />
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => removeRow(i)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            )
          )}
        </div>
        <Button variant="outline" size="sm" onClick={addRow} className="w-full border-dashed">
          <Plus className="w-4 h-4 mr-1.5" />Add Stage
        </Button>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving} className="bg-primary hover:bg-primary/90">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Stages"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}