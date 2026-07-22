import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import SearchForm from "@/components/SearchForm";
import ResultsTable from "@/components/ResultsTable";
import ScrapeProgress from "@/components/ScrapeProgress";
import OutreachSection from "@/components/outreach/OutreachSection";
import { computeLeadScore } from "@/components/LeadScore";
import { Download, Inbox, RotateCcw, AlertCircle } from "lucide-react";

const friendlyError = (apifyError) => {
  if (!apifyError) return "The search didn't complete. Please try again.";
  if (/LOCATION NOT FOUND/i.test(apifyError)) {
    return "We couldn't find that location. Please check the city name or ZIP code spelling and try again.";
  }
  return apifyError;
};

export default function LeadFinder() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [prospects, setProspects] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [query, setQuery] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const handleSearch = async ({ niche, city, state }) => {
    setLoading(true);
    setProspects([]);
    setSavedIds(new Set());
    setQuery({ niche, city, state });
    setError(null);
    setProgress(0);
    try {
      const res = await base44.functions.invoke("startScrape", { niche, city, state });
      if (res.data.error) {
        const msg = friendlyError(res.data.error);
        setError(msg);
        toast({ title: "Search failed", description: msg, variant: "destructive" });
        setLoading(false);
        return;
      }
      const scrapeRunId = res.data.scrapeRun.id;
      let done = false;
      let attempts = 0;
      while (!done && attempts < 60) {
        attempts++;
        setProgress(attempts);
        await new Promise((r) => setTimeout(r, 5000));
        const poll = await base44.functions.invoke("checkAndImportRun", { scrapeRunId });
        if (poll.data.imported) {
          const found = (poll.data.prospects || []).slice().sort((a, b) => computeLeadScore(b).total - computeLeadScore(a).total);
          setProspects(found);
          toast({ title: "Search complete", description: `${poll.data.count} businesses found, ranked by lead score.` });
          done = true;
        } else if (poll.data.failed) {
          const msg = friendlyError(poll.data.apifyError);
          setError(msg);
          toast({ title: "Search failed", description: msg, variant: "destructive" });
          done = true;
        }
      }
      if (!done) {
        toast({ title: "Still running", description: "Results are still processing — check back shortly." });
      }
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
    setLoading(false);
  };

  const toggleQualified = async (p) => {
    await base44.entities.Prospect.update(p.id, { qualified: !p.qualified });
    setProspects((ps) => ps.map((x) => (x.id === p.id ? { ...x, qualified: !x.qualified } : x)));
  };

  const saveToCrm = async (p) => {
    await base44.entities.Prospect.update(p.id, {
      crm_status: "New Lead",
      stage_id: "new",
      date_added: new Date().toISOString(),
      notes: "",
    });
    setSavedIds((s) => new Set(s).add(p.id));
    toast({ title: "Saved to CRM", description: `${p.business_name} is now a New Lead.` });
  };

  const exportCsv = () => {
    const headers = ["Business Name", "Website", "Phone", "Email", "Address", "Rating", "Niche", "Qualified"];
    const rows = prospects.map((p) => [
      p.business_name, p.website, p.phone, p.email, p.address,
      p.google_rating, p.niche, p.qualified ? "Yes" : "No",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${query?.niche || "leads"}_${query?.city || ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold">Lead Finder</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Discover businesses by niche and location. Save the best ones straight to your CRM.
        </p>
      </div>
      <OutreachSection />
      <SearchForm onSearch={handleSearch} loading={loading} />

      {loading && (
        <ScrapeProgress attempts={progress} />
      )}

      {!loading && error && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="w-10 h-10 text-rose-400 mb-3" />
          <p className="text-sm font-medium text-foreground mb-1">Search failed</p>
          <p className="text-sm text-muted-foreground max-w-md mb-4">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSearch(query)}
            className="border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" />Search Again
          </Button>
        </div>
      )}

      {!loading && !error && prospects.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{prospects.length} businesses found</p>
            <Button variant="outline" size="sm" onClick={exportCsv} className="border-border">
              <Download className="w-4 h-4 mr-1.5" />Export CSV
            </Button>
          </div>
          <ResultsTable
            prospects={prospects}
            savedIds={savedIds}
            onToggleQualified={toggleQualified}
            onSaveToCrm={saveToCrm}
          />
        </div>
      )}

      {!loading && !error && prospects.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Inbox className="w-10 h-10 mb-3 opacity-50" />
          <p className="text-sm">
            {query ? "No results yet for this search." : "Search for a niche above to find leads."}
          </p>
        </div>
      )}
    </div>
  );
}