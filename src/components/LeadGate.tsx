import { motion } from 'framer-motion';
import { useState } from 'react';
import { MY_STATES, submitLead, validateLead } from '../lib/lead';

const T = {
  title: ['先留個聯絡方式', 'Tell us where to send your quote'],
  sub: ['填好資料即可開始組裝你的太陽能套餐，報價僅供參考。', 'Fill this in to start building your solar package. Quotes are for reference only.'],
  name: ['名字 Name', 'Name 名字'],
  mobile: ['手機號碼 Mobile (WhatsApp)', 'Mobile number 手機號碼'],
  state: ['地區 State / Region', 'State / Region 地區'],
  pick: ['請選擇州屬 Select state', 'Select state 請選擇州屬'],
  tnc: [
    '我同意條款：本頁報價僅供參考，實際價格以現場勘查後報價為準；發電量為估算值，會因天氣、屋頂方向與遮蔽而不同，不保證實際發電量。My Synergy 可就此報價聯絡我。',
    'I agree: quotes here are for reference only; final pricing is subject to a site survey. Generation figures are estimates and vary with weather, roof direction and shading, and are not guaranteed. My Synergy may contact me about this quote.',
  ],
  cta: ['開始組裝 Start building', 'Start building 開始組裝'],
  err: {
    name: '請填寫名字 Please enter your name',
    mobile: '請填寫有效的馬來西亞手機號碼 Please enter a valid Malaysian mobile number',
    state: '請選擇地區 Please select your state',
    tnc: '請先同意條款 Please accept the terms',
  } as Record<string, string>,
};

function SolarVisual() {
  return (
    <div className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-sky-100 via-teal-50 to-amber-50 lg:block" aria-hidden="true">
      <motion.div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-300/60 blur-2xl"
        animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.9, 0.6] }} transition={{ duration: 5, repeat: Infinity }} />
      <div className="relative grid h-full place-items-center p-10">
        <motion.svg viewBox="0 0 320 220" className="w-full max-w-sm drop-shadow-xl"
          initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }}>
          <polygon points="40,150 160,80 280,150 250,150 160,100 70,150" fill="#b45309" />
          <g transform="translate(70,108) skewX(-24)">
            {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
              <rect key={`${r}-${c}`} x={c * 46} y={r * 20} width="42" height="16" rx="2" fill="#1e3a5f" stroke="#7dd3fc" strokeWidth="1" />
            )))}
          </g>
          <rect x="90" y="150" width="140" height="55" fill="#fff7ed" />
          <rect x="145" y="168" width="30" height="37" rx="2" fill="#92400e" />
          <circle cx="262" cy="48" r="22" fill="#fbbf24" />
        </motion.svg>
        <p className="mt-4 text-center text-sm text-zinc-500">屋頂太陽能 · Rooftop Solar · My Synergy</p>
      </div>
    </div>
  );
}

export function LeadGate({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [state, setState] = useState('');
  const [tnc, setTnc] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const zh = typeof document !== 'undefined' && document.documentElement.lang.startsWith('zh');
  const i = zh ? 0 : 1;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateLead(name, mobile, state, tnc);
    if (err) { setError(T.err[err]); return; }
    setBusy(true);
    try {
      await submitLead({ name: name.trim(), mobile: mobile.trim(), state, tncAccepted: true, submittedAt: new Date().toISOString() });
    } catch { /* never block the quote on lead delivery */ }
    onDone();
  };

  const field = 'w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-base outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15';
  return (
    <motion.main initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: 'easeOut' }}
      className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:py-14">
      <SolarVisual />
      <form onSubmit={submit} className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm sm:p-8" noValidate>
        <h1 className="font-display text-2xl font-semibold tracking-[-0.02em]">{T.title[i]}</h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-500">{T.sub[i]}</p>
        <div className="mt-6 space-y-4">
          <label className="block text-sm font-medium">{T.name[i]}
            <input className={`${field} mt-1.5`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Ahmad / 陳小明" />
          </label>
          <label className="block text-sm font-medium">{T.mobile[i]}
            <input className={`${field} mt-1.5`} value={mobile} onChange={(e) => setMobile(e.target.value)} autoComplete="tel" inputMode="tel" placeholder="01x-xxxxxxx" />
          </label>
          <label className="block text-sm font-medium">{T.state[i]}
            <select className={`${field} mt-1.5`} value={state} onChange={(e) => setState(e.target.value)}>
              <option value="">{T.pick[i]}</option>
              {MY_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-zinc-50 p-4 text-[13px] leading-relaxed text-zinc-600">
            <input type="checkbox" checked={tnc} onChange={(e) => setTnc(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-teal-600" />
            <span>{T.tnc[i]}</span>
          </label>
          {error && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm font-medium text-red-600" role="alert">{error}</motion.p>}
          <motion.button type="submit" disabled={busy} whileTap={{ scale: 0.98 }}
            className="w-full rounded-full bg-teal-600 py-3.5 text-base font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60">
            {busy ? '…' : T.cta[i]}
          </motion.button>
        </div>
      </form>
    </motion.main>
  );
}
