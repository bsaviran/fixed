import { useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Trash2, Eye, EyeOff } from 'lucide-react';
import { useStore } from '../store.jsx';
import { Card, PageHeader } from '../components/ui.jsx';
import { toISO } from '../lib/finance.js';

export default function Settings() {
  const { items, settings, updateSettings, replaceAll, loadDemo, clearAll } = useStore();
  const [showKey, setShowKey] = useState(false);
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

      <div className="grid-2">
        <Card title="כללי">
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

        <Card title="Claude AI">
          <div className="form">
            <label className="field span-2">
              <span>מפתח Anthropic API</span>
              <div className="input-with-btn">
                <input
                  type={showKey ? 'text' : 'password'}
                  dir="ltr"
                  placeholder="sk-ant-..."
                  value={settings.apiKey}
                  onChange={(e) => updateSettings({ apiKey: e.target.value.trim() })}
                />
                <button type="button" className="icon-btn" onClick={() => setShowKey((s) => !s)}>
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <p className="muted span-2 small">
              אופציונלי. המפתח נשמר רק בדפדפן הזה ומשמש לניתוח המעמיק בעמוד "תובנות AI". אפשר ליצור מפתח ב-console.anthropic.com.
              מתאים לשימוש אישי במחשב שלך בלבד – אל תפרסם את האפליקציה עם מפתח שמור.
            </p>
          </div>
        </Card>
      </div>

      <Card title="נתונים">
        <p className="muted small">כל הנתונים נשמרים מקומית בדפדפן (localStorage). מומלץ לגבות מדי פעם.</p>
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
