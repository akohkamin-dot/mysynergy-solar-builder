function PanelIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M3 9h18M3 13.5h18M9 4v14M15 4v14" />
      <path d="M8 21h8" strokeLinecap="round" />
    </svg>
  );
}

function QuoteIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
      <path d="M14 3v4h4M8.5 12h7M8.5 16h4.5" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyState({ icon, title, body }: { icon: 'quote' | 'parts'; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl border border-zinc-200/80 bg-zinc-50 text-zinc-500">
        {icon === 'quote' ? <QuoteIcon /> : <PanelIcon />}
      </div>
      <h3 className="mt-4 font-display text-base font-semibold tracking-[-0.02em] text-ink">{title}</h3>
      <p className="mt-2 max-w-[36ch] text-sm leading-[1.6] text-zinc-600">{body}</p>
    </div>
  );
}
