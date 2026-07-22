// Lightweight client-side city typo detection.
// Catches obvious misspellings (e.g. "Maimi" -> "Miami") before a paid scrape runs.

const COMMON_CITIES = [
  "New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia",
  "San Antonio", "San Diego", "Dallas", "San Jose", "Austin", "Jacksonville",
  "Fort Worth", "Columbus", "Charlotte", "Indianapolis", "San Francisco",
  "Seattle", "Denver", "Washington", "Boston", "Nashville", "El Paso",
  "Detroit", "Oklahoma City", "Portland", "Las Vegas", "Memphis", "Louisville",
  "Baltimore", "Milwaukee", "Albuquerque", "Tucson", "Fresno", "Sacramento",
  "Kansas City", "Mesa", "Atlanta", "Omaha", "Colorado Springs", "Raleigh",
  "Miami", "Tampa", "Orlando", "St. Louis", "Pittsburgh", "Cincinnati",
  "Minneapolis", "Oakland", "Arlington", "Tulsa", "Wichita",
  "Bakersfield", "Aurora", "Henderson", "Riverside", "Stockton", "New Orleans",
  "Cleveland", "Irvine", "Boise", "Reno", "Birmingham", "Richmond",
  "Salt Lake City", "Madison", "Durham", "Greensboro", "Baton Rouge",
];

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let curr = [i];
    for (let j = 1; j <= n; j++) {
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev.splice(0, prev.length, ...curr);
  }
  return prev[n];
}

// Returns a suggested city name if the input is a likely typo of a known city.
export function suggestCity(input) {
  const q = (input || "").trim().toLowerCase();
  if (!q) return null;
  if (COMMON_CITIES.some((c) => c.toLowerCase() === q)) return null;
  let best = null;
  let bestDist = Infinity;
  for (const c of COMMON_CITIES) {
    const d = levenshtein(q, c.toLowerCase());
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return bestDist <= 2 ? best : null;
}