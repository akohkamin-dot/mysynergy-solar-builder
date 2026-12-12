import { motion } from 'framer-motion';
import { forwardRef } from 'react';
import { useT } from '../i18n/LanguageContext';
import type { Lang } from '../config/components';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#18181B" />
      <circle cx="16" cy="13" r="4.5" fill="#F59E0B" />
      <path d="M7 24.5 L16 18.5 L25 24.5" stroke="#F59E0B" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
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
    <div role="group" aria-label={t('langLabel')} className="flex rounded-full border border-zinc-200/80 bg-zinc-100 p-1 text-sm">
      {opts.map((o) => {
        const on = lang === o.v;
        return (
          <button
            key={o.v}
            type="button"
            onClick={() => setLang(o.v)}
            aria-pressed={on}
            className={`ui relative min-h-11 min-w-11 rounded-full px-3 font-medium ${on ? 'text-white' : 'text-zinc-600 hover:text-ink active:bg-zinc-200/80'}`}
          >
            {on && (
              <motion.span layoutId="lang-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.2, ease: 'easeOut' }} />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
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
      className="ui relative grid h-11 w-11 place-items-center rounded-full border border-zinc-200/80 bg-white text-ink hover:border-zinc-300 hover:bg-zinc-50 active:bg-zinc-100"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
        <path d="M14 3v4h4M9 12h6M9 16h4" strokeLinecap="round" />
      </svg>
      {count > 0 && (
        <motion.span
          key={bump}
          initial={{ scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="tnum absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1 text-xs font-semibold text-ink"
        >
          {count}
        </motion.span>
      )}
    </button>
  );
});
