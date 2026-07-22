import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

// Resolves a 5-digit US ZIP to a real city/state via OpenStreetMap Nominatim.
async function resolveZip(zip: string): Promise<{ city: string; state: string } | null> {
  const url = `https://nominatim.openstreetmap.org/search?postalcode=${zip}&country=us&format=json&addressdetails=1&limit=1`;
  const res = await fetch(url, { headers: { 'User-Agent': 'HarborDigitalLeadFinder/1.0' } });
  if (!res.ok) return null;
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) return null;
  const a: Record<string, string> = (data[0].address || {}) as Record<string, string>;
  const cityName = a.city || a.town || a.village || a.hamlet || a.county || '';
  const stateCode = (a['ISO3166-2-lvl4'] || '').replace('US-', '') || a.state || '';
  if (!cityName || !stateCode) return null;
  return { city: cityName, state: stateCode };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { niche, city, state } = body;
    if (!niche || !city) {
      return Response.json({ error: 'A niche and location are required.' });
    }

    const token = Deno.env.get('APIFY_API_TOKEN');
    if (!token) return Response.json({ error: 'APIFY_API_TOKEN not set' }, { status: 500 });

    let finalCity = String(city).trim();
    let finalState = String(state || '').trim();

    // ZIP code mode: convert the ZIP into a city/state the scraper understands.
    if (/^\d{5}$/.test(finalCity) && !finalState) {
      const zipNum = Number(finalCity);
      if (zipNum < 501 || zipNum > 99950) {
        return Response.json({
          error: `We couldn't find a location for ZIP code ${finalCity}. Please check the ZIP and try again.`,
        });
      }
      const resolved = await resolveZip(finalCity);
      if (!resolved) {
        return Response.json({
          error: `We couldn't find a location for ZIP code ${finalCity}. Please check the ZIP and try again.`,
        });
      }
      finalCity = resolved.city;
      finalState = resolved.state;
    }

    const locationQuery = `${finalCity}, ${finalState}, USA`;

    const apifyRes = await fetch(
      `https://api.apify.com/v2/acts/lukaskrivka~google-maps-with-contact-details/runs?token=${token}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: 'en',
          locationQuery,
          searchStringsArray: [niche],
          maxCrawledPlacesPerSearch: 20,
          skipClosedPlaces: false,
        }),
      }
    );

    if (!apifyRes.ok) {
      const errText = await apifyRes.text();
      return Response.json({ error: 'Apify error: ' + errText });
    }

    const run = await apifyRes.json();
    const apifyRunId = run.data.id;

    const scrapeRun = await base44.entities.ScrapeRun.create({
      niche,
      city: finalCity,
      state: finalState,
      apify_run_id: apifyRunId,
      status: 'RUNNING',
      result_count: 0,
    });

    return Response.json({ scrapeRun, apifyRunId });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});