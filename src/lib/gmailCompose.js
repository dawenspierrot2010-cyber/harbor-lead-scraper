// Gmail outreach helpers — builds a pre-filled Gmail compose URL plus the
// individual pieces (recipient, subject, body) for copy-to-clipboard actions.

export function getRecipient(prospect = {}) {
  return (prospect.email || "").trim();
}

export function getSubject(prospect = {}) {
  const name = prospect.business_name || "your business";
  return `Helping ${name} generate more leads`;
}

export function getBody(prospect = {}) {
  const name = prospect.business_name || "your business";
  const website = (prospect.website || "").trim();
  const opening = website
    ? `I came across ${name} online${website.startsWith("http") ? ` at ${website}` : ` (website: ${website})`} and was really impressed by what you're doing.`
    : `I came across ${name} and was really impressed by what you're doing.`;

  return [
    `Hi ${name} team,`,
    "",
    opening,
    "",
    "I'm with Harbor Digital, and we help businesses like yours generate more qualified leads through a stronger online presence and targeted outreach — so you spend less time searching for customers and more time closing them.",
    "",
    `I'd love to share a few tailored ideas for ${name}. Would you be open to a short, 10-minute conversation sometime this week?`,
    "",
    "Best regards,",
    "Harbor Digital",
  ].join("\n");
}

export function buildGmailComposeUrl(prospect = {}) {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: getRecipient(prospect),
    su: getSubject(prospect),
    body: getBody(prospect),
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

// Build a Gmail compose URL from an already-generated subject/body (AI email).
export function buildComposeUrl({ to, subject, body }) {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: to || "",
    su: subject || "",
    body: body || "",
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}