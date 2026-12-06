import { useEffect, useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Trash2, ShieldCheck, ShieldAlert, Check } from 'lucide-react';
import { isPersisted, persistSupported, requestPersist } from '../lib/persist.js';
import { useStore } from '../store.jsx';
import { Card, PageHeader } from '../components/ui.jsx';
import { toISO } from '../lib/finance.js';

export default function Settings() {
  const { items, settings, updateSettings: saveSettings, replaceAll, loadDemo, clearAll } = useStore();
  // Settings save instantly; show a short "saved" confirmation after each change.
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef(null);
  useEffect(() => () => clearTimeout(savedTimer.current), []);
  const updateSettings = (patch) => {
    saveSettings(patch);
    setSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1800);
  };
  const fileRef = useRef(null);

  const exportData = () => {
    // The API key stays out of the backup file on purpose.
    const { apiKey, ...safeSettings } = settings;
    const blob = new Blob([JSON.stringify({ items, settings: safeSettings }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fixed-backup-${toISO(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data.items)) throw new Error();
        if (confirm(`לייבא ${data.items.length} פריטים? הנתונים הנוכחיים יוחלפו.`)) {
          replaceAll({ items: data.items, settings: { ...data.settings, apiKey: settings.apiKey } });
        }
      } catch {
        alert('הקובץ אינו גיבוי תקין של Fixed');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <>
      <PageHeader title="הגדרות" />

      <div>
        <Card
          title="כללי"
          action={
            <span className={`saved-hint ${saved ? 'show' : ''}`}>
              <Check size={15} /> {saved ? 'נשמר' : 'נשמר אוטומטית'}
            </span>
          }
        >
          <div className="form">
            <label className="field span-2">
              <span>איך לקרוא לך?</span>
              <input value={settings.userName} onChange={(e) => updateSettings({ userName: e.target.value })} />
            </label>
            <label className="field span-2">
              <span>מראה</span>
              <select value={settings.theme || 'dark'} onChange={(e) => updateSettings({ theme: e.target.value })}>
                <option value="dark">כהה</option>
                <option value="light">בהיר</option>
                <option value="system">אוטומטי (לפי המחשב)</option>
              </select>
            </label>
            <label className="field">
              <span>יתרת פתיחה בעו״ש (₪)</span>
              <input
                type="number"
                value={settings.startBalance}
                onChange={(e) => updateSettings({ startBalance: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="field">
              <span>התראה לפני חיוב (ימים)</span>
              <input
                type="number"
                min="0"
                max="30"
                value={settings.alertDays}
                onChange={(e) => updateSettings({ alertDays: Number(e.target.value) || 0 })}
              />
            </label>
          </div>
        </Card>
      </div>

      <Card title="נתונים">
        <p className="muted small">כל הנתונים נשמרים מקומית בדפדפן (localStorage). מומלץ לגבות מדי פעם.</p>
        <PersistStatus />
        <div className="btn-row">
          <button className="btn ghost" onClick={exportData}>
            <Download size={16} /> ייצוא גיבוי
          </button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> ייבוא מגיבוי
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={importData} />
          <button className="btn ghost" onClick={() => confirm('לטעון נתוני דוגמה? הפריטים הנוכחיים יוחלפו.') && loadDemo()}>
            <RotateCcw size={16} /> טען נתוני דוגמה
          </button>
          <button className="btn danger" onClick={() => confirm('למחוק את כל ההכנסות וההוצאות? אין דרך חזרה.') && clearAll()}>
            <Trash2 size={16} /> התחל מאפס
          </button>
        </div>
      </Card>
    </>
  );
}

function PersistStatus() {
  const [state, setState] = useState('checking'); // checking | on | off | unsupported
  useEffect(() => {
    if (!persistSupported()) return setState('unsupported');
    isPersisted().then((ok) => setState(ok ? 'on' : 'off'));
  }, []);

  const ask = async () => {
    const ok = await requestPersist();
    setState(ok ? 'on' : 'off');
    if (!ok) {
      alert(
        'הדפדפן לא אישר כרגע שמירה קבועה. זה קורה לפעמים באתרים חדשים.\n\n' +
          'מה עוזר: להוסיף את האפליקציה למסך הבית (באייפון) או להתקין אותה (בכרום), ולהשתמש בה באופן קבוע. ובכל מקרה – לגבות מדי פעם.',
      );
    }
  };

  if (state === 'checking' || state === 'unsupported') return null;
  return state === 'on' ? (
    <div className="persist persist-on">
      <ShieldCheck size={18} />
      <span>
        <b>שמירה קבועה פעילה</b> – הדפדפן לא ימחק את הנתונים מעצמו כשהמכשיר מתמלא.
      </span>
    </div>
  ) : (
    <div className="persist persist-off">
      <ShieldAlert size={18} />
      <span>
        <b>שמירה קבועה לא פעילה</b> – הדפדפן עלול למחוק את הנתונים אם המכשיר מתמלא.
      </span>
      <button className="btn ghost sm" onClick={ask}>
        בקש שמירה קבועה
      </button>
    </div>
  );
}
