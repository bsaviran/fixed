import { useMemo, useState } from 'react';
import { Modal } from './ui.jsx';
import { EXPENSE_CATS, INCOME_CATS } from '../lib/categories.js';
import { FREQ, paymentsInfo, toISO, monthlyEquivalent } from '../lib/finance.js';
import { ils, fmtDate } from '../lib/format.js';
import { newId } from '../store.jsx';

export default function ItemForm({ type, item, onSave, onClose }) {
  const cats = type === 'income' ? INCOME_CATS : EXPENSE_CATS;
  const [f, setF] = useState(() =>
    item
      ? { ...item, hasPayments: !!item.totalPayments, hasEnd: !!item.endDate }
      : {
          id: newId(),
          type,
          name: '',
          category: Object.keys(cats)[0],
          amount: '',
          frequency: 'monthly',
          chargeDay: new Date().getDate(),
          startDate: toISO(new Date()),
          hasPayments: false,
          totalPayments: '',
          hasEnd: false,
          endDate: '',
          previousAmount: '',
          notes: '',
        },
  );
  const [error, setError] = useState('');
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const clean = (s) => ({
    id: s.id,
    type: s.type,
    name: s.name.trim(),
    category: s.category,
    amount: Number(s.amount),
    frequency: s.frequency,
    chargeDay: Math.min(31, Math.max(1, Number(s.chargeDay) || 1)),
    startDate: s.startDate,
    totalPayments: s.hasPayments && Number(s.totalPayments) > 0 ? Number(s.totalPayments) : null,
    endDate: s.hasEnd && s.endDate ? s.endDate : null,
    previousAmount: Number(s.previousAmount) > 0 ? Number(s.previousAmount) : null,
    notes: (s.notes || '').trim(),
    paused: !!s.paused,
  });

  const preview = useMemo(() => {
    const c = clean(f);
    if (!c.amount || !c.startDate) return null;
    return { info: paymentsInfo(c), monthly: monthlyEquivalent(c) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f]);

  const submit = (e) => {
    e.preventDefault();
    const c = clean(f);
    if (!c.name) return setError('נא להזין שם');
    if (!(c.amount > 0)) return setError('נא להזין סכום חיובי');
    if (!c.startDate) return setError('נא לבחור תאריך התחלה');
    onSave(c);
    onClose();
  };

  const isIncome = type === 'income';
  return (
    <Modal title={item ? 'עריכה' : isIncome ? 'הכנסה חדשה' : 'הוצאה קבועה חדשה'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label className="field span-2">
          <span>שם</span>
          <input autoFocus value={f.name} onChange={set('name')} placeholder={isIncome ? 'למשל: משכורת' : 'למשל: ביטוח רכב'} />
        </label>

        <label className="field">
          <span>קטגוריה</span>
          <select value={f.category} onChange={set('category')}>
            {Object.entries(cats).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>סכום לחיוב (₪)</span>
          <input type="number" min="0" step="any" inputMode="decimal" value={f.amount} onChange={set('amount')} />
        </label>

        <label className="field">
          <span>תדירות</span>
          <select value={f.frequency} onChange={set('frequency')}>
            {Object.entries(FREQ).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>יום בחודש</span>
          <input type="number" min="1" max="31" value={f.chargeDay} onChange={set('chargeDay')} />
        </label>

        <label className="field span-2">
          <span>{isIncome ? 'תאריך הכנסה ראשונה' : 'תאריך החיוב הראשון'}</span>
          <input type="date" value={f.startDate} onChange={set('startDate')} />
        </label>

        <label className="check span-2">
          <input type="checkbox" checked={f.hasPayments} onChange={set('hasPayments')} />
          <span>מספר תשלומים מוגבל (הלוואה, עסקת תשלומים…)</span>
        </label>
        {f.hasPayments && (
          <label className="field span-2">
            <span>סה״כ תשלומים</span>
            <input type="number" min="1" value={f.totalPayments} onChange={set('totalPayments')} />
          </label>
        )}

        <label className="check span-2">
          <input type="checkbox" checked={f.hasEnd} onChange={set('hasEnd')} />
          <span>יש תאריך סיום (סוף פוליסה, סוף חוזה…)</span>
        </label>
        {f.hasEnd && (
          <label className="field span-2">
            <span>תאריך סיום</span>
            <input type="date" value={f.endDate || ''} onChange={set('endDate')} />
          </label>
        )}

        {!isIncome && (
          <label className="field span-2">
            <span>מחיר קודם (לא חובה – לזיהוי התייקרויות)</span>
            <input type="number" min="0" step="any" value={f.previousAmount || ''} onChange={set('previousAmount')} />
          </label>
        )}

        <label className="field span-2">
          <span>הערות</span>
          <textarea rows={2} value={f.notes} onChange={set('notes')} />
        </label>

        {preview && (
          <div className="form-preview span-2">
            <span>
              שווה ערך חודשי: <b>{ils(preview.monthly)}</b>
            </span>
            {preview.info.total != null && (
              <span>
                שולמו <b>{preview.info.made}</b> מתוך {preview.info.total} · נותרו <b>{preview.info.remaining}</b> (
                {ils(preview.info.remainingAmount)})
              </span>
            )}
            {preview.info.endDate && (
              <span>
                מסתיים: <b>{fmtDate(preview.info.endDate)}</b>
              </span>
            )}
          </div>
        )}

        {error && <div className="form-error span-2">{error}</div>}

        <div className="form-actions span-2">
          <button type="button" className="btn ghost" onClick={onClose}>
            ביטול
          </button>
          <button type="submit" className="btn primary">
            שמירה
          </button>
        </div>
      </form>
    </Modal>
  );
}
