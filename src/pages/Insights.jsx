import { useMemo, useState } from 'react';
import { Sparkles, PiggyBank, AlertTriangle, Lightbulb, Activity, ThumbsUp, Bot, Loader2, KeyRound } from 'lucide-react';
import { useStore } from '../store.jsx';
import { Card, PageHeader, StatCard } from '../components/ui.jsx';
import { buildInsights } from '../lib/insights.js';
import { analyzeWithClaude } from '../lib/ai.js';
import { ils } from '../lib/format.js';

const TYPES = {
  saving: { label: 'חיסכון', icon: PiggyBank },
  warning: { label: 'אזהרה', icon: AlertTriangle },
  anomaly: { label: 'חריגה', icon: Activity },
  tip: { label: 'טיפ', icon: Lightbulb },
  positive: { label: 'מצוין', icon: ThumbsUp },
};

export default function Insights({ go }) {
  const { items, settings } = useStore();
  const insights = useMemo(() => buildInsights(items, settings, new Date()), [items, settings]);
  const potential = insights.reduce((a, i) => a + (i.type === 'saving' || i.type === 'anomaly' ? i.impact || 0 : 0), 0);
  const [ai, setAi] = useState({ loading: false, text: '', error: '' });

  const runAi = async () => {
    setAi({ loading: true, text: '', error: '' });
    try {
      const text = await analyzeWithClaude(settings.apiKey, items, settings);
      setAi({ loading: false, text, error: '' });
    } catch (e) {
      setAi({ loading: false, text: '', error: e.message || String(e) });
    }
  };

  return (
    <>
      <PageHeader title="תובנות AI" subtitle="המלצות לחיסכון וזיהוי הוצאות חריגות" />

      <div className="stats stats-3">
        <StatCard label="פוטנציאל חיסכון חודשי" value={ils(potential)} tone="accent" icon={PiggyBank} />
        <StatCard label="פוטנציאל חיסכון שנתי" value={ils(potential * 12)} tone="pos" icon={Sparkles} />
        <StatCard
          label="חריגות שזוהו"
          value={insights.filter((i) => i.type === 'anomaly' || i.type === 'warning').length}
          tone="warn"
          icon={Activity}
        />
      </div>

      <div className="insights">
        {insights.map((i) => {
          const t = TYPES[i.type];
          const Icon = t.icon;
          return (
            <div key={i.title} className={`insight ins-${i.type}`}>
              <div className="insight-head">
                <span className="insight-icon">
                  <Icon size={18} />
                </span>
                <span className="insight-kind">{t.label}</span>
                {i.impact > 0 && <span className="chip chip-pos">~{ils(i.impact)}/חודש</span>}
              </div>
              <b>{i.title}</b>
              <p>{i.desc}</p>
            </div>
          );
        })}
      </div>

      <Card
        className="ai-card"
        title={
          <span className="ai-title">
            <Bot size={20} /> ניתוח מעמיק עם Claude
          </span>
        }
      >
        {!settings.apiKey ? (
          <div className="ai-empty">
            <KeyRound size={28} />
            <p>
              לניתוח אישי ומעמיק, הוסף מפתח Anthropic API בהגדרות. התובנות למעלה מחושבות מקומית ולא דורשות מפתח.
            </p>
            <button className="btn primary" onClick={() => go('settings')}>
              להגדרות
            </button>
          </div>
        ) : (
          <>
            <p className="muted">
              רשימת ההכנסות וההוצאות (שמות, סכומים ותאריכים) תישלח ל-Anthropic לצורך הניתוח. שום דבר לא נשלח בלי לחיצה שלך.
            </p>
            <button className="btn primary" onClick={runAi} disabled={ai.loading}>
              {ai.loading ? <Loader2 size={18} className="spin" /> : <Sparkles size={18} />}
              {ai.loading ? 'Claude מנתח…' : ai.text ? 'נתח מחדש' : 'נתח את המצב שלי'}
            </button>
            {ai.error && <div className="form-error">{ai.error}</div>}
            {ai.text && <Markdown text={ai.text} />}
          </>
        )}
      </Card>
    </>
  );
}

/** Tiny markdown renderer for headings, bullet lists and **bold**. */
function Markdown({ text }) {
  const inline = (s) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p));
  const blocks = [];
  let list = null;
  text.split('\n').forEach((raw, idx) => {
    const line = raw.trim();
    if (/^[-*•]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
      if (!list) {
        list = [];
        blocks.push({ type: 'ul', items: list, key: idx });
      }
      list.push(line.replace(/^([-*•]|\d+[.)])\s+/, ''));
      return;
    }
    list = null;
    if (!line) return;
    const h = line.match(/^#{1,6}\s+(.*)/);
    blocks.push(h ? { type: 'h', text: h[1], key: idx } : { type: 'p', text: line, key: idx });
  });
  return (
    <div className="md">
      {blocks.map((b) =>
        b.type === 'ul' ? (
          <ul key={b.key}>
            {b.items.map((t, i) => (
              <li key={i}>{inline(t)}</li>
            ))}
          </ul>
        ) : b.type === 'h' ? (
          <h4 key={b.key}>{inline(b.text)}</h4>
        ) : (
          <p key={b.key}>{inline(b.text)}</p>
        ),
      )}
    </div>
  );
}
