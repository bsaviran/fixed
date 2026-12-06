import {
  nextCharge, paymentsInfo, daysBetween, startOfDay, stepOf, monthlyEquivalent, forecast, toISO, amountOf,
} from './finance.js';
import { ils, fmtDate, daysLabel } from './format.js';

const LEVEL_ORDER = { high: 0, medium: 1, low: 2 };

export function buildAlerts(items, settings, today = new Date()) {
  const t = startOfDay(today);
  const days = Number(settings.alertDays ?? 3);
  const out = [];

  for (const it of items) {
    if (it.paused) continue;
    const next = nextCharge(it, t);

    if (next && it.type === 'expense') {
      const d = daysBetween(t, next);
      if (d <= days) {
        out.push({
          id: `charge-${it.id}-${toISO(next)}`,
          kind: 'charge',
          level: d === 0 ? 'high' : 'medium',
          title: `${daysLabel(d)} יורד: ${it.name}`,
          desc: `${ils(amountOf(it))} · ${fmtDate(next)}`,
          date: next,
        });
      } else if (stepOf(it) >= 12 && d <= 30) {
        out.push({
          id: `renewal-${it.id}-${toISO(next)}`,
          kind: 'renewal',
          level: 'medium',
          title: `חידוש שנתי מתקרב: ${it.name}`,
          desc: `חיוב של ${ils(amountOf(it))} ב-${fmtDate(next)} (${daysLabel(d)}). זה הזמן לבדוק אם עדיין צריך, או להתמקח על המחיר.`,
          date: next,
        });
      }
    }

    const info = paymentsInfo(it, t);
    if (info.endDate) {
      const d = daysBetween(t, info.endDate);
      if (d >= 0 && d <= 60) {
        if (it.category === 'insurance') {
          out.push({
            id: `insurance-${it.id}-${toISO(info.endDate)}`,
            kind: 'insurance',
            level: 'high',
            title: `הביטוח מסתיים: ${it.name}`,
            desc: `הפוליסה מסתיימת ${daysLabel(d)} (${fmtDate(info.endDate)}). מומלץ להשוות הצעות לפני החידוש.`,
            date: info.endDate,
          });
        } else {
          const verb = it.type === 'income' ? 'הכנסה מסתיימת' : 'התחייבות מסתיימת';
          out.push({
            id: `ending-${it.id}-${toISO(info.endDate)}`,
            kind: 'ending',
            level: it.type === 'income' ? 'high' : 'low',
            title: `${verb}: ${it.name}`,
            desc:
              it.type === 'income'
                ? `ההכנסה של ${ils(monthlyEquivalent(it))} בחודש תיפסק ב-${fmtDate(info.endDate)}.`
                : `התשלום האחרון ב-${fmtDate(info.endDate)}${info.remaining != null ? ` · נותרו ${info.remaining} תשלומים` : ''}. יתפנו ${ils(monthlyEquivalent(it))} בחודש 🎉`,
            date: info.endDate,
          });
        }
      }
    }
  }

  const fc = forecast(items, 12, settings.startBalance || 0, t);
  const deficit = fc.find((r) => r.net < 0);
  if (deficit) {
    out.push({
      id: `deficit-${deficit.y}-${deficit.m}`,
      kind: 'deficit',
      level: 'high',
      title: `צפוי גירעון ב${deficit.label}`,
      desc: `ההוצאות הקבועות באותו חודש יעלו על ההכנסות ב-${ils(-deficit.net)}.`,
      date: new Date(deficit.y, deficit.m, 1),
    });
  }
  const negBal = fc.find((r) => r.balance < 0);
  if (negBal && Number(settings.startBalance)) {
    out.push({
      id: `overdraft-${negBal.y}-${negBal.m}`,
      kind: 'deficit',
      level: 'high',
      title: `היתרה צפויה לרדת למינוס ב${negBal.label}`,
      desc: `יתרה צפויה: ${ils(negBal.balance)}`,
      date: new Date(negBal.y, negBal.m, 1),
    });
  }

  return out.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.date - b.date);
}
