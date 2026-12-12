import { useReducer } from 'react';
import { COMPONENT_BY_ID, IMPACT, type CaseType } from '../config/components';
import type { Qty } from '../lib/calc';

export interface QuoteEntry {
  id: number;
  caseType: CaseType;
  qty: Qty;
  bill: number;
}

interface State {
  caseType: CaseType | null;
  qty: Qty;
  bill: number;
  quotes: QuoteEntry[];
}

type Action =
  | { type: 'setCase'; caseType: CaseType | null }
  | { type: 'inc'; id: string }
  | { type: 'dec'; id: string }
  | { type: 'setQty'; qty: Qty }
  | { type: 'setBill'; bill: number }
  | { type: 'clear' }
  | { type: 'addQuote' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'setCase': {
      if (action.caseType === state.caseType) return state;
      const bill = action.caseType ? IMPACT[action.caseType].defaultBill : state.bill;
      return { ...state, caseType: action.caseType, qty: action.caseType ? {} : state.qty, bill };
    }
    case 'inc': {
      const comp = COMPONENT_BY_ID[action.id];
      if (!comp) return state;
      const cur = state.qty[action.id] ?? 0;
      if (cur >= comp.maxQty) return state;
      const next = Math.min(comp.maxQty, cur + (comp.step ?? 1));
      const qty: Qty = { ...state.qty, [action.id]: next };
      // 同類別只能選一種型號：換掉其他型號 / exclusive category: replace the other model
      if (comp.exclusive && cur === 0) {
        for (const id of Object.keys(qty)) {
          if (id !== action.id && COMPONENT_BY_ID[id]?.category === comp.category) delete qty[id];
        }
      }
      return { ...state, qty };
    }
    case 'dec': {
      const comp = COMPONENT_BY_ID[action.id];
      const cur = state.qty[action.id] ?? 0;
      if (!comp || cur === 0) return state;
      const next = Math.max(0, cur - (comp.step ?? 1));
      const qty: Qty = { ...state.qty, [action.id]: next };
      if (next === 0) delete qty[action.id];
      return { ...state, qty };
    }
    case 'setQty':
      return { ...state, qty: { ...action.qty } };
    case 'setBill':
      return { ...state, bill: action.bill };
    case 'clear':
      return { ...state, qty: {} };
    case 'addQuote':
      if (!state.caseType || Object.keys(state.qty).length === 0) return state;
      return {
        ...state,
        quotes: [
          { id: (state.quotes[0]?.id ?? 0) + 1, caseType: state.caseType, qty: { ...state.qty }, bill: state.bill },
          ...state.quotes,
        ],
      };
  }
}

export function useBuild() {
  return useReducer(reducer, { caseType: null, qty: {}, bill: IMPACT.residential.defaultBill, quotes: [] });
}
