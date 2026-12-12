import { motion } from 'framer-motion';
import { useLanguage } from '../i18n/LanguageContext';
import type { Language } from '../types/solar';

const LANGUAGES: Language[] = ['zh-Hant', 'en'];

export function Header() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <header className="sticky top-0 z-30 bg-ink text-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-40 focus:rounded-full focus:bg-amber focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink"
      >
        {t.header.skip}
      </a>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-dusk ring-1 ring-white/10">
            <span className="pv-cell h-7 w-5 rounded-[3px]" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-none text-white sm:text-xl">{t.header.brand}</p>
            <p className="mt-1 truncate text-sm font-medium text-amber">{t.header.product}</p>
            <p className="mt-1 hidden truncate text-xs text-white/60 sm:block">{t.header.tagline}</p>
          </div>
        </div>
        <div
          role="group"
          aria-label={t.header.langGroup}
          className="flex shrink-0 rounded-full bg-white/10 p-1 ring-1 ring-white/15"
        >
          {LANGUAGES.map((code) => {
            const active = language === code;
            const label = code === 'zh-Hant' ? t.header.langZh : t.header.langEn;
            const aria = code === 'zh-Hant' ? t.header.langZhAria : t.header.langEnAria;
            return (
              <button
                key={code}
                type="button"
                aria-pressed={active}
                aria-label={aria}
                onClick={() => setLanguage(code)}
                className={`relative min-h-11 min-w-11 rounded-full px-3.5 text-sm font-medium ${
                  active ? 'text-ink' : 'text-white/75 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="language-pill"
                    className="absolute inset-0 rounded-full bg-amber"
                    transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="h-1 bg-amber" aria-hidden="true" />
    </header>
  );
}
