import { useEffect } from 'react';
import { X } from 'lucide-react';
import { catOf } from '../lib/categories.js';

export function Card({ title, action, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="card-head">
          {title && <h3>{title}</h3>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, sub, tone = 'neutral', icon: Icon }) {
  return (
    <div className={`stat stat-${tone}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <span className="stat-icon">
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function CatIcon({ item, size = 18 }) {
  const cat = catOf(item);
  const Icon = cat.icon;
  return (
    <span className="cat-icon" style={{ background: `${cat.color}22`, color: cat.color }}>
      <Icon size={size} />
    </span>
  );
}

export function Progress({ value, color = 'var(--accent)' }) {
  return (
    <div className="progress">
      <div className="progress-bar" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, background: color }} />
    </div>
  );
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        <header className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="סגור">
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="empty">
      {Icon && <Icon size={36} />}
      <h4>{title}</h4>
      {children && <p>{children}</p>}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      {label && <div className="chart-tip-title">{label}</div>}
      {payload.map((p) => (
        <div key={p.dataKey ?? p.name} className="chart-tip-row">
          <span className="dot" style={{ background: p.payload?.color || p.color || p.payload?.fill }} />
          <span>{p.name}</span>
          <b>{formatter ? formatter(p.value) : p.value}</b>
        </div>
      ))}
    </div>
  );
}
