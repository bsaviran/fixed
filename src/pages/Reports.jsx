import { useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { useStore } from '../store.jsx';
import { Card, PageHeader, ChartTooltip } from '../components/ui.jsx';
import { forecast, addMonths, monthSummary } from '../lib/finance.js';
import { EXPENSE_CATS } from '../lib/categories.js';
import { ils, pct, monthLabel } from '../lib/format.js';

export default function Reports() {
  const { items } = useStore();
  const today = new Date();
  const y0 = today.getFullYear();
  const m0 = today.getMonth();

  // 6 months back + current + 5 ahead
  const months = useMemo(() => forecast(items, 12, 0, today, -6), [items]); // eslint-disable-line react-hooks/exhaustive-deps
  const activeCats = Object.keys(EXPENSE_CATS).filter((k) => months.some((r) => r.byCat[k]));
  const stacked = months.map((r) => ({ label: r.label, ...Object.fromEntries(activeCats.map((k) => [k, Math.round(r.byCat[k] || 0)])) }));

  const options = months.map((r) => ({ key: `${r.y}-${r.m}`, y: r.y, m: r.m }));
  const [prevA, prevB] = [addMonths(y0, m0, -1), [y0, m0]];
  const [a, setA] = useState(`${prevA[0]}-${prevA[1]}`);
  const [b, setB] = useState(`${prevB[0]}-${prevB[1]}`);
  const parse = (k) => k.split('-').map(Number);
  const A = monthSummary(items, ...parse(a));
  const B = monthSummary(items, ...parse(b));
  const cmpCats = Object.keys(EXPENSE_CATS).filter((k) => A.byCat[k] || B.byCat[k]);

  const yearTotal = months.reduce((s, r) => s + r.expense, 0);
  const avg = yearTotal / months.length;

  return (
    <>
      <PageHeader title="דוחות וגרפים" subtitle="השוואת הוצאות בין חודשים ופילוח לפי קטגוריות" />

      <Card title="הוצאות לפי קטגוריה – 12 חודשים" action={<span className="muted">ממוצע חודשי: <b>{ils(avg)}</b></span>}>
        <ResponsiveContainer width="100%" height={340}>
          <BarChart data={stacked} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
            <XAxis dataKey="label" reversed tick={{ fill: '#8b93b0', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis orientation="right" tick={{ fill: '#8b93b0', fontSize: 11 }} axisLine={false} tickLine={false} width={60} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
            <Tooltip content={<ChartTooltip formatter={ils} />} cursor={{ fill: 'rgba(255,255,255,.04)' }} />
            <Legend wrapperStyle={{ direction: 'rtl', fontSize: 13 }} />
            {activeCats.map((k, i) => (
              <Bar
                key={k}
                dataKey={k}
                name={EXPENSE_CATS[k].label}
                stackId="a"
                fill={EXPENSE_CATS[k].color}
                maxBarSize={38}
                radius={i === activeCats.length - 1 ? [6, 6, 0, 0] : 0}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card
        title="השוואה בין חודשים"
        action={
          <div className="compare-pick">
            <select value={a} onChange={(e) => setA(e.target.value)}>
              {options.map((o) => (
                <option key={o.key} value={o.key}>
                  {monthLabel(o.y, o.m)}
                </option>
              ))}
            </select>
            <span className="muted">מול</span>
            <select value={b} onChange={(e) => setB(e.target.value)}>
              {options.map((o) => (
                <option key={o.key} value={o.key}>
                  {monthLabel(o.y, o.m)}
                </option>
              ))}
            </select>
          </div>
        }
      >
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>קטגוריה</th>
                <th>{monthLabel(A.y, A.m)}</th>
                <th>{monthLabel(B.y, B.m)}</th>
                <th>שינוי</th>
              </tr>
            </thead>
            <tbody>
              {cmpCats.map((k) => (
                <CmpRow key={k} label={EXPENSE_CATS[k].label} color={EXPENSE_CATS[k].color} a={A.byCat[k] || 0} b={B.byCat[k] || 0} />
              ))}
              <CmpRow label="סה״כ הוצאות" a={A.expense} b={B.expense} bold />
              <CmpRow label="הכנסות" a={A.income} b={B.income} positiveIsGood />
              <CmpRow label="נשאר" a={A.net} b={B.net} positiveIsGood bold />
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function CmpRow({ label, color, a, b, bold, positiveIsGood }) {
  const diff = b - a;
  const rel = a ? diff / Math.abs(a) : null;
  const good = positiveIsGood ? diff > 0 : diff < 0;
  const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus;
  return (
    <tr className={bold ? 'bold' : ''}>
      <td>
        {color && <i className="sw" style={{ background: color }} />}
        {label}
      </td>
      <td>{ils(a)}</td>
      <td>{ils(b)}</td>
      <td className={diff === 0 ? 'muted' : good ? 'pos' : 'neg'}>
        <span className="diff">
          <Icon size={14} />
          {ils(Math.abs(diff))}
          {rel != null && diff !== 0 && <small>({pct(Math.abs(rel))})</small>}
        </span>
      </td>
    </tr>
  );
}
