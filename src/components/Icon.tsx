import type { IconName } from '../config/components';

const PATHS: Record<IconName, JSX.Element> = {
  bulb: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3Z" />,
  fridge: (
    <>
      <rect x="6" y="3" width="12" height="18" rx="2" />
      <path d="M6 10h12M9 6v2M9 13v3" />
    </>
  ),
  tv: (
    <>
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </>
  ),
  fan: (
    <>
      <circle cx="12" cy="12" r="1.6" />
      <path d="M12 10.4C11.5 6 13 3 15.5 3.8S16 9 13.4 11.2M13.5 13c4 1.6 6.3 4.5 5 6s-4.6-.4-6-4M10.5 12.6c-4 1.4-7.2.6-7.2-1.4s4-2.8 7.2-.4" />
    </>
  ),
  washer: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <circle cx="12" cy="13" r="4.5" />
      <path d="M7 6.5h2" />
    </>
  ),
  aircon: (
    <>
      <rect x="3" y="5" width="18" height="8" rx="2" />
      <path d="M6 10h12M8 16l-1 3M12 16v3M16 16l1 3" />
    </>
  ),
  heater: (
    <>
      <path d="M12 3s5 5.5 5 10a5 5 0 0 1-10 0c0-4.5 5-10 5-10Z" />
      <path d="M12 18a2 2 0 0 1-2-2c0-1.5 2-3.5 2-3.5s2 2 2 3.5a2 2 0 0 1-2 2Z" />
    </>
  ),
  ev: (
    <>
      <path d="M5 15v-4l2-4h10l2 4v4M3 15h18v3H3zM7 18v2M17 18v2" />
      <path d="M12.6 8.6 11 11h2.4l-1.6 2.4" />
    </>
  ),
  compressor: (
    <>
      <circle cx="12" cy="13" r="7" />
      <path d="M12 13l3.2-3.2M9 3h6M12 3v3" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
    </>
  ),
  panel: <path d="M4 7h16l-2 11H6L4 7ZM8.5 7 8 18M15.5 7l.5 11M5 12.5h14" />,
  inverter: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 10c1-2 2-2 3 0s2 2 3 0 2-2 2.5 0M10 16h4" />
    </>
  ),
  battery: (
    <>
      <rect x="6" y="4" width="12" height="17" rx="2" />
      <path d="M10 2h4M9 9h6M9 13h6M9 17h6" />
    </>
  ),
  controller: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
    </>
  ),
};

export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
