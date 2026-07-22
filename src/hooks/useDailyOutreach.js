import { useState, useCallback, useEffect } from "react";

// ---------------------------------------------------------------------------
// Outreach Dashboard — daily activity tracker
// Local persistence via localStorage (JSON). Structure is designed so a future
// "Weekly Activity" section can sum totals from `history` by date range.
//
// Stored shape:
// {
//   "current_date": "YYYY-MM-DD",
//   "history": { "YYYY-MM-DD": { calls_made, emails_sent, conversations, meetings_booked }, ... }
// }
// ---------------------------------------------------------------------------

const STORAGE_KEY = "harbor_outreach_activity";

// Single source of truth for metric definitions. Add new KPIs here later
// (e.g. clients_closed) and the hook + UI will pick them up automatically.
export const OUTREACH_METRICS = [
  { key: "calls_made", label: "Calls Made", goal: 100 },
  { key: "emails_sent", label: "Emails Sent", goal: 20 },
  { key: "conversations", label: "Conversations", goal: null },
  { key: "meetings_booked", label: "Meetings Booked", goal: null },
  { key: "clients_closed", label: "Clients Closed", goal: null },
];

// Rate definitions drive the Performance section. Add new KPI rates here
// (e.g. Revenue Generated ÷ Clients Closed) without touching the dashboard.
export const RATE_DEFS = [
  { label: "Conversation Rate", numerator: "conversations", denominator: "calls_made", color: "text-emerald-400" },
  { label: "Meeting Rate", numerator: "meetings_booked", denominator: "calls_made", color: "text-sky-400" },
  { label: "Close Rate", numerator: "clients_closed", denominator: "meetings_booked", color: "text-violet-400" },
];

export const WEEKLY_CALLS_GOAL = 700;

// Returns the 7 date keys (YYYY-MM-DD) of the current calendar week (Mon–Sun).
// Weekly totals are derived from the stored daily history, so they reset
// automatically when a new week begins.
export function getCurrentWeekDates(ref = new Date()) {
  const d = new Date(ref);
  const day = (d.getDay() + 6) % 7; // make Monday = 0
  const monday = new Date(d);
  monday.setDate(d.getDate() - day);
  monday.setHours(0, 0, 0, 0);
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const wd = new Date(monday);
    wd.setDate(monday.getDate() + i);
    dates.push(wd.toISOString().slice(0, 10));
  }
  return dates;
}

const todayKey = () => new Date().toISOString().slice(0, 10);

const blankDay = () =>
  OUTREACH_METRICS.reduce((acc, m) => ({ ...acc, [m.key]: 0 }), {});

const loadStored = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore corrupt JSON, rebuild below */
  }
  return null;
};

const persist = (date, history) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ current_date: date, history }));
  } catch {
    /* storage unavailable; keep in-memory only */
  }
};

// Returns today's entry, resetting to zeros on a new calendar day while
// preserving all previous days in `history` for future weekly aggregation.
const resolveState = () => {
  const stored = loadStored();
  const today = todayKey();
  const history = stored?.history && typeof stored.history === "object" ? { ...stored.history } : {};

  // New day (or first run): start today fresh, keep history intact.
  if (stored?.current_date !== today || !history[today]) {
    history[today] = blankDay();
  }

  persist(today, history);
  return { date: today, current: history[today], history };
};

export function useDailyOutreach() {
  const [state, setState] = useState(resolveState);

  // Re-check the date when the tab regains focus so a day rollover while the
  // app was open is handled automatically without a manual reload.
  useEffect(() => {
    const onFocus = () => {
      const today = todayKey();
      setState((prev) => {
        if (prev.date === today && prev.current) return prev;
        const history = { ...prev.history };
        if (!history[today]) history[today] = blankDay();
        persist(today, history);
        return { date: today, current: history[today], history };
      });
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const updateMetric = useCallback((key, delta) => {
    setState((prev) => {
      const today = todayKey();
      const history = { ...prev.history };
      const entry = history[today] ? { ...history[today] } : blankDay();
      entry[key] = Math.max(0, (entry[key] || 0) + delta);
      history[today] = entry;
      persist(today, history);
      return { date: today, current: entry, history };
    });
  }, []);

  const setMetric = useCallback((key, value) => {
    setState((prev) => {
      const today = todayKey();
      const history = { ...prev.history };
      const entry = history[today] ? { ...history[today] } : blankDay();
      entry[key] = Math.max(0, Number(value) || 0);
      history[today] = entry;
      persist(today, history);
      return { date: today, current: entry, history };
    });
  }, []);

  return { date: state.date, current: state.current, history: state.history, updateMetric, setMetric };
}