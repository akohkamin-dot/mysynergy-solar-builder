import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CaseType, Language } from '../types/solar';

const STORAGE_KEY = 'mysynergy.language';

interface CaseTypeCopy {
  name: string;
  subtitle: string;
  summary: string;
  points: [string, string, string];
}

export interface Messages {
  documentTitle: string;
  header: {
    brand: string;
    product: string;
    tagline: string;
    skip: string;
    langGroup: string;
    langZh: string;
    langEn: string;
    langZhAria: string;
    langEnAria: string;
  };
  steps: {
    aria: string;
    current: string;
    upcoming: string;
    done: string;
    /** `{current}` and `{total}` are replaced with step numbers. */
    progress: string;
    labels: [string, string, string, string, string];
  };
  caseType: {
    kicker: string;
    title: string;
    lead: string;
    chosen: string;
    options: Record<CaseType, CaseTypeCopy>;
  };
  next: {
    kicker: string;
    title: string;
    body: string;
    badge: string;
    locked: string;
    readyResidential: string;
    readyCommercial: string;
    componentsTitle: string;
    componentsHint: string;
    roofTitle: string;
    roofHint: string;
    rows: [string, string, string];
  };
}

const zhHant: Messages = {
  documentTitle: 'My Synergy 太陽能套餐組裝器',
  header: {
    brand: 'My Synergy',
    product: '太陽能套餐組裝器',
    tagline: '選案件、組元件、看屋頂',
    skip: '跳至主要內容',
    langGroup: '語言',
    langZh: '繁中',
    langEn: 'EN',
    langZhAria: '繁體中文',
    langEnAria: 'English',
  },
  steps: {
    aria: '組裝步驟',
    current: '目前步驟',
    upcoming: '尚未開放',
    done: '已完成',
    progress: '步驟 {current} / {total}',
    labels: ['案件類型', '加減元件', '落到屋頂', '發電預覽', '取得報價'],
  },
  caseType: {
    kicker: '第一步',
    title: '選擇案件類型',
    lead: '住家和廠房的系統規模不一樣。先選定類型，下一步才會把模組放到對應的屋頂上。',
    chosen: '已選擇',
    options: {
      residential: {
        name: '住家',
        subtitle: 'Residential',
        summary: '透天、別墅與公寓頂樓。依住家屋頂來組系統，模組片數之後可以增減。',
        points: ['住家屋頂', '住家用電', '模組可調'],
      },
      commercial: {
        name: '廠房',
        subtitle: 'Commercial & Industrial',
        summary: '廠房、倉儲與商業建築。適合較大的屋頂面積，以陣列方式配置模組。',
        points: ['大面積屋頂', '工商用電', '陣列配置'],
      },
    },
  },
  next: {
    kicker: '下一階段預覽',
    title: '元件選擇與屋頂視覺化',
    body: '這裡會接上元件清單與屋頂畫面。你可以加減模組，看它們落到屋頂上，並即時看到裝置容量（kWp）與預估發電量。這一階段先保留位置。',
    badge: '即將推出',
    locked: '請先選擇住家或廠房，預覽才會對上案件。',
    readyResidential: '已選擇住家。元件清單與屋頂畫面會在下一階段開放。',
    readyCommercial: '已選擇廠房。元件清單與屋頂畫面會在下一階段開放。',
    componentsTitle: '元件清單',
    componentsHint: '之後可在這裡加減模組與周邊',
    roofTitle: '屋頂配置',
    roofHint: '模組會落在這些位置上',
    rows: ['太陽能模組', '逆變器', '周邊設備'],
  },
};

const en: Messages = {
  documentTitle: 'My Synergy Solar Builder',
  header: {
    brand: 'My Synergy',
    product: 'Solar Builder',
    tagline: 'Pick a case, place modules, see the roof',
    skip: 'Skip to content',
    langGroup: 'Language',
    langZh: '繁中',
    langEn: 'EN',
    langZhAria: 'Traditional Chinese',
    langEnAria: 'English',
  },
  steps: {
    aria: 'Build steps',
    current: 'Current step',
    upcoming: 'Not open yet',
    done: 'Completed',
    progress: 'Step {current} / {total}',
    labels: ['Case type', 'Components', 'On the roof', 'Generation', 'Quote'],
  },
  caseType: {
    kicker: 'Step 1',
    title: 'Choose a case type',
    lead: 'Homes and factories take different system sizes. Choose a case first — the next step places modules on the matching roof.',
    chosen: 'Selected',
    options: {
      residential: {
        name: 'Residential',
        subtitle: '住家',
        summary: 'Townhouses, detached homes, and apartment rooftops. The module count can be adjusted once this case is open.',
        points: ['Home rooftop', 'Household use', 'Adjustable modules'],
      },
      commercial: {
        name: 'Commercial & Industrial',
        subtitle: '廠房',
        summary: 'Factories, warehouses, and commercial buildings. Larger roofs, laid out as module arrays.',
        points: ['Large rooftop', 'Commercial use', 'Array layout'],
      },
    },
  },
  next: {
    kicker: 'Next up',
    title: 'Components and roof view',
    body: 'This space will hold the component list and the roof. You will add and remove modules, watch them land on the roof, and see kWp and estimated generation update together. It is only reserved for now.',
    badge: 'Coming next',
    locked: 'Choose Residential or Commercial & Industrial to match this preview to a case.',
    readyResidential: 'Residential is selected. The component list and roof view open in the next stage.',
    readyCommercial: 'Commercial & Industrial is selected. The component list and roof view open in the next stage.',
    componentsTitle: 'Component list',
    componentsHint: 'Modules and balance-of-system parts will be added here',
    roofTitle: 'Roof layout',
    roofHint: 'Modules will land in these slots',
    rows: ['PV modules', 'Inverter', 'Balance of system'],
  },
};

const translations: Record<Language, Messages> = {
  'zh-Hant': zhHant,
  en,
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Messages;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStoredLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'zh-Hant' || stored === 'en') return stored;
  } catch {
    // Private mode and blocked storage keep the Traditional Chinese default.
  }
  return 'zh-Hant';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(readStoredLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = translations[language].documentTitle;
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage failures; the in-memory language still applies.
    }
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({ language, setLanguage, t: translations[language] }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (!value) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return value;
}
