import { Phone, CalendarRange } from "lucide-react";
import { WEEKLY_CALLS_GOAL, getCurrentWeekDates } from "@/hooks/useDailyOutreach";

const fmt = (key) =>
  new Date(key + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function WeeklyProgress({ history = {} }) {
  const weekDates = getCurrentWeekDates();
  const weeklyCalls = weekDates.reduce((sum, d) => sum + (history[d]?.calls_made || 0), 0);
  const pctVal = WEEKLY_CALLS_GOAL ? (weeklyCalls / WEEKLY_CALLS_GOAL) * 100 : 0;
  const barPct = Math.min(100, pctVal);
  const range = `${fmt(weekDates[0])} – ${fmt(weekDates[6])}`;

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <CalendarRange className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h2 className="text-base font-display font-bold">Weekly Progress</h2>
            <p className="text-xs text-muted-foreground">{range}</p>
          </div>
        </div>
        <span className="text-sm font-semibold text-primary tabular-nums">{pctVal.toFixed(1)}%</span>
      </div>

      <div className="flex items-center gap-3">
        <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-foreground">Weekly Calls Made</span>
            <span className="text-sm font-semibold text-foreground tabular-nums">
              {weeklyCalls} / {WEEKLY_CALLS_GOAL}
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${barPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}