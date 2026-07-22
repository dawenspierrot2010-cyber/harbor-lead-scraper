import { Users, Sparkles, CalendarClock, Flame } from "lucide-react";

const isToday = (iso) => {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
};

const CARD = [
  { key: "total", label: "Total Leads", icon: Users, accent: "text-blue-600 bg-blue-50" },
  { key: "new", label: "New Leads", icon: Sparkles, accent: "text-emerald-600 bg-emerald-50" },
  { key: "followups", label: "Follow-ups Due Today", icon: CalendarClock, accent: "text-amber-600 bg-amber-50" },
  { key: "high", label: "High Priority", icon: Flame, accent: "text-rose-600 bg-rose-50" },
];

export default function PipelineMetrics({ leads }) {
  const stats = {
    total: leads.length,
    new: leads.filter((l) => l.crm_status === "New Lead").length,
    followups: leads.filter((l) => isToday(l.next_follow_up)).length,
    high: leads.filter((l) => l.priority === "high").length,
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {CARD.map((c) => {
        const Icon = c.icon;
        return (
          <div key={c.key} className="bg-white rounded-xl shadow-sm border border-slate-200/70 p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${c.accent}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 leading-none">{stats[c.key]}</div>
              <div className="text-xs text-slate-500 mt-1">{c.label}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}