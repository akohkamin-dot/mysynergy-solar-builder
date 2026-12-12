// Lead capture config. Fill these in to go live — see docs/LEAD_CAPTURE_SETUP.md
export const LEAD_CONFIG = {
  // Google Apps Script Web App URL that appends rows to the Google Sheet in Drive.
  sheetWebhookUrl: '', // TODO: paste Apps Script deployment URL
  // Backup notification email (TBD by Anson). The Apps Script sends a copy here.
  backupEmail: '', // TODO: e.g. 'leads@example.com'
};

export const MY_STATES = [
  'Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang',
  'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor',
  'Terengganu', 'Kuala Lumpur', 'Labuan', 'Putrajaya',
] as const;

export interface Lead { name: string; mobile: string; state: string; tncAccepted: boolean; submittedAt: string; }

export function validateLead(name: string, mobile: string, state: string, tnc: boolean): string | null {
  if (name.trim().length < 2) return 'name';
  const digits = mobile.replace(/[\s-]/g, '');
  if (!/^(\+?60|0)1\d{8,9}$/.test(digits)) return 'mobile';
  if (!state) return 'state';
  if (!tnc) return 'tnc';
  return null;
}

export async function submitLead(lead: Lead): Promise<'sent' | 'queued'> {
  try { localStorage.setItem('mysynergy-lead', JSON.stringify(lead)); } catch { /* private mode */ }
  if (!LEAD_CONFIG.sheetWebhookUrl) return 'queued'; // stored locally until webhook configured
  await fetch(LEAD_CONFIG.sheetWebhookUrl, {
    method: 'POST', mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ ...lead, backupEmail: LEAD_CONFIG.backupEmail }),
  });
  return 'sent';
}
