import { useMemo } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { TrendingUp, TrendingDown, PiggyBank, CalendarClock, ArrowLeft, Bell, Sparkles } from 'lucide-react';
import { useStore } from '../store.jsx';
import { Card, StatCard, CatIcon, PageHeader, ChartTooltip, Empty } from '../components/ui.jsx';
import {
  totalsMonthly, chargesInMonth, forecast, monthlyEquivalent, isActive, startOfDay, daysBetween, addMonths,
} from '../lib/finance.js';
import { EXPENSE_CATS } from '../lib/categories.js';
import { buildAlerts } from '../lib/alerts.js';
import { buildInsights } from '../lib/insights.js';
import { ils, pct, fmtDayMonth, daysLabel, monthLabel } from '../lib/format.js';
import Welcome from '../components/Welcome.jsx';

export default function Dashboard({ go }) {
  const { items, settings, dismissed } = useStore();
  if (!items.length) return <Welcome go={go} />;
  return <DashboardView go={go} items={items} settings={settings} dismissed={dismissed} />;
}

function DashboardView({ go, items, settings, dismissed }) {
  const today = startOfDay(new Date());

  const data = useMemo(() => {
    const totals = totalsMonthly(items, today);
    const y = today.getFullYear();
    const m = today.getMonth();
    const thisMonth = chargesInMonth(items, y, m);
    const leftThisMonth = thisMonth.filter((c) => c.item.type === 'expense' && c.date >= today);
    const [ny, nm] = addMonths(y, m, 1);
    const upcoming = [...thisMonth, ...chargesInMonth(items, ny, nm)]
      .filter((c) => c.item.type === 'expense' && c.date >= today && daysBetween(today, c.date) <= 14)
      .slice(0, 7);
    const byCat = {};
    for (const it of items) {
      if (it.type !== 'expense' || !isActive(it, today)) continue;
      byCat[it.category] = (byCat[it.category] || 0) + monthlyEquivalent(it);
    }
    const pie = Object.entries(byCat)
      .map(([k, v]) => ({ name: EXPENSE_CATS[k]?.label || k, value: Math.round(v), color: EXPENSE_CATS[k]?.color || '#94a3b8' }))
      .sort((a, b) => b.value - a.value);
    return {
      totals,
      leftThisMonth,
      leftSum: leftThisMonth.reduce((a, c) => a + c.amount, 0),
      upcoming,
      pie,
      fc: forecast(items, 12, settings.startBalance || 0, today),
      alerts: buildAlerts(items, settings, today).filter((a) => !dismissed.includes(a.id)),
      insights: buildInsights(items, settings, today).filter((i) => i.type !== 'positive'),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, settings, dismissed]);

  const { totals } = data;
  const ratio = totals.income ? totals.expense / totals.income : 0;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'בוקר טוב' : hour < 18 ? 'צהריים טובים' : 'ערב טוב';

  return (
    <>
      <PageHeader
        title={`${greet}${settings.userName ? `, ${settings.userName}` : ''}`}
        subtitle={`זה מה שאתה מחויב לו ב${monthLabel(today.getFullYear(), today.getMonth())}.`}
      />

      <div className="stats">
        <StatCard label="הכנסה חודשית" value={ils(totals.income)} tone="pos" icon={TrendingUp} />
        <StatCard
          label="הוצאות קבועות בחודש"
          value={ils(totals.expense)}
          sub={totals.income ? `${pct(ratio)} מההכנסה` : null}
          tone="neg"
          icon={TrendingDown}
        />
        <StatCard
          label="נשאר לך בחודש"
          value={ils(totals.net)}
          sub="אחרי כל ההתחייבויות"
          tone={totals.net >= 0 ? 'accent' : 'neg'}
          icon={PiggyBank}
        />
        <StatCard
          label="עוד ירד החודש"
          value={ils(data.leftSum)}
          sub={`${data.leftThisMonth.length} חיובים שנותרו`}
          tone="warn"
          icon={CalendarClock}
        />
      </div>

      {totals.income > 0 && (
        <div className="commit-bar card">
          <div className="commit-bar-head">
            <span>מתוך כל שקל שנכנס</span>
            <b>{pct(ratio)} כבר מחויבים</b>
          </div>
          <div className="commit-track">
            {data.pie.map((p) => (
              <div
                key={p.name}
                className="commit-seg"
                title={`${p.name}: ${ils(p.value)}`}
                style={{ width: `${(p.value / totals.income) * 100}%`, background: p.color }}
              />
            ))}
          </div>
          <div className="legend">
            {data.pie.map((p) => (
              <span key={p.name}>
                <i style={{ background: p.color }} />
                {p.name}
              </span>
            ))}
            <span>
              <i style={{ background: 'var(--track)' }} />
              פנוי
            </span>
          </div>
        </div>
      )}

      <div className="grid-2">
        <Card
          title="חיובים קרובים (14 יום)"
          action={
            <button className="link" onClick={() => go('calendar')}>
              ללוח החיובים <ArrowLeft size={14} />
            </button>
          }
        >
          {data.upcoming.length ? (
            <ul className="rows">
              {data.upcoming.map((c) => {
                const d = daysBetween(today, c.date);
                return (
                  <li key={c.item.id + c.date} className="row">
                    <CatIcon item={c.item} />
                    <div className="row-main">
                      <b>{c.item.name}</b>
                      <span className="muted">{fmtDayMonth(c.date)}</span>
                    </div>
                    <span className={`chip ${d <= (settings.alertDays ?? 3) ? 'chip-warn' : ''}`}>{daysLabel(d)}</span>
                    <b className="amount neg">{ils(c.amount)}</b>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={CalendarClock} title="אין חיובים בשבועיים הקרובים" />
          )}
        </Card>

        <Card title="לאן הולך הכסף (חודשי)">
          {data.pie.length ? (
            <div className="donut-wrap">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={data.pie} dataKey="value" nameKey="name" innerRadius={62} outerRadius={100} paddingAngle={2} stroke="none">
                    {data.pie.map((p) => (
                      <Cell key={p.name} fill={p.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip formatter={ils} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <span className="muted">סה״כ</span>
                <b>{ils(totals.expense)}</b>
              </div>
            </div>
          ) : (
            <Empty title="עוד אין הוצאות" />
          )}
        </Card>
      </div>

      <div className="grid-2">
        <Card
          title="תחזית יתרה ל-12 חודשים"
          action={
            <button className="link" onClick={() => go('forecast')}>
              לתחזית המלאה <ArrowLeft size={14} />
            </button>
          }
        >
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.fc} margin={{ top: 10, left: 0, right: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#8b93b0', fontSize: 11 }} axisLine={false} tickLine={false} reversed />
              <YAxis tick={{ fill: '#8b93b0', fontSize: 11 }} axisLine={false} tickLine={false} orientation="right" width={60} tickFormatter={(v) => `${Math.round(v / 1000)}K`} />
              <Tooltip content={<ChartTooltip formatter={ils} />} />
              <Area type="monotone" dataKey="balance" name="יתרה צפויה" stroke="#10b981" strokeWidth={2.5} fill="url(#balGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card
          title="דורש תשומת לב"
          action={
            <button className="link" onClick={() => go('alerts')}>
              כל ההתראות <ArrowLeft size={14} />
            </button>
          }
        >
          <ul className="rows">
            {data.alerts.slice(0, 3).map((a) => (
              <li key={a.id} className={`row alert-row lvl-${a.level}`}>
                <span className="cat-icon">
                  <Bell size={16} />
                </span>
                <div className="row-main">
                  <b>{a.title}</b>
                  <span className="muted">{a.desc}</span>
                </div>
              </li>
            ))}
            {data.insights.slice(0, 2).map((i) => (
              <li key={i.title} className="row alert-row lvl-ai" onClick={() => go('insights')}>
                <span className="cat-icon">
                  <Sparkles size={16} />
                </span>
                <div className="row-main">
                  <b>{i.title}</b>
                  <span className="muted">{i.desc}</span>
                </div>
                {i.impact > 0 && <span className="chip chip-pos">חיסכון ~{ils(i.impact)}</span>}
              </li>
            ))}
            {!data.alerts.length && !data.insights.length && <Empty title="הכול נראה מצוין ✨" />}
          </ul>
        </Card>
      </div>
    </>
  );
}
