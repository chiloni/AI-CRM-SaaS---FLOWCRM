import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { clsx, initials } from '../lib/utils';
import { useStore } from '../lib/store';

export function Avatar({ name, color = '#2f6bff', size = 34 }: { name: string; color?: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `linear-gradient(140deg, ${color}, ${color}bb)`,
        boxShadow: `0 0 0 2px var(--card), 0 4px 12px -6px ${color}`,
      }}
    >
      {initials(name)}
    </span>
  );
}

export function Badge({
  children, tone, className,
}: { children: React.ReactNode; tone?: { color: string; bg: string }; className?: string }) {
  return (
    <span
      className={clsx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize', className)}
      style={tone ? { color: tone.color, background: tone.bg } : undefined}
    >
      {children}
    </span>
  );
}

export function Dot({ color }: { color: string }) {
  return <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: color }} />;
}

export function Card({ children, className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx('card', className)} {...rest}>
      {children}
    </div>
  );
}

export function PageHeader({
  title, subtitle, actions,
}: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-body sm:text-[26px]" style={{ fontFamily: 'var(--font-display)' }}>
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-muted-ink">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
      <h2 className="text-[13px] font-semibold tracking-wide text-soft">{title}</h2>
      {action}
    </div>
  );
}

export function Modal({
  open, onClose, title, subtitle, children, footer, width = 560,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm sm:items-center">
      <div
        className="animate-pop card my-auto w-full overflow-hidden"
        style={{ maxWidth: width, background: 'var(--card)' }}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4" style={{ borderColor: 'var(--border)' }}>
          <div>
            <h3 className="text-[15px] font-semibold text-body">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-muted-ink">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon" aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="max-h-[calc(100vh-13rem)] overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-ink">{hint}</span>}
    </label>
  );
}

export function Progress({ value, max = 100, tone = 'var(--accent)', height = 6 }: { value: number; max?: number; tone?: string; height?: number }) {
  const pctValue = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="w-full overflow-hidden rounded-full" style={{ height, background: 'var(--card-3)' }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pctValue}%`, background: tone }} />
    </div>
  );
}

export function EmptyState({ icon, title, message, action }: { icon: React.ReactNode; title: string; message: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
        {icon}
      </div>
      <p className="text-sm font-semibold text-body">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-ink">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Toaster() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => {
        const Icon = t.tone === 'error' ? AlertCircle : t.tone === 'info' ? Info : CheckCircle2;
        const color = t.tone === 'error' ? '#ef4444' : t.tone === 'info' ? '#2f6bff' : '#12b76a';
        return (
          <div key={t.id} className="animate-pop pointer-events-auto flex items-start gap-2.5 rounded-xl px-3.5 py-3 shadow-lg" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <Icon size={16} style={{ color, marginTop: 1, flexShrink: 0 }} />
            <p className="flex-1 text-xs leading-relaxed text-body">{t.message}</p>
            <button onClick={() => dismissToast(t.id)} className="text-muted-ink hover:text-body" aria-label="Dismiss">
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl p-1" style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={clsx('rounded-lg px-3 py-1.5 text-xs font-semibold transition', value === t.id ? 'text-white' : 'text-muted-ink hover:text-body')}
          style={value === t.id ? { background: 'var(--accent)' } : undefined}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 opacity-70">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
      <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-ink" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-8" />
    </div>
  );
}

export function Stat({
  label, value, sub, icon, tone = 'var(--accent)', trend,
}: { label: string; value: React.ReactNode; sub?: string; icon?: React.ReactNode; tone?: string; trend?: { value: number; label?: string } }) {
  return (
    <div className="card group relative overflow-hidden p-4 transition-transform duration-200 hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">{label}</p>
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${tone}1f`, color: tone }}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2.5 text-[24px] font-bold leading-none tracking-tight text-body" style={{ fontFamily: 'var(--font-display)' }}>
        {value}
      </p>
      <div className="mt-2 flex items-center gap-2">
        {trend && (
          <span
            className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
            style={{ color: trend.value >= 0 ? '#12b76a' : '#ef4444', background: trend.value >= 0 ? 'rgba(18,183,106,0.12)' : 'rgba(239,68,68,0.12)' }}
          >
            {trend.value >= 0 ? '▲' : '▼'} {Math.abs(trend.value).toFixed(1)}%
          </span>
        )}
        {sub && <p className="truncate text-[11px] text-muted-ink">{sub}</p>}
      </div>
    </div>
  );
}

export function LockedOverlay({ title, message, onUpgrade }: { title: string; message: string; onUpgrade: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-body">{title}</p>
      <p className="max-w-sm text-xs leading-relaxed text-muted-ink">{message}</p>
      <button className="btn btn-primary btn-sm mt-1" onClick={onUpgrade}>Upgrade plan</button>
    </div>
  );
}
