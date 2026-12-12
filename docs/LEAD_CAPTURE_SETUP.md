# Lead capture setup (Google Sheet + email backup)

Flow: LeadGate form → Apps Script Web App → appends row to Google Sheet in Drive → emails backup copy.

## One-time setup (Anson, ~5 min)
1. In Google Drive create a Google Sheet, e.g. `My Synergy Solar Leads`, headers:
   `submittedAt | name | mobile | state | tncAccepted`
2. Extensions → Apps Script, paste:

```js
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  sh.appendRow([d.submittedAt, d.name, d.mobile, d.state, d.tncAccepted]);
  if (d.backupEmail) {
    MailApp.sendEmail(d.backupEmail, 'New solar lead: ' + d.name,
      [d.name, d.mobile, d.state, d.submittedAt].join('\n'));
  }
  return ContentService.createTextOutput('ok');
}
```

3. Deploy → Web app → Execute as: Me → Who has access: Anyone → copy URL.
4. Paste URL into `LEAD_CONFIG.sheetWebhookUrl` in `src/lib/lead.ts`,
   and the backup email into `LEAD_CONFIG.backupEmail` (TBD by Anson).

Until then leads are stored in the visitor's localStorage only (`mysynergy-lead`)
and the quote flow still works — no lead reaches the Sheet. Do not deploy publicly
before step 4, or early leads will be lost.

Note: `mode: 'no-cors'` means the browser cannot confirm delivery; check the Sheet
after a test submission. Consider adding a shared secret token + reCAPTCHA later
to reduce spam leads. Personal data: name/mobile/state only; keep Sheet access
restricted to My Synergy staff.
