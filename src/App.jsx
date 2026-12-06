import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Receipt, Wallet, CalendarDays, TrendingUp, BarChart3, Bell, Settings as SettingsIcon, Sun, Moon, Menu, X,
} from 'lucide-react';
import { useStore } from './store.jsx';
import { buildAlerts } from './lib/alerts.js';
import { toISO } from './lib/finance.js';
import Dashboard from './pages/Dashboard.jsx';
import Items from './pages/Items.jsx';
import Calendar from './pages/Calendar.jsx';
import Forecast from './pages/Forecast.jsx';
import Reports from './pages/Reports.jsx';
import Alerts from './pages/Alerts.jsx';
import Settings from './pages/Settings.jsx';

const NAV = [
  { id: 'dashboard', label: 'סקירה', icon: LayoutDashboard },
  { id: 'expenses', label: 'הוצאות קבועות', icon: Receipt },
  { id: 'income', label: 'הכנסות', icon: Wallet },
  { id: 'calendar', label: 'לוח חיובים', icon: CalendarDays },
  { id: 'forecast', label: 'תחזית', icon: TrendingUp },
  { id: 'reports', label: 'דוחות', icon: BarChart3 },
  { id: 'alerts', label: 'התראות', icon: Bell },
  { id: 'settings', label: 'הגדרות', icon: SettingsIcon },
];

const readHash = () => {
  const h = window.location.hash.replace('#/', '').replace('#', '');
  return NAV.some((n) => n.id === h) ? h : 'dashboard';
};

/** Applies the chosen theme to <html> and returns the effective one ('dark' | 'light'). */
function useTheme(pref = 'dark') {
  const query = '(prefers-color-scheme: light)';
  const [systemLight, setSystemLight] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e) => setSystemLight(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const effective = pref === 'system' ? (systemLight ? 'light' : 'dark') : pref;
  useEffect(() => {
    document.documentElement.dataset.theme = effective;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', effective === 'light' ? '#f3f5fa' : '#0b1020');
  }, [effective]);
  return effective;
}

export default function App() {
  const { items, settings, dismissed, updateSettings, isDemo, clearAll } = useStore();
  const theme = useTheme(settings.theme);
  const [page, setPage] = useState(readHash);

  useEffect(() => {
    const onHash = () => setPage(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const [menuOpen, setMenuOpen] = useState(false);

  // Phone drawer: close with Escape, and lock page scroll while it is open.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const go = (id) => {
    setMenuOpen(false);
    window.location.hash = `/${id}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const alerts = useMemo(
    () => buildAlerts(items, settings, new Date()).filter((a) => !dismissed.includes(a.id)),
    [items, settings, dismissed],
  );
  const urgent = alerts.filter((a) => a.level === 'high').length;

  // Browser notifications: at most once a day, for the high-priority alerts.
  useEffect(() => {
    if (!settings.browserNotifications || !('Notification' in window) || Notification.permission !== 'granted') return;
    const key = 'fixed-last-notified';
    const today = toISO(new Date());
    if (localStorage.getItem(key) === today) return;
    const important = alerts.filter((a) => a.level !== 'low').slice(0, 3);
    important.forEach((a) => new Notification(`Fixed · ${a.title}`, { body: a.desc, tag: a.id }));
    localStorage.setItem(key, today);
  }, [alerts, settings.browserNotifications]);

  const pages = {
    dashboard: <Dashboard go={go} />,
    expenses: <Items key="expense" type="expense" />,
    income: <Items key="income" type="income" />,
    calendar: <Calendar />,
    forecast: <Forecast />,
    reports: <Reports />,
    alerts: <Alerts />,
    settings: <Settings />,
  };

  return (
    <div className="app">
      <header className="topbar">
        <button className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label="פתח תפריט">
          <Menu size={22} />
        </button>
        <span className="topbar-title">{NAV.find((n) => n.id === page)?.label}</span>
        <button className="icon-btn topbar-bell" onClick={() => go('alerts')} aria-label="התראות">
          <Bell size={20} />
          {alerts.length > 0 && <em className={`badge ${urgent ? 'badge-hot' : ''}`}>{alerts.length}</em>}
        </button>
      </header>

      {menuOpen && <div className="drawer-backdrop" onClick={() => setMenuOpen(false)} />}

      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <img className="logo" src="./logo.png" alt="Fixed" />
          <div>
            <b>Fixed</b>
            <small>מנהל ההוצאות הקבועות</small>
          </div>
          <button className="icon-btn drawer-close" onClick={() => setMenuOpen(false)} aria-label="סגור תפריט">
            <X size={20} />
          </button>
        </div>
        <nav>
          {NAV.map((n) => {
            const Icon = n.icon;
            const badge = n.id === 'alerts' && alerts.length ? alerts.length : null;
            return (
              <button key={n.id} className={`nav-item ${page === n.id ? 'active' : ''}`} onClick={() => go(n.id)}>
                <Icon size={19} />
                <span>{n.label}</span>
                {badge && <em className={`badge ${urgent ? 'badge-hot' : ''}`}>{badge}</em>}
              </button>
            );
          })}
        </nav>
        <button
          className="theme-toggle"
          onClick={() => updateSettings({ theme: theme === 'dark' ? 'light' : 'dark' })}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          <span>{theme === 'dark' ? 'מצב בהיר' : 'מצב כהה'}</span>
        </button>
        <div className="sidebar-foot muted">הנתונים נשמרים אצלך בדפדפן 🔒</div>
      </aside>

      <main className="main" key={page}>
        {isDemo && (
          <div className="demo-banner">
            <span>
              <b>אלה נתוני דוגמה</b> – לא של אף אחד אמיתי. הם נועדו רק כדי להראות איך האפליקציה עובדת.
            </span>
            <button className="btn primary sm" onClick={() => { clearAll(); go('dashboard'); }}>
              מחק והתחל עם הנתונים שלי
            </button>
          </div>
        )}
        {pages[page]}
      </main>
    </div>
  );
}
