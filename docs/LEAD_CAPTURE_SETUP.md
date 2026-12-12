# Lead capture setup (Google Sheet + email backup + spam protection + PDPA)

Flow: LeadGate form → Apps Script Web App → appends row to Google Sheet in Drive → emails backup copy.

Spam protection layers:
1. **Honeypot** — hidden `website` field; bots that fill it are silently dropped
   (client-side in `submitLead`, re-checked server-side below).
2. **Client rate/duplicate guard** — max 3 submissions/hour/browser; same
   mobile+state within 10 minutes dropped (`spamGuard` in `src/lib/lead.ts`).
3. **Shared token** — `LEAD_CONFIG.webhookToken` must match `LEAD_TOKEN` in the
   Apps Script. Sent as `X-Lead-Token` header (for a future backend) and in the
   JSON body (Apps Script cannot read custom headers under `no-cors`).
   ⚠️ Front-end JS is public, so the token only stops casual spam. Rotate it if
   abused; the server-side checks below are the real gate.
4. **Server checks** — token match, honeypot empty, per-mobile rate limit via
   CacheService (max 3/hour), basic field validation.
5. **reCAPTCHA (optional, not wired)** — if spam persists: create keys at
   google.com/recaptcha (v3), add site key to the form + verify the token in
   Apps Script via UrlFetchApp to siteverify with the secret key. No keys are
   committed in this repo; add them via config when Anson provides them.

## One-time setup (Anson, ~5 min)
1. In Google Drive create a Google Sheet, e.g. `My Synergy Solar Leads`, headers:
   `submittedAt | name | mobile | state | tncAccepted`
2. Generate a long random token (e.g. password manager, 32+ chars).
3. Extensions → Apps Script, paste (replace `PASTE_TOKEN_HERE`):

```js
const LEAD_TOKEN = 'PASTE_TOKEN_HERE'; // same value as LEAD_CONFIG.webhookToken

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  // Spam gates: wrong token or filled honeypot = silent drop (fake ok)
  if (d.token !== LEAD_TOKEN || (d.website && String(d.website).trim() !== '')) {
    return ContentService.createTextOutput('ok');
  }
  if (!d.name || !/^(\+?60|0)1\d{8,9}$/.test(String(d.mobile).replace(/[\s-]/g, '')) || !d.state || !d.tncAccepted) {
    return ContentService.createTextOutput('ok');
  }
  // Per-mobile rate limit: max 3 leads/hour
  const cache = CacheService.getScriptCache();
  const key = 'lead:' + String(d.mobile).replace(/\D/g, '');
  const count = Number(cache.get(key) || 0);
  if (count >= 3) return ContentService.createTextOutput('ok');
  cache.put(key, String(count + 1), 3600);

  const sh = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  sh.appendRow([d.submittedAt, d.name, d.mobile, d.state, d.tncAccepted]);
  if (d.backupEmail) {
    MailApp.sendEmail(d.backupEmail, 'New solar lead: ' + d.name,
      [d.name, d.mobile, d.state, d.submittedAt].join('\n'));
  }
  return ContentService.createTextOutput('ok');
}
```

4. Deploy → Web app → Execute as: Me → Who has access: Anyone → copy URL.
5. In `src/lib/lead.ts` fill `LEAD_CONFIG`: `sheetWebhookUrl` (step 4 URL),
   `webhookToken` (step 2 token), `backupEmail` (TBD by Anson),
   `privacyContact` (PDPA access/deletion contact, TBD by Anson).

Until then leads are stored in the visitor's localStorage only (`mysynergy-lead`)
and the quote flow still works — no lead reaches the Sheet. Do not deploy publicly
before step 5, or early leads will be lost.

Note: `mode: 'no-cors'` means the browser cannot confirm delivery; check the Sheet
after a test submission.

## PDPA (Malaysia Personal Data Protection Act)
The form shows a bilingual privacy notice next to the T&C checkbox: data collected
(name/mobile/state), purpose (quote + contact), storage (Google Sheet, staff-only),
retention (until follow-up ends or deletion requested), and the right to request
access/correction/deletion via `LEAD_CONFIG.privacyContact` (TBD — publish a real
contact before public launch). Keep Sheet access restricted to My Synergy staff;
delete rows on request and when follow-up is done. This notice is a plain-language
summary, not legal advice — have it reviewed if the business scales lead volume.
