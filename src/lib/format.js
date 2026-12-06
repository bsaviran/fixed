export const HE_MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];
export const HE_DAYS_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

const ilsFmt = new Intl.NumberFormat('he-IL', {
  style: 'currency',
  currency: 'ILS',
  maximumFractionDigits: 0,
});

export const ils = (n) => ilsFmt.format(Math.round(Number(n) || 0));

export const pct = (n) => `${Math.round((Number(n) || 0) * 100)}%`;

export const fmtDate = (d) =>
  d ? d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: '2-digit' }) : '—';

export const fmtDayMonth = (d) =>
  d ? d.toLocaleDateString('he-IL', { day: 'numeric', month: 'long' }) : '—';

export const monthLabel = (y, m) => `${HE_MONTHS[m]} ${y}`;
export const monthShort = (y, m) => `${HE_MONTHS[m].slice(0, 3)}׳ ${String(y).slice(2)}`;

export function daysLabel(d) {
  if (d === 0) return 'היום';
  if (d === 1) return 'מחר';
  if (d < 0) return `לפני ${-d} ימים`;
  return `בעוד ${d} ימים`;
}
