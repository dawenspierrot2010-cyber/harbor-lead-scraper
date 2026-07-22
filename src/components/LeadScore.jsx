import { cn } from "@/lib/utils";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { TrendingUp, Check, X, Star, Globe, Mail, Phone, MapPin, ShieldCheck } from "lucide-react";

const validEmail = (e) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

// Deterministic 0–100 lead score.
export function computeLeadScore(p) {
  const rating = Number(p.google_rating) || 0;
  const hasWebsite = !!p.website;
  const httpsSite = hasWebsite && /^https:\/\//i.test(p.website);
  const hasEmail = validEmail(p.email);
  const hasPhone = !!p.phone;
  const hasAddress = !!p.address && p.address.split(",").length >= 2;

  const ratingPts = Math.round((rating / 5) * 30);
  const websitePts = hasWebsite ? 25 : 0;
  const emailPts = hasEmail ? 25 : 0;
  // Professional online presence (20 pts total)
  const phonePts = hasPhone ? 5 : 0;
  const httpsPts = httpsSite ? 5 : 0;
  const addressPts = hasAddress ? 5 : 0;
  const topRatedPts = rating >= 4.5 ? 5 : 0;
  const presencePts = phonePts + httpsPts + addressPts + topRatedPts;

  const total = Math.min(100, Math.max(0, ratingPts + websitePts + emailPts + presencePts));
  return {
    total,
    ratingPts, websitePts, emailPts, presencePts,
    rating, hasWebsite, httpsSite, hasEmail, hasPhone, hasAddress, topRatedPts,
    phonePts, httpsPts, addressPts,
  };
}

const tier = (s) => (s >= 90 ? "excellent" : s >= 70 ? "good" : "weak");

const TIER_STYLES = {
  excellent: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  good: "bg-amber-500/15 text-amber-400 border-amber-500/40",
  weak: "bg-rose-500/15 text-rose-400 border-rose-500/40",
};

const TIER_LABEL = { excellent: "Excellent", good: "Good", weak: "Weak" };

function Factor({ icon: Icon, ok, label, value }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className={cn("flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center", ok ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400")}>
        {ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
      </span>
      <span className="text-xs text-muted-foreground flex-1 flex items-center gap-1.5">
        {Icon && <Icon className="w-3 h-3" />}
        {label}
      </span>
      <span className="text-xs font-medium text-foreground">+{value}</span>
    </li>
  );
}

export default function LeadScore({ prospect }) {
  const s = computeLeadScore(prospect);
  const t = tier(s.total);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs font-semibold transition-colors hover:brightness-125",
            TIER_STYLES[t]
          )}
          title="Click to see why this score was given"
        >
          <TrendingUp className="w-3 h-3" />
          {s.total}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-4" side="top">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">AI Lead Score</span>
            <span className={cn("text-xs font-bold px-2 py-0.5 rounded-full border", TIER_STYLES[t])}>
              {s.total} · {TIER_LABEL[t]}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            This score helps you prioritize outreach. Higher scores indicate businesses more likely to engage.
          </p>
          <ul className="space-y-1.5 pt-1">
            <Factor icon={Star} ok={s.rating >= 4} label={`Google rating (${s.rating.toFixed(1)}/5)`} value={s.ratingPts} />
            <Factor icon={Globe} ok={s.hasWebsite} label="Website available" value={s.websitePts} />
            <Factor icon={Mail} ok={s.hasEmail} label="Business email found" value={s.emailPts} />
            <Factor icon={Phone} ok={s.hasPhone} label="Phone number listed" value={s.phonePts} />
            <Factor icon={ShieldCheck} ok={s.httpsSite} label="Secure (HTTPS) website" value={s.httpsPts} />
            <Factor icon={MapPin} ok={s.hasAddress} label="Complete address" value={s.addressPts} />
            <Factor icon={Star} ok={s.topRatedPts > 0} label="Top-rated (4.5+)" value={s.topRatedPts} />
          </ul>
          <div className="pt-2 border-t border-border text-[11px] text-muted-foreground">
            {TIER_LABEL[t]} lead — {t === "excellent" ? "reach out first." : t === "good" ? "worth contacting soon." : "may need more qualification."}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}