import { useEffect, useState } from "react";
import { Loader2, Search, MapPin, Mail, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STAGES = [
  { at: 0, label: "Starting scraper…", Icon: Loader2, spin: true },
  { at: 2, label: "Searching Google Maps…", Icon: Search, spin: true },
  { at: 6, label: "Extracting business details…", Icon: MapPin, spin: false },
  { at: 14, label: "Finding contact info & emails…", Icon: Mail, spin: false },
  { at: 22, label: "Finalizing your results…", Icon: CheckCircle2, spin: false },
];

export default function ScrapeProgress({ attempts, maxAttempts = 60 }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const stage = [...STAGES].reverse().find((s) => attempts >= s.at) || STAGES[0];
  const pct = Math.min(95, Math.round((attempts / maxAttempts) * 100));
  const mm = String(Math.floor(elapsed / 60));
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex-shrink-0 w-9 h-9 rounded-full bg-primary/15 text-primary flex items-center justify-center">
            <stage.Icon className={cn("w-5 h-5", stage.spin && "animate-spin")} />
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">{stage.label}</p>
            <p className="text-xs text-muted-foreground">This usually takes 1–2 minutes.</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{pct}%</span>
            <span>{mm}:{ss} elapsed</span>
          </div>
        </div>
      </div>
    </div>
  );
}