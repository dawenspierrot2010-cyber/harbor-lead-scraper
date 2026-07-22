import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { scrapeRunId } = body;
    if (!scrapeRunId) {
      return Response.json({ error: 'scrapeRunId is required' }, { status: 400 });
    }

    const scrapeRun = await base44.entities.ScrapeRun.get(scrapeRunId);
    if (!scrapeRun) return Response.json({ error: 'ScrapeRun not found' }, { status: 404 });

    const token = Deno.env.get('APIFY_API_TOKEN');
    if (!token) return Response.json({ error: 'APIFY_API_TOKEN not set' }, { status: 500 });

    const statusRes = await fetch(
      `https://api.apify.com/v2/actor-runs/${scrapeRun.apify_run_id}?token=${token}`
    );
    if (!statusRes.ok) {
      const errText = await statusRes.text();
      return Response.json({ error: 'Apify status error: ' + errText }, { status: 502 });
    }
    const statusData = await statusRes.json();
    const runStatus = statusData.data.status;

    if (runStatus !== 'SUCCEEDED') {
      if (runStatus === 'FAILED' || runStatus === 'TIMED-OUT' || runStatus === 'ABORTED') {
        let reason = '';
        try {
          const logRes = await fetch(
            `https://api.apify.com/v2/actor-runs/${scrapeRun.apify_run_id}/log?token=${token}`
          );
          if (logRes.ok) reason = (await logRes.text()).slice(-2000);
        } catch (_) {}
        const meta = statusData.data;
        const reasonMsg = meta?.statusMessage || meta?.stats?.finishReason || '';
        await base44.entities.ScrapeRun.update(scrapeRunId, { status: 'FAILED' });
        return Response.json({
          status: runStatus, imported: false, failed: true,
          apifyError: reasonMsg || null,
          apifyLogTail: reason || null,
        });
      }
      return Response.json({ status: runStatus, imported: false });
    }

    const datasetId = statusData.data.defaultDatasetId;
    const datasetRes = await fetch(
      `https://api.apify.com/v2/datasets/${datasetId}/items?token=${token}`
    );
    if (!datasetRes.ok) {
      const errText = await datasetRes.text();
      return Response.json({ error: 'Dataset fetch error: ' + errText }, { status: 502 });
    }
    const items = await datasetRes.json();

    const prospects = items
      .map((item) => {
        const addrParts = [item.street, item.city, item.state, item.postalCode].filter(Boolean);
        const emailMatch = Array.isArray(item.emails)
          ? item.emails.find((e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
          : null;
        return {
          business_name: item.title || '',
          website: item.website || '',
          phone: item.phone || (Array.isArray(item.phones) ? item.phones[0] : '') || '',
          email: emailMatch || '',
          address: item.address || (addrParts.length ? addrParts.join(', ') : ''),
          google_rating: item.totalScore != null ? item.totalScore : null,
          niche: scrapeRun.niche,
          city: scrapeRun.city,
          state: scrapeRun.state,
          qualified: false,
          source: 'Lead Finder',
          scrape_run_id: scrapeRunId,
        };
      })
      .filter((p) => p.business_name);

    if (prospects.length > 0) {
      await base44.entities.Prospect.bulkCreate(prospects);
    }

    await base44.entities.ScrapeRun.update(scrapeRunId, {
      status: 'COMPLETED',
      result_count: prospects.length,
    });

    return Response.json({ status: 'COMPLETED', imported: true, count: prospects.length, prospects });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});