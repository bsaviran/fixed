import { useMemo, useState } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { useStore } from '../store.jsx';
import { Card, CatIcon, PageHeader, StatCard } from '../components/ui.jsx';
import { chargesInMonth, addMonths, startOfDay } from '../lib/finance.js';
import { catOf } from '../lib/categories.js';
import { HE_DAYS_SHORT, ils, monthLabel, fmtDayMonth } from '../lib/format.js';

export default function Calendar() {
  const { items } = useStore();
  const today = startOfDay(new Date());
  const [ym, setYm] = useState([today.getFullYear(), today.getMonth()]);
  const [selected, setSelected] = useState(null);
  const [y, m] = ym;

  const { byDay, charges, income, expense } = useMemo(() => {
    const charges = chargesInMonth(items, y, m);
    const byDay = {};
    let income = 0;
    let expense = 0;
    for (const c of charges) {
      const d = c.date.getDate();
      if (!byDay[d]) byDay[d] = [];
      byDay[d].push(c);
      if (c.item.type === 'income') income += c.amount;
      else expense += c.amount;
    }
    return { byDay, charges, income, expense };
  }, [items, y, m]);

  const firstDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const move = (k) => {
    setYm(addMonths(y, m, k));
    setSelected(null);
  };
  const isToday = (d) => d && y === today.getFullYear() && m === today.getMonth() && d === today.getDate();
  const list = selected ? byDay[selected] || [] : charges;

  // running balance through the month (income − expenses so far)
  let running = 0;

  return (
    <>
      <PageHeader title="לוח חיובים" subtitle="באיזה יום יורד כל תשלום ונכנסת כל הכנסה">
        <div className="month-nav">
          <button className="icon-btn" onClick={() => move(-1)} aria-label="חודש קודם">
            <ChevronRight size={18} />
          </button>
          <b>{monthLabel(y, m)}</b>
          <button className="icon-btn" onClick={() => move(1)} aria-label="חודש הבא">
            <ChevronLeft size={18} />
          </button>
          <button className="btn ghost sm" onClick={() => { setYm([today.getFullYear(), today.getMonth()]); setSelected(null); }}>
            היום
          </button>
        </div>
      </PageHeader>

      <div className="stats stats-3">
        <StatCard label="הכנסות בחודש" value={ils(income)} tone="pos" />
        <StatCard label="חיובים בחודש" value={ils(expense)} tone="neg" />
        <StatCard label="מאזן החודש" value={ils(income - expense)} tone={income - expense >= 0 ? 'accent' : 'neg'} />
      </div>

      <div className="cal-layout">
        <Card className="cal-card">
          <div className="cal-grid">
            {HE_DAYS_SHORT.map((d) => (
              <div key={d} className="cal-dow">
                {d}
              </div>
            ))}
            {cells.map((d, i) => {
              const list = d ? byDay[d] || [] : [];
              const exp = list.filter((c) => c.item.type === 'expense').reduce((a, c) => a + c.amount, 0);
              const inc = list.filter((c) => c.item.type === 'income').reduce((a, c) => a + c.amount, 0);
              return (
                <button
                  key={i}
                  disabled={!d}
                  className={`cal-cell ${!d ? 'blank' : ''} ${isToday(d) ? 'today' : ''} ${d && selected === d ? 'sel' : ''} ${list.length ? 'has' : ''}`}
                  onClick={() => d && setSelected(selected === d ? null : d)}
                >
                  {d && <span className="cal-num">{d}</span>}
                  <div className="cal-dots">
                    {list.slice(0, 4).map((c) => (
                      <i key={c.item.id} style={{ background: catOf(c.item).color }} title={c.item.name} />
                    ))}
                  </div>
                  {inc > 0 && <span className="cal-amt pos">+{ils(inc)}</span>}
                  {exp > 0 && <span className="cal-amt neg">−{ils(exp)}</span>}
                </button>
              );
            })}
          </div>
        </Card>

        <Card title={selected ? fmtDayMonth(new Date(y, m, selected)) : `כל החיובים ב${monthLabel(y, m)}`}>
          {list.length ? (
            <ul className="rows">
              {list.map((c) => {
                running += c.item.type === 'income' ? c.amount : -c.amount;
                return (
                  <li key={c.item.id} className="row">
                    <CatIcon item={c.item} />
                    <div className="row-main">
                      <b>{c.item.name}</b>
                      <span className="muted">
                        {fmtDayMonth(c.date)}
                        {c.item.totalPayments ? ` · תשלום ${c.index + 1}/${c.item.totalPayments}` : ''}
                      </span>
                    </div>
                    <div className="row-end">
                      <b className={`amount ${c.item.type === 'income' ? 'pos' : 'neg'}`}>
                        {c.item.type === 'income' ? '+' : '−'}
                        {ils(c.amount)}
                      </b>
                      {!selected && <span className="muted tiny">מצטבר: {ils(running)}</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted center pad">אין חיובים ביום זה</p>
          )}
        </Card>
      </div>
    </>
  );
}
