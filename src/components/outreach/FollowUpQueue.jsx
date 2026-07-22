import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { CalendarClock, Bell } from "lucide-react";

const todayKey = () => new Date().toISOString().slice(0, 10);
const dayKey = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : null);

// Structured so reminders can later be sourced from the CRM / scheduler
// by swapping the fetch below without touching the rendering layer.
export default function FollowUpQueue() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await base44.entities.Prospect.list("-next_follow_up", 200);
        if (!active) return;
        const today = todayKey();
        setItems(list.filter((p) => dayKey(p.next_follow_up) === today));
      } catch {
        /* keep empty state */
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm p-5">
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Bell className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h2 className="text-base font-display font-bold">Today's Follow-ups</h2>
          <p className="text-xs text-muted-foreground">
            {items.length > 0 ? `${items.length} scheduled` : "Nothing on the calendar"}
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground py-3">Loading follow-ups…</p>
      ) : items.length === 0 ? (
        <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
          <CalendarClock className="w-4 h-4 opacity-60" />
          No follow-ups scheduled today.
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((p) => (
            <li key={p.id}>
              <Link
                to="/pipeline"
                className="flex items-center justify-between gap-3 py-2.5 hover:bg-accent/40 -mx-2 px-2 rounded-md transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{p.business_name}</div>
                  {p.niche && <div className="text-xs text-muted-foreground truncate">{p.niche}</div>}
                </div>
                {p.next_follow_up && (
                  <span className="text-xs text-muted-foreground shrink-0">
                    {new Date(p.next_follow_up).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}