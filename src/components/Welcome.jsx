import { ShieldCheck, Smartphone, UserX, Download, Receipt, Wallet, Eye } from 'lucide-react';
import { useStore } from '../store.jsx';

const PROMISES = [
  { icon: Smartphone, title: 'הכול נשמר רק במכשיר שלך', text: 'הנתונים נשמרים בדפדפן שבו אתה משתמש, ולא נשלחים לשום שרת.' },
  { icon: UserX, title: 'בלי הרשמה ובלי חשבון', text: 'אין שם משתמש, אין סיסמה ואין מסד נתונים. אף אחד אחר – כולל מי שבנה את האפליקציה – לא יכול לראות את המספרים שלך.' },
  { icon: Eye, title: 'מי שפותח את הקישור רואה רק את שלו', text: 'כל אדם שנכנס מקבל אפליקציה ריקה משלו. שליחת הקישור לא חושפת שום נתון.' },
  { icon: Download, title: 'אתה שולט בגיבוי', text: 'אפשר לייצא את הנתונים לקובץ ולייבא אותם במכשיר אחר, מתוך עמוד ההגדרות.' },
];

export default function Welcome({ go }) {
  const { loadDemo } = useStore();
  return (
    <div className="welcome">
      <div className="welcome-hero">
        <span className="welcome-badge">
          <ShieldCheck size={16} /> פרטי לחלוטין
        </span>
        <h1>ברוך הבא ל-Fixed</h1>
        <p className="muted">
          תדע בדיוק כמה כסף אתה מחויב להוציא בכל חודש – הלוואות, ביטוחים, מנויים, דיור ועוד – ומה נשאר לך.
        </p>
        <div className="welcome-actions">
          <button className="btn primary" onClick={() => go('expenses')}>
            <Receipt size={18} /> הוסף הוצאה קבועה
          </button>
          <button className="btn ghost" onClick={() => go('income')}>
            <Wallet size={18} /> הוסף הכנסה
          </button>
          <button className="link" onClick={loadDemo}>
            או הצג את האפליקציה עם נתוני דוגמה
          </button>
        </div>
      </div>

      <div className="welcome-grid">
        {PROMISES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card welcome-card">
            <span className="welcome-icon">
              <Icon size={20} />
            </span>
            <b>{title}</b>
            <p className="muted">{text}</p>
          </div>
        ))}
      </div>

      <p className="muted small center">
        הניתוח עם Claude הוא אופציונלי: הוא דורש מפתח API שלך, ונתונים נשלחים רק כשאתה לוחץ על הכפתור בעמוד התובנות.
      </p>
    </div>
  );
}
