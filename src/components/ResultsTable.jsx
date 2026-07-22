import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Star, Save, Check, Globe, Phone, Mail, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import LeadScore, { computeLeadScore } from "@/components/LeadScore";
import GmailDraftButton from "@/components/GmailDraftButton";

export default function ResultsTable({ prospects, savedIds, onToggleQualified, onSaveToCrm }) {
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-card/80 sticky top-0">
            <tr className="text-left text-muted-foreground border-b border-border">
              <th className="px-3 py-3 font-medium w-12">Qual</th>
              <th className="px-3 py-3 font-medium w-20">Score</th>
              <th className="px-3 py-3 font-medium">Business</th>
              <th className="px-3 py-3 font-medium hidden md:table-cell">Contact</th>
              <th className="px-3 py-3 font-medium hidden lg:table-cell">Address</th>
              <th className="px-3 py-3 font-medium hidden sm:table-cell w-20">Rating</th>
              <th className="px-3 py-3 font-medium w-28">CRM</th>
            </tr>
          </thead>
          <tbody>
            {prospects.map((p, i) => {
              const isSaved = savedIds.has(p.id);
              return (
                <tr
                  key={p.id}
                  className={cn(
                    "border-b border-border/50 hover:bg-accent/30 transition-colors",
                    p.qualified && "bg-emerald-500/5",
                    i % 2 === 1 && "bg-card/20"
                  )}
                >
                  <td className="px-3 py-3">
                    <Checkbox checked={!!p.qualified} onCheckedChange={() => onToggleQualified(p)} />
                  </td>
                  <td className="px-3 py-3">
                    <LeadScore prospect={p} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-medium text-foreground">{p.business_name}</div>
                    {p.website && (
                      <a
                        href={p.website.startsWith("http") ? p.website : `https://${p.website}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary text-xs hover:underline flex items-center gap-1 mt-0.5"
                      >
                        <Globe className="w-3 h-3" />{p.website}
                      </a>
                    )}
                    <span className="text-xs text-muted-foreground">{p.niche}</span>
                  </td>
                  <td className="px-3 py-3 hidden md:table-cell text-muted-foreground">
                    {p.phone && <div className="flex items-center gap-1.5"><Phone className="w-3 h-3" />{p.phone}</div>}
                    {p.email && <div className="flex items-center gap-1.5 text-primary truncate"><Mail className="w-3 h-3 shrink-0" />{p.email}</div>}
                    <div className="mt-2"><GmailDraftButton prospect={p} compact /></div>
                  </td>
                  <td className="px-3 py-3 hidden lg:table-cell text-muted-foreground">
                    <div className="flex items-start gap-1.5"><MapPin className="w-3 h-3 mt-0.5" />{p.address || "—"}</div>
                  </td>
                  <td className="px-3 py-3 hidden sm:table-cell">
                    {p.google_rating ? (
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                        <span>{Number(p.google_rating).toFixed(1)}</span>
                      </div>
                    ) : "—"}
                  </td>
                  <td className="px-3 py-3">
                    {isSaved ? (
                      <span className="flex items-center gap-1 text-xs text-emerald-400 font-medium">
                        <Check className="w-3.5 h-3.5" />Saved
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onSaveToCrm(p)}
                        className="h-7 text-xs border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground"
                      >
                        <Save className="w-3 h-3 mr-1" />Save
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}