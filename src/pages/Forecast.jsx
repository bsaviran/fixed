import { useMemo, useState } from 'react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { useStore } from '../store.jsx';
import { Card, PageHeader, StatCard, ChartTooltip } from '../components/ui.jsx';
import { forecast, chargesInMonth } from '../lib/finance.js';
import { ils, monthLabel } from '../lib/format.js';

export default function Forecast() {
  const { items, settings, updateSettings } = useStore();
  const [open, setOpen] = useState(null);
  const today = new Date();
  const fc = useMemo(() => forecast(items, 12, settings.startBalance || 0, today), [items, settings.startBalance]); // eslint-disable-line react-hooks/exhaustive-deps

  const totalNet = fc.reduce((a, r) => a + r.net, 0);
  const worst = fc.reduce((a, r) => (r.net < a.net ? r : a), fc[0]);
  const best = fc.reduce((a, r) => (r.net > a.net ? r : a), fc[0]);
  const chart = fc.map((r) => ({ ...r, expenseNeg: r.expense }));

  return (
    <>
      <PageHeader title="תחזית פיננסית" subtitle="כמה כסף צפוי להישאר לך בכל חודש בשנה הקרובה – על בסיס ההכנסות וההוצאות הקבועות">
        <label className="inline-field">
          <span>יתרת פתיחה בעו״ש</span>
          <input
            type="number"
            value={settings.startBalance}
            onChange={(e) => updateSettings({ startBalance: Number(e.target.value) || 0 })}
          />
        </label>
      </PageHeader>

      <div className="stats">
        <StatCard label="צפוי להישאר בשנה" value={ils(totalNet)} tone={totalNet >= 0 ? 'accent' : 'neg'} />
        <StatCard label="יתרה בעוד 12 חודשים" value={ils(fc[fc.length - 1]?.balance)} tone="neutral" />
        <StatCard label="החודש הכי לחוץ" value={worst?.label} sub={`נשאר ${ils(worst?.net)}`} tone="warn" />
        <StatCard label="החודש הכי נוח" value={best?.label} sub={`נשאר ${ils(best?.net)}`} tone="pos" />
      </div>

      <Card title="הכנסות, הוצאות ויתרה מצטברת">
        <ResponsiveContainer width="100%" height={340}>
          <ComposedChart data={chart} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
            <XAxis dataKey="label" reversed tick={{ fill: '#8b93b0', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis orientation="right" tick={{ fill: '#8b93b0', fontSize: 11 }} axisLine={false} tickLine={false} width={60} tickFormatter={(v) => `${Math.round(v / 1000)}K`} />
            <Tooltip content={<ChartTooltip formatter={ils} />} cursor={{ fill: 'rgba(255,255,255,.04)' }} />
            <Legend wrapperStyle={{ direction: 'rtl', fontSize: 13 }} />
            <ReferenceLine y={0} stroke="rgba(255,255,255,.2)" />
            <Bar dataKey="income" name="הכנסות" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={22} />
            <Bar dataKey="expenseNeg" name="הוצאות" fill="#f87171" radius={[6, 6, 0, 0]} maxBarSize={22} />
            <Line type="monotone" dataKey="balance" name="יתרה מצטברת" stroke="#fbbf24" strokeWidth={2.5} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </Card>

      <Card title="פירוט חודשי">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>חודש</th>
                <th>הכנסות</th>
                <th>הוצאות</th>
                <th>נשאר</th>
                <th>יתרה מצטברת</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {fc.map((r) => {
                const key = `${r.y}-${r.m}`;
                const isOpen = open === key;
                return (
                  <FragmentRow key={key} r={r} isOpen={isOpen} onToggle={() => setOpen(isOpen ? null : key)} items={items} />
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function FragmentRow({ r, isOpen, onToggle, items }) {
  const charges = isOpen ? chargesInMonth(items, r.y, r.m) : [];
  return (
    <>
      <tr className={`clickable ${r.net < 0 ? 'row-neg' : ''}`} onClick={onToggle}>
        <td>
          <b>{monthLabel(r.y, r.m)}</b>
        </td>
        <td className="pos">{ils(r.income)}</td>
        <td className="neg">{ils(r.expense)}</td>
        <td className={r.net >= 0 ? 'pos' : 'neg'}>
          <b>{ils(r.net)}</b>
        </td>
        <td className={r.balance >= 0 ? '' : 'neg'}>{ils(r.balance)}</td>
        <td className="muted">{isOpen ? '▲' : '▼'}</td>
      </tr>
      {isOpen && (
        <tr className="detail-row">
          <td colSpan={6}>
            <div className="detail-chips">
              {charges.map((c) => (
                <span key={c.item.id} className={`chip ${c.item.type === 'income' ? 'chip-pos' : ''}`}>
                  {c.date.getDate()}/{c.date.getMonth() + 1} · {c.item.name} · {ils(c.amount)}
                </span>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
