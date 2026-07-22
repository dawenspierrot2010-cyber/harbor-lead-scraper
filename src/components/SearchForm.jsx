import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Loader2, MapPinned } from "lucide-react";
import { cn } from "@/lib/utils";
import { suggestCity } from "@/lib/cityValidation";

const NICHES = [
  "Real Estate", "Dental", "Roofing", "HVAC", "Med Spas",
  "Law Firms", "Restaurants", "Auto Repair", "Plumbing", "Landscaping",
];

const STORAGE_KEY = "harbor_last_search";

function loadLastSearch() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

export default function SearchForm({ onSearch, loading }) {
  const last = loadLastSearch();
  const [mode, setMode] = useState(last?.mode || "city");
  const [niche, setNiche] = useState(last?.niche || "Real Estate");
  const [city, setCity] = useState(last?.city || "");
  const [state, setState] = useState(last?.state || "");
  const [zip, setZip] = useState(last?.zip || "");
  const [customNiche, setCustomNiche] = useState(last?.customNiche || "");
  const [suggestion, setSuggestion] = useState(null);
  const [zipError, setZipError] = useState(false);

  const selectedNiche = customNiche || niche;

  const persist = (data) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        mode, niche, customNiche, city, state, zip, ...data,
      }));
    } catch { /* ignore */ }
  };

  const switchMode = (m) => {
    setMode(m);
    setSuggestion(null);
    setZipError(false);
  };

  const acceptSuggestion = () => {
    setCity(suggestion);
    setSuggestion(null);
    persist({ city: suggestion });
    onSearch({ niche: selectedNiche, city: suggestion, state });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === "city") {
      if (!selectedNiche || !city || !state) return;
      const sug = suggestCity(city);
      if (sug) {
        setSuggestion(sug);
        return;
      }
      setSuggestion(null);
      persist({ city, state, niche: selectedNiche });
      onSearch({ niche: selectedNiche, city, state });
    } else {
      if (!/^\d{5}$/.test(zip.trim())) {
        setZipError(true);
        return;
      }
      setZipError(false);
      persist({ zip, mode: "zip", niche: selectedNiche });
      onSearch({ niche: selectedNiche, city: zip.trim(), state: "" });
    }
  };

  const canSubmit = mode === "city"
    ? (!!selectedNiche && !!city.trim() && !!state.trim())
    : /^\d{5}$/.test(zip.trim());

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {NICHES.map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => { setNiche(n); setCustomNiche(""); }}
            className={cn(
              "px-3 py-1.5 rounded-full text-sm font-medium border transition-colors",
              niche === n && !customNiche
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card border-border text-muted-foreground hover:text-foreground hover:border-primary/50"
            )}
          >
            {n}
          </button>
        ))}
        <input
          value={customNiche}
          onChange={(e) => setCustomNiche(e.target.value)}
          placeholder="Custom niche…"
          className="px-3 py-1.5 rounded-full text-sm bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary w-32 sm:w-40"
        />
      </div>

      <div className="inline-flex rounded-lg border border-border bg-card p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => switchMode("city")}
          className={cn(
            "px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5",
            mode === "city" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <MapPinned className="w-3.5 h-3.5" />City & State
        </button>
        <button
          type="button"
          onClick={() => switchMode("zip")}
          className={cn(
            "px-3 py-1.5 rounded-md transition-colors",
            mode === "zip" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          ZIP Code
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        {mode === "city" ? (
          <>
            <Input
              value={city}
              onChange={(e) => { setCity(e.target.value); setSuggestion(null); }}
              placeholder="City (e.g. Miami)"
              className="flex-1 bg-card"
            />
            <Input
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="State (e.g. FL)"
              className="sm:w-40 bg-card"
            />
          </>
        ) : (
          <Input
            value={zip}
            onChange={(e) => { setZip(e.target.value); setZipError(false); }}
            placeholder="ZIP code (e.g. 33101)"
            className="flex-1 bg-card"
            inputMode="numeric"
            maxLength={5}
          />
        )}
        <Button
          type="submit"
          disabled={loading || !canSubmit}
          className="bg-primary hover:bg-primary/90 sm:w-auto"
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Searching…</>
          ) : (
            <><Search className="w-4 h-4 mr-2" />Find Leads</>
          )}
        </Button>
      </div>

      {mode === "city" && suggestion && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5">
          <span className="text-sm text-amber-200 flex-1">
            We couldn't find <strong className="font-semibold">"{city}"</strong>. Did you mean <strong className="font-semibold">{suggestion}</strong>?
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={acceptSuggestion}
            className="h-7 text-xs border-amber-500/50 text-amber-200 hover:bg-amber-500/20 hover:text-amber-100 self-start sm:self-auto"
          >
            Use {suggestion}
          </Button>
        </div>
      )}

      {mode === "zip" && zipError && (
        <p className="text-sm text-rose-400">Please enter a valid 5-digit US ZIP code.</p>
      )}
    </form>
  );
}