// Local "smart" insights engine: savings recommendations and anomaly detection.
// Runs fully in the browser; no data leaves the device.

import {
  isActive, monthlyEquivalent, stepOf, sum, forecast, paymentsInfo, daysBetween, startOfDay, amountOf,
} from './finance.js';
import { EXPENSE_CATS } from './categories.js';
import { ils, pct, fmtDate } from './format.js';

const STREAMING = /netflix|נטפליקס|disney|דיסני|hbo|apple ?tv|yes|hot|amazon|prime|paramount|sting|סטינג|next ?tv|פרטנר ?tv|סלקום ?tv|youtube|יוטיוב/i;
const HEALTH = /בריאות|health|שב"ן|משלים|שיניים/i;

const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

export function buildInsights(items, settings, today = new Date()) {
  const t = startOfDay(today);
  const active = items.filter((i) => isActive(i, t));
  const exp = active.filter((i) => i.type === 'expense');
  const inc = active.filter((i) => i.type === 'income');
  const mExp = sum(exp.map(monthlyEquivalent));
  const mInc = sum(inc.map(monthlyEquivalent));
  const out = [];
  const catTotal = (c) => sum(exp.filter((i) => i.category === c).map(monthlyEquivalent));

  // 1. Fixed-expense ratio
  if (mInc === 0) {
    out.push({ type: 'warning', title: 'לא הוגדרו הכנסות', desc: 'הוסף את המשכורת וההכנסות הנוספות כדי לקבל תחזית והמלצות מדויקות.' });
  } else {
    const r = mExp / mInc;
    if (r > 0.85) {
      out.push({ type: 'warning', title: `ההוצאות הקבועות הן ${pct(r)} מההכנסה`, desc: `נשארים רק ${ils(mInc - mExp)} בחודש להוצאות משתנות וחיסכון. מומלץ לשאוף לפחות מ-60%.` });
    } else if (r > 0.6) {
      out.push({ type: 'tip', title: `ההוצאות הקבועות הן ${pct(r)} מההכנסה`, desc: `זה גבוה מהיעד המומלץ (50%–60%). הורדה של ${ils(mExp - mInc * 0.6)} בחודש תביא אותך ליעד.` });
    } else {
      out.push({ type: 'positive', title: `יחס בריא: ${pct(r)} מההכנסה הולכים להוצאות קבועות`, desc: `נשארים ${ils(mInc - mExp)} בחודש. שקול להעביר הוראת קבע של ${ils((mInc - mExp) * 0.3)} לחיסכון מיד עם קבלת המשכורת.`, impact: 0 });
    }
  }

  // 2. Subscriptions
  const subs = exp.filter((i) => i.category === 'subscriptions');
  const subsTotal = sum(subs.map(monthlyEquivalent));
  if (subs.length >= 3) {
    out.push({
      type: 'saving',
      title: `${subs.length} מנויים פעילים: ${ils(subsTotal)} בחודש (${ils(subsTotal * 12)} בשנה)`,
      desc: `עבור על הרשימה ושאל: "השתמשתי בזה בחודש האחרון?" ביטול של המנויים הפחות בשימוש יכול לחסוך כשליש.`,
      impact: subsTotal * 0.3,
    });
  }
  const streams = subs.filter((i) => STREAMING.test(i.name));
  if (streams.length >= 2) {
    const cheapest = Math.min(...streams.map(monthlyEquivalent));
    out.push({
      type: 'saving',
      title: `${streams.length} שירותי סטרימינג במקביל`,
      desc: `${streams.map((s) => s.name).join(', ')}. אפשר להחזיק אחד בכל פעם ולהחליף כל חודש-חודשיים – בלי לוותר על תוכן.`,
      impact: cheapest,
    });
  }

  // 3. Duplicate health insurance
  const health = exp.filter((i) => i.category === 'insurance' && HEALTH.test(i.name));
  if (health.length >= 2) {
    out.push({
      type: 'saving',
      title: 'חשד לכפל ביטוחי בריאות',
      desc: `נמצאו ${health.length} ביטוחי בריאות: ${health.map((h) => h.name).join(', ')}. כפל ביטוחי הוא תופעה נפוצה – בדוק באתר "הר הביטוח" ובטל את המיותר.`,
      impact: Math.min(...health.map(monthlyEquivalent)),
    });
  }

  // 4. Insurance share
  const insTotal = catTotal('insurance');
  if (mInc && insTotal / mInc > 0.08) {
    out.push({
      type: 'saving',
      title: `ביטוחים: ${ils(insTotal)} בחודש (${pct(insTotal / mInc)} מההכנסה)`,
      desc: 'השוואת הצעות מכמה חברות לפני החידוש חוסכת לרוב 10%–20%. התקשר לחברה הנוכחית ובקש "שימור לקוח".',
      impact: insTotal * 0.15,
    });
  }

  // 5. Loans
  const loans = exp.filter((i) => i.category === 'loans');
  const loanTotal = sum(loans.map(monthlyEquivalent));
  if (mInc && loanTotal / mInc > 0.3) {
    out.push({ type: 'warning', title: `החזרי הלוואות: ${pct(loanTotal / mInc)} מההכנסה`, desc: 'יחס החזר מעל 30% נחשב גבוה. שקול איחוד הלוואות או מחזור בריבית נמוכה יותר.' });
  } else if (loans.length >= 2) {
    out.push({ type: 'tip', title: `${loans.length} הלוואות פעילות`, desc: 'בדוק אם אפשר לאחד אותן להלוואה אחת בריבית נמוכה יותר – לרוב זה מוזיל את ההחזר החודשי.', impact: loanTotal * 0.05 });
  }
  for (const l of loans) {
    const info = paymentsInfo(l, t);
    if (info.endDate && daysBetween(t, info.endDate) <= 180 && !info.finished) {
      out.push({
        type: 'positive',
        title: `${l.name} מסתיימת ב-${fmtDate(info.endDate)}`,
        desc: `יתפנו ${ils(monthlyEquivalent(l))} בחודש. המלצה: כשזה קורה, הפנה את אותו סכום ישר לחיסכון – לא תרגיש בהבדל.`,
      });
    }
  }

  // 6. Price increases
  for (const i of exp) {
    const prev = Number(i.previousAmount);
    if (prev && amountOf(i) > prev) {
      const rise = (amountOf(i) - prev) / prev;
      out.push({
        type: 'anomaly',
        title: `${i.name} התייקר ב-${pct(rise)}`,
        desc: `מ-${ils(prev)} ל-${ils(amountOf(i))}. כדאי לבדוק אם יש מסלול זול יותר או לאיים בעזיבה.`,
        impact: (amountOf(i) - prev) / stepOf(i),
      });
    }
  }

  // 7. Outliers within a category
  for (const cat of Object.keys(EXPENSE_CATS)) {
    const list = exp.filter((i) => i.category === cat);
    if (list.length < 4) continue;
    const med = median(list.map(monthlyEquivalent));
    for (const i of list) {
      if (med > 0 && monthlyEquivalent(i) > med * 3) {
        out.push({ type: 'anomaly', title: `הוצאה חריגה: ${i.name}`, desc: `${ils(monthlyEquivalent(i))} בחודש – פי ${(monthlyEquivalent(i) / med).toFixed(1)} מהחציון בקטגוריית ${EXPENSE_CATS[cat].label}.` });
      }
    }
  }

  // 8. Spiky months -> sinking fund
  const fc = forecast(items, 12, 0, t);
  const avgExp = sum(fc.map((r) => r.expense)) / fc.length;
  const spikes = fc.filter((r) => r.expense > avgExp * 1.2);
  if (spikes.length) {
    out.push({
      type: 'anomaly',
      title: spikes.length === 1 ? `חודש אחד עם הוצאות חריגות בשנה הקרובה: ${spikes[0].label}` : `${spikes.length} חודשים עם הוצאות חריגות בשנה הקרובה`,
      desc: spikes.map((s) => `${s.label}: ${ils(s.expense)} (+${pct(s.expense / avgExp - 1)})`).join(' · '),
    });
  }
  const nonMonthly = exp.filter((i) => stepOf(i) > 1);
  if (nonMonthly.length) {
    const fund = sum(nonMonthly.map(monthlyEquivalent));
    out.push({
      type: 'tip',
      title: `פתח "קופה" לתשלומים לא-חודשיים: ${ils(fund)} בחודש`,
      desc: `יש לך ${nonMonthly.length} תשלומים דו-חודשיים/רבעוניים/שנתיים. הפרשה קבועה של ${ils(fund)} בחודש תמנע הפתעות בחודשים העמוסים.`,
    });
  }

  return out;
}
