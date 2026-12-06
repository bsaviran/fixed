import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Pause, Play, Search, Receipt, Wallet } from 'lucide-react';
import { useStore } from '../store.jsx';
import { Card, CatIcon, PageHeader, Progress, Empty } from '../components/ui.jsx';
import ItemForm from '../components/ItemForm.jsx';
import { EXPENSE_CATS, INCOME_CATS, catOf } from '../lib/categories.js';
import { FREQ, paymentsInfo, nextCharge, monthlyEquivalent, isActive, startOfDay, daysBetween, sum } from '../lib/finance.js';
import { ils, fmtDate, daysLabel } from '../lib/format.js';

export default function Items({ type }) {
  const { items, saveItem, deleteItem, togglePause } = useStore();
  const [editing, setEditing] = useState(null); // null | 'new' | item
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState('amount');
  const [showEnded, setShowEnded] = useState(false);
  const today = startOfDay(new Date());
  const isIncome = type === 'income';
  const cats = isIncome ? INCOME_CATS : EXPENSE_CATS;

  const rows = useMemo(() => {
    const list = items
      .filter((i) => i.type === type)
      .map((i) => ({ item: i, info: paymentsInfo(i, today), next: nextCharge(i, today), monthly: monthlyEquivalent(i), active: isActive(i, today) }))
      .filter((r) => (cat === 'all' || r.item.category === cat) && r.item.name.toLowerCase().includes(q.trim().toLowerCase()))
      .filter((r) => showEnded || r.active || r.item.paused);
    const sorters = {
      amount: (a, b) => b.monthly - a.monthly,
      next: (a, b) => (a.next ? a.next.getTime() : 9e15) - (b.next ? b.next.getTime() : 9e15),
      name: (a, b) => a.item.name.localeCompare(b.item.name, 'he'),
    };
    return list.sort(sorters[sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, type, q, cat, sort, showEnded]);

  const total = sum(rows.filter((r) => r.active).map((r) => r.monthly));
  const ended = items.filter((i) => i.type === type && !i.paused && !isActive(i, today)).length;

  const byCat = useMemo(() => {
    const acc = {};
    for (const i of items) if (i.type === type && isActive(i, today)) acc[i.category] = (acc[i.category] || 0) + monthlyEquivalent(i);
    return acc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, type]);

  return (
    <>
      <PageHeader
        title={isIncome ? 'הכנסות' : 'הוצאות קבועות'}
        subtitle={
          isIncome
            ? 'משכורת והכנסות נוספות שנכנסות באופן קבוע'
            : 'הלוואות, ביטוחים, מנויים, רכב, דיור ועוד – כל מה שיורד אוטומטית'
        }
      >
        <button className="btn primary" onClick={() => setEditing('new')}>
          <Plus size={18} /> {isIncome ? 'הכנסה חדשה' : 'הוצאה חדשה'}
        </button>
      </PageHeader>

      <div className="cat-strip">
        <button className={`cat-pill ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>
          הכול <b>{ils(sum(Object.values(byCat)))}</b>
        </button>
        {Object.entries(cats).map(([k, v]) =>
          byCat[k] ? (
            <button key={k} className={`cat-pill ${cat === k ? 'on' : ''}`} onClick={() => setCat(k)} style={{ '--c': v.color }}>
              <i style={{ background: v.color }} />
              {v.label} <b>{ils(byCat[k])}</b>
            </button>
          ) : null,
        )}
      </div>

      <Card>
        <div className="toolbar">
          <div className="search">
            <Search size={16} />
            <input placeholder="חיפוש…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="amount">מיון: סכום חודשי</option>
            <option value="next">מיון: החיוב הבא</option>
            <option value="name">מיון: שם</option>
          </select>
          {ended > 0 && (
            <label className="check">
              <input type="checkbox" checked={showEnded} onChange={(e) => setShowEnded(e.target.checked)} />
              <span>הצג שהסתיימו ({ended})</span>
            </label>
          )}
          <div className="toolbar-total">
            סה״כ חודשי: <b className={isIncome ? 'pos' : 'neg'}>{ils(total)}</b>
          </div>
        </div>

        {rows.length ? (
          <div className="item-list">
            {rows.map(({ item, info, next, monthly, active }) => {
              const d = next ? daysBetween(today, next) : null;
              return (
                <div key={item.id} className={`item ${item.paused ? 'paused' : ''} ${!active && !item.paused ? 'ended' : ''}`}>
                  <CatIcon item={item} size={20} />
                  <div className="item-main">
                    <div className="item-title">
                      <b>{item.name}</b>
                      <span className="chip" style={{ color: catOf(item).color }}>
                        {catOf(item).label}
                      </span>
                      <span className="chip">{FREQ[item.frequency]?.label}</span>
                      {item.paused && <span className="chip chip-warn">מושהה</span>}
                      {!active && !item.paused && <span className="chip">הסתיים</span>}
                    </div>
                    <div className="item-meta muted">
                      <span>ב-{item.chargeDay} לחודש</span>
                      {next && (
                        <span>
                          הבא: {fmtDate(next)} ({daysLabel(d)})
                        </span>
                      )}
                      {info.endDate && <span>סיום: {fmtDate(info.endDate)}</span>}
                      {item.notes && <span>📝 {item.notes}</span>}
                    </div>
                    {info.total != null && (
                      <div className="item-progress">
                        <Progress value={info.progress} color={catOf(item).color} />
                        <span className="muted">
                          {info.made}/{info.total} תשלומים · נותרו {info.remaining} ({ils(info.remainingAmount)})
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="item-amount">
                    <b className={isIncome ? 'pos' : ''}>{ils(item.amount)}</b>
                    {item.frequency !== 'monthly' && <span className="muted">≈ {ils(monthly)} לחודש</span>}
                  </div>
                  <div className="item-actions">
                    <button className="icon-btn" title={item.paused ? 'הפעל' : 'השהה'} onClick={() => togglePause(item.id)}>
                      {item.paused ? <Play size={16} /> : <Pause size={16} />}
                    </button>
                    <button className="icon-btn" title="עריכה" onClick={() => setEditing(item)}>
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-btn danger"
                      title="מחיקה"
                      onClick={() => confirm(`למחוק את "${item.name}"?`) && deleteItem(item.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Empty icon={isIncome ? Wallet : Receipt} title="אין פריטים להצגה">
            לחץ על "{isIncome ? 'הכנסה חדשה' : 'הוצאה חדשה'}" כדי להתחיל.
          </Empty>
        )}
      </Card>

      {editing && (
        <ItemForm type={type} item={editing === 'new' ? null : editing} onSave={saveItem} onClose={() => setEditing(null)} />
      )}
    </>
  );
}
