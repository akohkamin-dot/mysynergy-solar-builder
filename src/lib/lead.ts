// Lead capture config. Fill these in to go live — see docs/LEAD_CAPTURE_SETUP.md
export const LEAD_CONFIG = {
  // Google Apps Script Web App URL that appends rows to the Google Sheet in Drive.
  sheetWebhookUrl: '', // TODO: paste Apps Script deployment URL
  // Backup notification email (TBD by Anson). The Apps Script sends a copy here.
  backupEmail: '', // TODO: e.g. 'leads@example.com'
  // Shared secret for webhook spam protection. Generate a long random string,
  // paste the SAME value into the Apps Script (LEAD_TOKEN) — see setup doc.
  // NOTE: anything shipped in front-end JS is visible to visitors, so this only
  // stops casual/script-kiddie spam, not a determined attacker. Real protection
  // = server-side checks in Apps Script (token + honeypot + rate limit) and,
  // if spam persists, reCAPTCHA (documented, optional).
  webhookToken: '', // TODO: paste shared token (same value in Apps Script)
  // PDPA privacy contact for data access/deletion requests (TBD by Anson).
  privacyContact: '', // TODO: e.g. 'privacy@example.com' or WhatsApp number
};

export const MY_STATES = [
  'Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang',
  'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor',
  'Terengganu', 'Kuala Lumpur', 'Labuan', 'Putrajaya',
] as const;

export interface Lead { name: string; mobile: string; state: string; tncAccepted: boolean; submittedAt: string; }

// --- Client-side spam guards (defence in depth; server re-checks) ---
const GUARD_KEY = 'mysynergy-lead-guard';
const MAX_PER_HOUR = 3;          // submissions per browser per hour
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000; // same mobile+state within 10 min = duplicate

interface GuardState { times: number[]; lastKey: string; lastAt: number; }

function readGuard(): GuardState {
  try {
    const raw = localStorage.getItem(GUARD_KEY);
    if (raw) return JSON.parse(raw) as GuardState;
  } catch { /* private mode */ }
  return { times: [], lastKey: '', lastAt: 0 };
}

function writeGuard(g: GuardState) {
  try { localStorage.setItem(GUARD_KEY, JSON.stringify(g)); } catch { /* ignore */ }
}

/** Returns 'rate' | 'duplicate' if this submission should be silently dropped. */
export function spamGuard(lead: Lead): 'rate' | 'duplicate' | null {
  const now = Date.now();
  const g = readGuard();
  g.times = g.times.filter((t) => now - t < 60 * 60 * 1000);
  const key = `${lead.mobile.replace(/[\s-]/g, '')}|${lead.state}`;
  if (key === g.lastKey && now - g.lastAt < DUPLICATE_WINDOW_MS) return 'duplicate';
  if (g.times.length >= MAX_PER_HOUR) return 'rate';
  g.times.push(now); g.lastKey = key; g.lastAt = now;
  writeGuard(g);
  return null;
}

export function validateLead(name: string, mobile: string, state: string, tnc: boolean): string | null {
  if (name.trim().length < 2) return 'name';
  const digits = mobile.replace(/[\s-]/g, '');
  if (!/^(\+?60|0)1\d{8,9}$/.test(digits)) return 'mobile';
  if (!state) return 'state';
  if (!tnc) return 'tnc';
  return null;
}

export type SubmitResult = 'sent' | 'queued' | 'dropped';

export async function submitLead(lead: Lead, honeypot = ''): Promise<SubmitResult> {
  // Honeypot: real users never see/fill the hidden field. Bots that fill it
  // get a fake success — nothing is stored or sent.
  if (honeypot.trim() !== '') return 'dropped';
  if (spamGuard(lead)) return 'dropped';
  try { localStorage.setItem('mysynergy-lead', JSON.stringify(lead)); } catch { /* private mode */ }
  if (!LEAD_CONFIG.sheetWebhookUrl) return 'queued'; // stored locally until webhook configured
  await fetch(LEAD_CONFIG.sheetWebhookUrl, {
    method: 'POST', mode: 'no-cors',
    // X-Lead-Token header is for a future real backend; Apps Script cannot read
    // custom headers under no-cors, so the token is ALSO sent in the body and
    // verified server-side there. Keep both in sync.
    headers: { 'Content-Type': 'text/plain', 'X-Lead-Token': LEAD_CONFIG.webhookToken },
    body: JSON.stringify({
      ...lead,
      backupEmail: LEAD_CONFIG.backupEmail,
      token: LEAD_CONFIG.webhookToken,
      website: honeypot, // honeypot echo — server drops non-empty
    }),
  });
  return 'sent';
}
