import { motion } from 'framer-motion';
import { forwardRef } from 'react';
import { useT } from '../i18n/LanguageContext';
import type { Lang } from '../config/components';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#0B1426" />
      <circle cx="16" cy="13" r="5" fill="#F5A524" />
      <path d="M6 25 L16 19 L26 25" stroke="#F5A524" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LangToggle() {
  const { lang, setLang, t } = useT();
  const opts: { v: Lang; label: string }[] = [
    { v: 'zh', label: '中' },
    { v: 'en', label: 'EN' },
    { v: 'ms', label: 'BM' },
  ];
  return (
    <div role="group" aria-label={t('langLabel')} className="flex rounded-full border border-line bg-white p-1 text-sm">
      {opts.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => setLang(o.v)}
          aria-pressed={lang === o.v}
          className={`relative min-h-[36px] min-w-[40px] rounded-full px-2.5 font-medium transition-colors ${
            lang === o.v ? 'text-white' : 'text-slate hover:text-ink'
          }`}
        >
          {lang === o.v && (
            <motion.span layoutId="lang-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

interface QuoteButtonProps {
  count: number;
  bump: number;
  onClick: () => void;
}

export const QuoteButton = forwardRef<HTMLButtonElement, QuoteButtonProps>(function QuoteButton({ count, bump, onClick }, ref) {
  const { t } = useT();
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={t('quoteCount', { n: count })}
      className="relative grid h-11 w-11 place-items-center rounded-full border border-line bg-white text-ink hover:border-ink"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
        <path d="M14 3v4h4M9 12h6M9 16h4" strokeLinecap="round" />
      </svg>
      {count > 0 && (
        <motion.span
          key={bump}
          initial={{ scale: 0.4 }}
          animate={{ scale: [1.5, 1] }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="tnum absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-amber px-1 text-[11px] font-bold text-ink"
        >
          {count}
        </motion.span>
      )}
    </button>
  );
});
