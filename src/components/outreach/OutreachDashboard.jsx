import { Phone, Mail, MessageSquare, CalendarCheck, Minus, Plus, PhoneCall, TrendingUp, Trophy } from "lucide-react";
import { OUTREACH_METRICS, RATE_DEFS } from "@/hooks/useDailyOutreach";

const ICONS = {
  calls_made: Phone,
  emails_sent: Mail,
  conversations: MessageSquare,
  meetings_booked: CalendarCheck,
  clients_closed: Trophy,
};

function MetricRow({ metric, value, onInc, onDec, onSet }) {
  const Icon = ICONS[metric.key] || PhoneCall;
  const pct = metric.goal ? Math.min(100, Math.round((value / metric.goal) * 100)) : null;

  return (
    <div className="flex items-center gap-3 py-2.5">
      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">{metric.label}</span>
          <span className="text-sm font-semibold text-foreground tabular-nums">
            {value}
            {metric.goal ? <span className="text-muted-foreground font-normal"> / {metric.goal}</span> : null}
          </span>
        </div>
        {metric.goal ? (
          <div className="mt-1.5 h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={() => onDec(metric.key)}
          className="w-7 h-7 rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center transition-colors"
          aria-label={`Decrease ${metric.label}`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onInc(metric.key, 1)}
          className="w-7 h-7 rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center transition-colors"
          aria-label={`Increase ${metric.label}`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function OutreachDashboard({ date, current, updateMetric, setMetric }) {
  const todayLabel = new Date(date + "T00:00:00").toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });

  // Split metrics into the two logical sections while sharing one tracker.
  const goals = OUTREACH_METRICS.filter((m) => m.key === "calls_made" || m.key === "emails_sent");
  const results = OUTREACH_METRICS.filter((m) => m.key === "conversations" || m.key === "meetings_booked" || m.key === "clients_closed");

  // Data-driven rate calculation — adding a new KPI rate only requires a new
  // entry in RATE_DEFS (see useDailyOutreach.js), no dashboard changes.
  const metrics = current || {};
  const rateFor = (def) => {
    const denom = metrics[def.denominator] || 0;
    return denom > 0 ? (((metrics[def.numerator] || 0) / denom) * 100).toFixed(1) : "0.0";
  };

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 p-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-700 flex items-center justify-center shadow-md shadow-blue-600/20">
            <PhoneCall className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-base font-display font-bold">Outreach Dashboard</h2>
            <p className="text-xs text-muted-foreground">{todayLabel}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border">
        {/* Daily Activity (Today's Goals) */}
        <div className="p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Daily Activity</h3>
          <div className="divide-y divide-border">
            {goals.map((m) => (
              <MetricRow
                key={m.key}
                metric={m}
                value={current[m.key] || 0}
                onInc={updateMetric}
                onDec={(k) => updateMetric(k, -1)}
                onSet={setMetric}
              />
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Results</h3>
          <div className="divide-y divide-border">
            {results.map((m) => (
              <MetricRow
                key={m.key}
                metric={m}
                value={current[m.key] || 0}
                onInc={updateMetric}
                onDec={(k) => updateMetric(k, -1)}
                onSet={setMetric}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Performance */}
      <div className="px-5 py-4 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-3">
        {RATE_DEFS.map((def) => (
          <div key={def.label} className="flex items-center gap-2">
            <TrendingUp className={`w-4 h-4 ${def.color} shrink-0`} />
            <div>
              <div className="text-xs text-muted-foreground">{def.label}</div>
              <div className="text-sm font-semibold text-foreground">{rateFor(def)}%</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}