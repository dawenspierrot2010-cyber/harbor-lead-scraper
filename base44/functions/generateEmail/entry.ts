import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

// Normalize a website value into a full URL.
function normalizeUrl(website: string): string {
  let url = (website || '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  return url;
}

// --- SSRF guard: block private / loopback / link-local / metadata hosts ---
function ipToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map(Number);
  if (nums.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null;
  return (nums.reduce((acc, n) => acc * 256 + n, 0)) >>> 0;
}

function isPrivateIpv4(ip: string): boolean {
  const n = ipToInt(ip);
  if (n === null) return false;
  const ranges: [number, number][] = [
    [ipToInt('0.0.0.0')!, ipToInt('0.255.255.255')!],
    [ipToInt('10.0.0.0')!, ipToInt('10.255.255.255')!],
    [ipToInt('100.64.0.0')!, ipToInt('100.127.255.255')!],
    [ipToInt('127.0.0.0')!, ipToInt('127.255.255.255')!],
    [ipToInt('169.254.0.0')!, ipToInt('169.254.255.255')!],
    [ipToInt('172.16.0.0')!, ipToInt('172.31.255.255')!],
    [ipToInt('192.168.0.0')!, ipToInt('192.168.255.255')!],
  ];
  return ranges.some(([lo, hi]) => n >= lo && n <= hi);
}

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host === 'metadata.google.internal') return true;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return isPrivateIpv4(host);
  if (host.includes(':')) {
    if (host === '::1') return true;
    if (host.startsWith('fc') || host.startsWith('fd')) return true;
    if (host.startsWith('fe80')) return true;
  }
  return false;
}

// Resolve the hostname and reject if it points to a private address (DNS rebinding).
async function resolvesToPrivate(hostname: string): Promise<boolean> {
  try {
    const records = await Deno.resolveDns(hostname, 'A');
    return records.some((ip) => isPrivateIpv4(ip));
  } catch {
    return false;
  }
}

// Fetch a website and extract readable text (best-effort — sites that block bots simply fail).
async function fetchWebsiteText(website: string): Promise<string> {
  const url = normalizeUrl(website);
  if (!url) return '';
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return '';
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
  if (isBlockedHost(parsed.hostname)) return '';
  if (await resolvesToPrivate(parsed.hostname)) return '';
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HarborDigitalBot/1.0)' },
      signal: controller.signal,
      redirect: 'error',
    });
    clearTimeout(timeout);
    if (!res.ok) return '';
    const html = await res.text();
    let text = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();
    if (text.length > 4000) text = text.slice(0, 4000);
    return text;
  } catch {
    return '';
  }
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const prospect = body.prospect || {};
    const businessName = prospect.business_name || 'your business';
    const website = (prospect.website || '').trim();
    const niche = prospect.niche || '';
    const city = prospect.city || '';
    const state = prospect.state || '';
    const address = prospect.address || '';
    const phone = prospect.phone || '';

    const websiteText = await fetchWebsiteText(website);
    const location = [city, state].filter(Boolean).join(', ');

    const prompt = `You are a real business owner named Dawens Pierrot, founder of Harbor Digital (a small digital growth agency). Write a cold outreach email to ${businessName}.

Write as if you genuinely reviewed their business yourself. It must sound like a real person wrote it — not a template, not AI. Be professional, friendly, confident, and natural.

BUSINESS CONTEXT:
- Business name: ${businessName}
- Niche/industry: ${niche || 'unknown'}
- Location: ${location || 'unknown'}
- Address: ${address || 'unknown'}
- Phone: ${phone || 'unknown'}
- Website: ${website || 'no website available'}
${websiteText ? `\nWEBSITE CONTENT (read this and pull something specific — services, specialties, location details, branding, or what they're known for):\n"""${websiteText}"""\n` : '\nNo website content was available, so reference something plausible and specific from their niche, location, or business name instead.\n'}

HARD RULES — follow exactly:
1. Open the email by mentioning something SPECIFIC about their business you noticed (a service, specialty, location detail, niche angle, or branding detail). Do NOT be generic.
2. NEVER use these phrases (or close variations): "I was really impressed by what you're doing", "I'd love to share a few tailored ideas", "I came across your business", "reached out", "just wanted to reach out".
3. In ONE sentence, introduce Harbor Digital and what it does (helps businesses generate more qualified leads through online presence + targeted outreach).
4. Explain ONE realistic, specific opportunity to help ${businessName} get more leads. Make it concrete to their business — not a generic pitch.
5. End with a simple, low-pressure call to action asking for a short conversation (no heavy sales pressure, no "10-minute demo" clichés unless natural).
6. Keep the entire email between 100 and 150 words.
7. Do not include the subject line in the body. Do not include any greeting header beyond a simple "Hi [name or team],". Do not use bullet points.
8. Sign the email EXACTLY like this (two lines, after a blank line):
Best,
Dawens Pierrot
Founder | Harbor Digital

Also produce a short, natural subject line (5-8 words, lowercase-friendly, no spammy capitalization, no emojis) that fits the email.

Return ONLY a JSON object with this exact shape:
{"subject": "...", "body": "..."}`;

    const llmRes = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: {
          subject: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['subject', 'body'],
      },
    });

    const subject = (llmRes.subject || `A quick idea for ${businessName}`).trim();
    let emailBody = (llmRes.body || '').trim();

    // Guarantee the signature block exists exactly once — strip any inline or
    // multi-line variant the model may have written, then re-append the exact one.
    const signature = 'Best,\nDawens Pierrot\nFounder | Harbor Digital';
    const sigRegex = /Best,?\s*Dawens Pierrot[\s\S]*/i;
    emailBody = emailBody.replace(sigRegex, '').replace(/[\s\n]+$/g, '').trim();
    emailBody = `${emailBody}\n\n${signature}`.trim();

    return Response.json({ subject, body: emailBody, usedWebsite: websiteText.length > 0 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});