import { useT } from '../i18n/LanguageContext';

function Bone({ className }: { className: string }) {
  return <div className={`skeleton rounded-lg ${className}`} />;
}

/** Brief stand-in while a case workbench mounts. */
export function WorkbenchSkeleton() {
  const { t } = useT();
  return (
    <div
      className="py-4 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start lg:gap-8 lg:py-8 xl:gap-12"
      aria-busy="true"
      aria-live="polite"
      aria-label={t('loading')}
    >
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 sm:p-6">
        <Bone className="h-3 w-24" />
        <Bone className="mt-4 h-8 w-40" />
        <Bone className="mt-6 h-32 w-full sm:h-40" />
        <Bone className="mt-6 h-11 w-full" />
      </div>
      <div className="mt-8 lg:mt-0">
        <Bone className="h-5 w-56" />
        <Bone className="mt-4 h-11 w-40" />
        <Bone className="mt-4 h-11 w-full" />
        <div className="my-8 h-px bg-zinc-200/80" />
        <Bone className="h-5 w-48" />
        <Bone className="mt-4 h-8 w-full" />
        <Bone className="mt-3 h-4 w-full" />
        <div className="my-8 h-px bg-zinc-200/80" />
        <Bone className="h-6 w-32" />
        <Bone className="mt-4 h-16 w-full" />
        <Bone className="mt-3 h-16 w-full" />
        <Bone className="mt-3 h-16 w-full" />
      </div>
    </div>
  );
}

/** Brief stand-in inside the quote drawer. */
export function QuoteSkeleton() {
  const { t } = useT();
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite" aria-label={t('loading')}>
      <div className="grid grid-cols-3 gap-3">
        <Bone className="h-16" />
        <Bone className="h-16" />
        <Bone className="h-16" />
      </div>
      <Bone className="h-4 w-2/3" />
      <Bone className="h-4 w-full" />
      <Bone className="h-4 w-full" />
      <Bone className="h-4 w-5/6" />
    </div>
  );
}
