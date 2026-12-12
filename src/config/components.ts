import type { CaseType } from '../types/solar';

export type { CaseType };

/** Shape the existing build reducer already reads. The catalog itself comes later. */
export interface CatalogItem {
  maxQty: number;
  step?: number;
  exclusive?: boolean;
  category: string;
}

export const COMPONENT_BY_ID: Record<string, CatalogItem> = {};

/**
 * Electricity-bill defaults the existing reducer copies when the case changes.
 * Zero keeps that path type-safe without publishing a tariff in this feature.
 */
export const IMPACT: Record<CaseType, { defaultBill: number }> = {
  residential: { defaultBill: 0 },
  commercial: { defaultBill: 0 },
};
