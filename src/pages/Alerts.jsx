import { useMemo } from 'react';
import { Bell, CalendarClock, RefreshCw, ShieldAlert, Flag, AlertTriangle, X, RotateCcw, BellRing } from 'lucide-react';
import { useStore } from '../store.jsx';
import { Card, PageHeader, Empty } from '../components/ui.jsx';
import { buildAlerts } from '../lib/alerts.js';

const KIND = {
  charge: { label: 'חיוב קרוב', icon: CalendarClock },
  renewal: { label: 'חידוש מנוי', icon: RefreshCw },
  insurance: { label: 'סיום ביטוח', icon: ShieldAlert },
  ending: { label: 'סיום התחייבות', icon: Flag },
  deficit: { label: 'גירעון צפוי', icon: AlertTriangle },
};

export default function Alerts() {
  const { items, settings, dismissed, dismissAlert, restoreAlerts, updateSettings } = useStore();
  const all = useMemo(() => buildAlerts(items, settings, new Date()), [items, settings]);
  const visible = all.filter((a) => !dismissed.includes(a.id));
  const hidden = all.length - visible.length;

  const enableBrowser = async () => {
    if (!('Notification' in window)) return alert('הדפדפן לא תומך בהתראות');
    const perm = await Notification.requestPermission();
    updateSettings({ browserNotifications: perm === 'granted' });
    if (perm === 'granted') new Notification('Fixed', { body: 'התראות הופעלו! נעדכן אותך לפני חיובים חשובים.' });
  };

  return (
    <>
      <PageHeader title="התראות" subtitle="לפני חיובים, חידוש מנויים, סיום ביטוחים והתחייבויות">
        <label className="inline-field">
          <span>התרע לפני חיוב (ימים)</span>
          <input
            type="number"
            min="0"
            max="30"
            value={settings.alertDays}
            onChange={(e) => updateSettings({ alertDays: Number(e.target.value) || 0 })}
          />
        </label>
        {settings.browserNotifications ? (
          <span className="chip chip-pos">
            <BellRing size={14} /> התראות דפדפן פעילות
          </span>
        ) : (
          <button className="btn ghost" onClick={enableBrowser}>
            <BellRing size={16} /> הפעל התראות דפדפן
          </button>
        )}
      </PageHeader>

      <Card
        title={`${visible.length} התראות פעילות`}
        action={
          hidden > 0 && (
            <button className="link" onClick={restoreAlerts}>
              <RotateCcw size={14} /> הצג {hidden} שהוסתרו
            </button>
          )
        }
      >
        {visible.length ? (
          <ul className="alerts">
            {visible.map((a) => {
              const k = KIND[a.kind] || { label: '', icon: Bell };
              const Icon = k.icon;
              return (
                <li key={a.id} className={`alert lvl-${a.level}`}>
                  <span className="alert-icon">
                    <Icon size={20} />
                  </span>
                  <div className="alert-body">
                    <span className="alert-kind">{k.label}</span>
                    <b>{a.title}</b>
                    <p>{a.desc}</p>
                  </div>
                  <button className="icon-btn" title="הסתר" onClick={() => dismissAlert(a.id)}>
                    <X size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty icon={Bell} title="אין התראות כרגע">
            נעדכן אותך כשיתקרב חיוב, חידוש או סיום של התחייבות.
          </Empty>
        )}
      </Card>
    </>
  );
}
