// Optional deep analysis with Claude. Runs only when the user has entered their own
// Anthropic API key in Settings and explicitly clicks the button.
// NOTE: the key is kept in this browser's localStorage and requests go straight from the
// browser to Anthropic – fine for a personal app running on your own machine,
// but never deploy this publicly with a key embedded.

import { catOf } from './categories.js';
import { FREQ, monthlyEquivalent, isActive, forecast, paymentsInfo, totalsMonthly } from './finance.js';

const SYSTEM = `אתה יועץ פיננסי אישי ישראלי, חד ומעשי. המשתמש משתמש באפליקציה "Fixed" לניהול הוצאות קבועות.
תקבל JSON עם ההכנסות וההוצאות הקבועות שלו ותחזית ל-12 חודשים (סכומים בשקלים).
כתוב בעברית, בטון חם וישיר. מבנה התשובה:
## תמונת מצב
2–3 משפטים.
## המלצות לחיסכון
3–6 המלצות קונקרטיות, כל אחת עם הערכת חיסכון חודשית בשקלים, מהגדולה לקטנה. התייחס לשוק הישראלי (ביטוחים, הר הביטוח, ספקי סלולר/אינטרנט, מחזור משכנתא/הלוואות) כשרלוונטי.
## הוצאות חריגות או חשודות
פריטים שנראים יקרים, כפולים או חריגים ביחס למקובל.
## תוכנית פעולה לחודש הקרוב
3 צעדים פשוטים.
אל תמציא נתונים שלא קיימים ב-JSON. השתמש ברשימות עם "- " ובהדגשות **כך**.`;

export function buildPayload(items, settings) {
  const today = new Date();
  const active = items.filter((i) => isActive(i, today));
  return {
    today: today.toISOString().slice(0, 10),
    monthlyTotals: totalsMonthly(items, today),
    startBalance: Number(settings.startBalance) || 0,
    items: active.map((i) => {
      const info = paymentsInfo(i, today);
      return {
        type: i.type === 'income' ? 'הכנסה' : 'הוצאה',
        name: i.name,
        category: catOf(i).label,
        amount: Number(i.amount),
        frequency: FREQ[i.frequency]?.label,
        monthlyEquivalent: Math.round(monthlyEquivalent(i)),
        previousAmount: i.previousAmount ? Number(i.previousAmount) : undefined,
        paymentsRemaining: info.remaining ?? undefined,
        endsOn: info.endDate ? info.endDate.toISOString().slice(0, 10) : undefined,
        notes: i.notes || undefined,
      };
    }),
    forecast: forecast(items, 12, settings.startBalance || 0, today).map((r) => ({
      month: r.label, income: r.income, expense: r.expense, net: r.net, balance: r.balance,
    })),
  };
}

export async function analyzeWithClaude(apiKey, items, settings) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

  try {
    const response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium' },
      system: SYSTEM,
      messages: [{ role: 'user', content: JSON.stringify(buildPayload(items, settings)) }],
    });

    if (response.stop_reason === 'refusal') {
      throw new Error('Claude סירב לבקשה. נסה שוב או שנה את הנתונים.');
    }
    const text = response.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();
    if (!text) throw new Error('התקבלה תשובה ריקה מ-Claude.');
    return text;
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) throw new Error('מפתח ה-API שגוי. בדוק אותו בהגדרות.');
    if (err instanceof Anthropic.PermissionDeniedError) throw new Error('למפתח אין הרשאה לבקשה הזו.');
    if (err instanceof Anthropic.RateLimitError) throw new Error('חרגת ממגבלת הבקשות. נסה שוב בעוד דקה.');
    if (err instanceof Anthropic.APIConnectionError) throw new Error('אין חיבור לשרת של Anthropic. בדוק את החיבור לאינטרנט.');
    if (err instanceof Anthropic.APIError) throw new Error(`שגיאת API (${err.status ?? '?'}): ${err.message}`);
    throw err;
  }
}
