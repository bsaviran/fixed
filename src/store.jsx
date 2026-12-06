import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { toISO } from './lib/finance.js';
import { requestPersist } from './lib/persist.js';

const KEY = 'fixed-data-v1';

export const DEFAULT_SETTINGS = {
  userName: '',
  alertDays: 3,
  startBalance: 0,
  apiKey: '',
  browserNotifications: false,
  theme: 'dark', // 'dark' | 'light' | 'system'
};

const uid = () => Math.random().toString(36).slice(2, 10);

/** Demo data, dated relative to today so the alerts and forecast always look alive. */
export function sampleItems() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = (yy, mm, dd = 1) => toISO(new Date(yy, mm, dd));
  const gym = new Date(y, m, now.getDate() + 12); // yearly renewal ~12 days from now
  const E = (o) => ({ id: uid(), type: 'expense', frequency: 'monthly', ...o });
  const I = (o) => ({ id: uid(), type: 'income', frequency: 'monthly', ...o });
  return [
    I({ name: 'משכורת', category: 'salary', amount: 18500, chargeDay: 10, startDate: d(y - 2, 0, 10) }),
    I({ name: 'פרילנס – עיצוב', category: 'side', amount: 2500, chargeDay: 15, startDate: d(y - 1, 5, 15) }),

    E({ name: 'שכר דירה', category: 'housing', amount: 5200, chargeDay: 1, startDate: d(y - 1, 7, 1) }),
    E({ name: 'ארנונה', category: 'housing', amount: 680, frequency: 'bimonthly', chargeDay: 5, startDate: d(y - 1, 0, 5) }),
    E({ name: 'ועד בית', category: 'housing', amount: 250, chargeDay: 1, startDate: d(y - 1, 7, 1) }),
    E({ name: 'הלוואת רכב', category: 'loans', amount: 1450, chargeDay: 2, startDate: d(y - 3, m + 3, 2), totalPayments: 36 }),
    E({ name: 'הלוואה מהבנק', category: 'loans', amount: 900, chargeDay: 10, startDate: d(y - 1, m, 10), totalPayments: 24 }),
    E({ name: 'ביטוח רכב (מקיף + חובה)', category: 'insurance', amount: 3600, frequency: 'yearly', chargeDay: 15, startDate: d(y - 1, m + 1, 15), endDate: d(y, m + 1, 14) }),
    E({ name: 'ביטוח בריאות פרטי', category: 'insurance', amount: 210, chargeDay: 1, startDate: d(y - 3, 2, 1) }),
    E({ name: 'ביטוח בריאות קבוצתי', category: 'insurance', amount: 95, chargeDay: 1, startDate: d(y - 2, 4, 1) }),
    E({ name: 'ביטוח חיים', category: 'insurance', amount: 140, chargeDay: 1, startDate: d(y - 4, 0, 1) }),
    E({ name: 'Netflix', category: 'subscriptions', amount: 70, previousAmount: 55, chargeDay: 8, startDate: d(y - 3, 0, 8) }),
    E({ name: 'Disney+', category: 'subscriptions', amount: 40, chargeDay: 12, startDate: d(y - 1, 3, 12) }),
    E({ name: 'Spotify', category: 'subscriptions', amount: 23, chargeDay: 18, startDate: d(y - 2, 0, 18) }),
    E({ name: 'iCloud', category: 'subscriptions', amount: 13, chargeDay: 22, startDate: d(y - 2, 0, 22) }),
    E({ name: 'מנוי חדר כושר', category: 'subscriptions', amount: 2400, frequency: 'yearly', chargeDay: gym.getDate(), startDate: d(gym.getFullYear() - 1, gym.getMonth(), gym.getDate()) }),
    E({ name: 'דלק', category: 'car', amount: 900, chargeDay: 2, startDate: d(y - 2, 0, 2) }),
    E({ name: 'טסט ורישוי רכב', category: 'car', amount: 1400, frequency: 'yearly', chargeDay: 10, startDate: d(y - 1, m + 4, 10) }),
    E({ name: 'חשמל', category: 'utilities', amount: 450, frequency: 'bimonthly', chargeDay: 20, startDate: d(y - 1, 1, 20) }),
    E({ name: 'מים', category: 'utilities', amount: 320, frequency: 'quarterly', chargeDay: 25, startDate: d(y - 1, 1, 25) }),
    E({ name: 'סלולר', category: 'utilities', amount: 59, chargeDay: 9, startDate: d(y - 1, 0, 9) }),
    E({ name: 'אינטרנט סיבים', category: 'utilities', amount: 99, chargeDay: 9, startDate: d(y - 1, 0, 9) }),
    E({ name: 'גן ילדים', category: 'education', amount: 2800, chargeDay: 1, startDate: d(y, m - 3, 1), totalPayments: 11 }),
  ];
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      return {
        items: data.items || [],
        settings: { ...DEFAULT_SETTINGS, ...data.settings },
        dismissed: data.dismissed || [],
        isDemo: !!data.isDemo,
      };
    }
  } catch {
    /* fall through to a fresh start */
  }
  // First visit: start empty. Demo data is loaded only when the user asks for it.
  return { items: [], settings: { ...DEFAULT_SETTINGS }, dismissed: [], isDemo: false };
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(load);

  // Once there is real data to protect, ask the browser to keep it permanently.
  const hasData = state.items.length > 0;
  useEffect(() => {
    if (hasData) requestPersist();
  }, [hasData]);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const api = useMemo(
    () => ({
      ...state,
      saveItem: (item) =>
        setState((s) => {
          const exists = s.items.some((i) => i.id === item.id);
          return {
            ...s,
            items: exists ? s.items.map((i) => (i.id === item.id ? item : i)) : [...s.items, { ...item, id: item.id || uid() }],
          };
        }),
      deleteItem: (id) => setState((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) })),
      togglePause: (id) =>
        setState((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, paused: !i.paused } : i)) })),
      updateSettings: (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
      dismissAlert: (id) => setState((s) => ({ ...s, dismissed: [...s.dismissed, id].slice(-300) })),
      restoreAlerts: () => setState((s) => ({ ...s, dismissed: [] })),
      replaceAll: (data) =>
        setState({ items: data.items || [], settings: { ...DEFAULT_SETTINGS, ...data.settings }, dismissed: [], isDemo: false }),
      loadDemo: () => setState((s) => ({ ...s, items: sampleItems(), dismissed: [], isDemo: true })),
      clearAll: () => setState((s) => ({ ...s, items: [], dismissed: [], isDemo: false })),
    }),
    [state],
  );

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
export const newId = uid;
