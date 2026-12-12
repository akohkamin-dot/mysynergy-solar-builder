/**
 * 已儲存的報價配置（不含正在組裝、尚未加入報價單的草稿）。
 * Saved quote configurations only — the in-progress build is not stored.
 *
 * 鍵名帶版本，之後改格式就換鍵，避免讀到舊資料。
 * The key is versioned so a future shape can ship under a new key.
 */
import { COMPONENT_BY_ID, IMPACT, type CaseType } from '../config/components';
import type { Qty } from '../lib/calc';

export const QUOTE_STORAGE_KEY = 'mysynergy.solarBuilder.quotes.v1';

export interface QuoteEntry {
  id: number;
  caseType: CaseType;
  qty: Qty;
  bill: number;
}

const CASES = new Set<CaseType>(['residential', 'commercial']);

function isCaseType(value: unknown): value is CaseType {
  return typeof value === 'string' && CASES.has(value as CaseType);
}

/** 非負整數；不合法則回傳 null。Non-negative integer, or null when the value is unusable. */
function toNonNegativeInt(value: unknown): number | null {
  if (typeof value === 'boolean' || value === null || value === undefined) return null;
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < 0) return null;
  const qty = Math.floor(n);
  if (!Number.isSafeInteger(qty)) return null;
  return qty;
}

function sanitizeQty(raw: unknown, caseType: CaseType): Qty {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const qty: Qty = {};
  const exclusiveTaken = new Set<string>();
  for (const [id, value] of Object.entries(raw)) {
    const comp = COMPONENT_BY_ID[id];
    if (!comp || !comp.cases.includes(caseType)) continue;
    if (comp.exclusive && exclusiveTaken.has(comp.category)) continue;
    const n = toNonNegativeInt(value);
    if (n === null || n <= 0) continue;
    const capped = Math.min(n, comp.maxQty);
    if (capped <= 0) continue;
    qty[id] = capped;
    if (comp.exclusive) exclusiveTaken.add(comp.category);
  }
  return qty;
}

function sanitizeBill(value: unknown, caseType: CaseType): number {
  const { defaultBill, billRange } = IMPACT[caseType];
  const max = billRange[1];
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  // 負數或不是數字就回到該案件的預設電費；過大的數字夾到上限，避免摘要被撐爆。
  // Negative / non-numeric values fall back to the case default; huge values clamp to the range max.
  if (!Number.isFinite(n) || n < 0) return defaultBill;
  if (n > max) return max;
  return n;
}

function sanitizeEntry(raw: unknown, seenIds: Set<number>): QuoteEntry | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const entry = raw as Record<string, unknown>;
  if (!isCaseType(entry.caseType)) return null;
  const id = toNonNegativeInt(entry.id);
  if (id === null || seenIds.has(id)) return null;
  const qty = sanitizeQty(entry.qty, entry.caseType);
  if (Object.keys(qty).length === 0) return null;
  seenIds.add(id);
  return { id, caseType: entry.caseType, qty, bill: sanitizeBill(entry.bill, entry.caseType) };
}

/** 把讀到的 JSON 收成乾淨的報價清單；壞掉的整包或單筆都丟掉。 */
export function sanitizeStoredQuotes(raw: unknown): QuoteEntry[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<number>();
  const quotes: QuoteEntry[] = [];
  for (const item of raw) {
    const quote = sanitizeEntry(item, seenIds);
    if (quote) quotes.push(quote);
  }
  return quotes;
}

function readStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function loadQuotes(): QuoteEntry[] {
  const storage = readStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(QUOTE_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeStoredQuotes(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveQuotes(quotes: QuoteEntry[]): void {
  const storage = readStorage();
  if (!storage) return;
  try {
    const payload = quotes.map((q) => ({
      id: q.id,
      caseType: q.caseType,
      qty: { ...q.qty },
      bill: q.bill,
    }));
    storage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* 私密瀏覽、容量滿了、或被停用 — 這一輪只留在記憶體 */
  }
}

export function clearStoredQuotes(): void {
  const storage = readStorage();
  if (!storage) return;
  try {
    storage.removeItem(QUOTE_STORAGE_KEY);
  } catch {
    /* storage unavailable — ignore */
  }
}
