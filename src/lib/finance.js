// Core financial calculations for recurring items.
// An item: { id, type: 'expense'|'income', name, category, amount, frequency,
//            chargeDay, startDate 'YYYY-MM-DD', totalPayments?, endDate?, previousAmount?, paused?, notes? }

import { monthShort } from './format.js';

export const FREQ = {
  monthly: { label: 'חודשי', step: 1 },
  bimonthly: { label: 'דו-חודשי', step: 2 },
  quarterly: { label: 'רבעוני', step: 3 },
  yearly: { label: 'שנתי', step: 12 },
};

export const stepOf = (item) => FREQ[item.frequency]?.step || 1;
export const amountOf = (item) => Number(item.amount) || 0;
export const monthlyEquivalent = (item) => amountOf(item) / stepOf(item);

export function parseDate(s) {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  if (!y || !m) return null;
  return new Date(y, m - 1, d || 1);
}

export function toISO(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400000);

const mIdx = (y, m) => y * 12 + m;
export function addMonths(y, m, k) {
  const t = mIdx(y, m) + k;
  return [Math.floor(t / 12), ((t % 12) + 12) % 12];
}

export function chargeDateFor(item, y, m) {
  const last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(Number(item.chargeDay) || 1, last));
}

/** Index (0-based) of the payment that falls in month (y, m), or -1 if none. */
export function occurrenceIndex(item, y, m) {
  const s = parseDate(item.startDate);
  if (!s) return -1;
  const diff = mIdx(y, m) - mIdx(s.getFullYear(), s.getMonth());
  const step = stepOf(item);
  if (diff < 0 || diff % step !== 0) return -1;
  const idx = diff / step;
  if (item.totalPayments && idx >= Number(item.totalPayments)) return -1;
  const end = parseDate(item.endDate);
  if (end && chargeDateFor(item, y, m) > end) return -1;
  return idx;
}

export function chargesInMonth(items, y, m) {
  const out = [];
  for (const item of items) {
    if (item.paused) continue;
    const index = occurrenceIndex(item, y, m);
    if (index >= 0) out.push({ item, index, date: chargeDateFor(item, y, m), amount: amountOf(item) });
  }
  return out.sort((a, b) => a.date - b.date);
}

export function monthSummary(items, y, m) {
  let income = 0;
  let expense = 0;
  const byCat = {};
  for (const c of chargesInMonth(items, y, m)) {
    if (c.item.type === 'income') income += c.amount;
    else {
      expense += c.amount;
      byCat[c.item.category] = (byCat[c.item.category] || 0) + c.amount;
    }
  }
  return { y, m, income, expense, net: income - expense, byCat, label: monthShort(y, m) };
}

/** Month-by-month projection, starting from the month of `from`. */
export function forecast(items, months = 12, startBalance = 0, from = new Date(), offset = 0) {
  let balance = Number(startBalance) || 0;
  const rows = [];
  for (let k = 0; k < months; k++) {
    const [y, m] = addMonths(from.getFullYear(), from.getMonth(), k + offset);
    const s = monthSummary(items, y, m);
    balance += s.net;
    rows.push({ ...s, balance });
  }
  return rows;
}

/** Payment progress: how many were paid, how many remain, when the commitment ends. */
export function paymentsInfo(item, today = new Date()) {
  const s = parseDate(item.startDate);
  const step = stepOf(item);
  const total = item.totalPayments ? Number(item.totalPayments) : null;
  const end = parseDate(item.endDate);
  const t = startOfDay(today);
  let made = 0;
  if (s) {
    for (let k = 0; k < 1200; k++) {
      if (total && k >= total) break;
      const [y, m] = addMonths(s.getFullYear(), s.getMonth(), k * step);
      const d = chargeDateFor(item, y, m);
      if ((end && d > end) || d > t) break;
      made++;
    }
  }
  let endDate = null;
  if (total && s) {
    const [y, m] = addMonths(s.getFullYear(), s.getMonth(), (total - 1) * step);
    endDate = chargeDateFor(item, y, m);
  }
  if (end && (!endDate || end < endDate)) endDate = end;
  const remaining = total != null ? Math.max(total - made, 0) : null;
  return {
    made,
    total,
    remaining,
    endDate,
    remainingAmount: remaining != null ? remaining * amountOf(item) : null,
    progress: total ? made / total : null,
    finished: (total != null && remaining === 0) || (end != null && end < t),
  };
}

export function nextCharge(item, from = new Date()) {
  if (item.paused) return null;
  const t = startOfDay(from);
  for (let k = 0; k < 26; k++) {
    const [y, m] = addMonths(t.getFullYear(), t.getMonth(), k);
    if (occurrenceIndex(item, y, m) >= 0) {
      const d = chargeDateFor(item, y, m);
      if (d >= t) return d;
    }
  }
  return null;
}

export const isActive = (item, today = new Date()) => !item.paused && nextCharge(item, today) != null;

export function totalsMonthly(items, today = new Date()) {
  let income = 0;
  let expense = 0;
  for (const it of items) {
    if (!isActive(it, today)) continue;
    if (it.type === 'income') income += monthlyEquivalent(it);
    else expense += monthlyEquivalent(it);
  }
  return { income, expense, net: income - expense };
}

export const sum = (arr) => arr.reduce((a, b) => a + b, 0);
