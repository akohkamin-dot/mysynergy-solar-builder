import { useState } from 'react';
import { CaseTypeSelector } from './components/CaseTypeSelector';
import { Header } from './components/Header';
import { NextStepPlaceholder } from './components/NextStepPlaceholder';
import { StepBar } from './components/StepBar';
import type { CaseType } from './types/solar';

export default function App() {
  const [caseType, setCaseType] = useState<CaseType | null>(null);

  return (
    <div className="min-h-screen bg-mist bg-[radial-gradient(900px_420px_at_0%_-10%,#FDF1DA,transparent_58%),radial-gradient(720px_380px_at_100%_0%,#DCE2EA,transparent_52%)]">
      <Header />
      <main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <StepBar activeIndex={0} completeThrough={caseType ? 0 : -1} />
        <CaseTypeSelector value={caseType} onChange={setCaseType} />
        <NextStepPlaceholder caseType={caseType} />
      </main>
    </div>
  );
}
