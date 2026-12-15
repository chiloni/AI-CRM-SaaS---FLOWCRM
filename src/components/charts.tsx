import React, { useId, useMemo, useState } from 'react';
import { compactMoney, money } from '../lib/utils';

type Point = { label: string; value: number };

export function AreaChart({
  data, height = 220, seriesLabel, secondary,
}: { data: Point[]; height?: number; seriesLabel?: string; secondary?: number[] }) {
  const id = useId().replace(/:/g, '');
  const [hover, setHover] = useState<number | null>(null);
  const w = 720;
  const h = height;
  const pad = { top: 18, right: 12, bottom: 26, left: 12 };

  const values = data.map((d) => d.value);
  const max = Math.max(...values, 1) * 1.08;
  const lowest = Math.min(...values);
  const min = lowest > 0 ? lowest * 0.78 : 0;
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const x = (i: number) => pad.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => pad.top + innerH - ((v - min) / (max - min)) * innerH;

  const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1).toFixed(1)},${pad.top + innerH} L${x(0).toFixed(1)},${pad.top + innerH} Z`;

  const secLine = secondary
    ? secondary.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
    : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full"
        style={{ height }}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - rect.left) / rect.width) * w;
          const i = Math.round(((px - pad.left) / innerW) * (data.length - 1));
          setHover(Math.max(0, Math.min(data.length - 1, i)));
        }}
      >
        <defs>
          <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.36" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((t) => (
          <line
            key={t}
            x1={pad.left}
            x2={w - pad.right}
            y1={pad.top + innerH * t}
            y2={pad.top + innerH * t}
            stroke="var(--border)"
            strokeDasharray="3 5"
          />
        ))}

        <path d={area} fill={`url(#grad-${id})`} />
        <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        {secLine && <path d={secLine} fill="none" stroke="#12b76a" strokeWidth="1.8" strokeDasharray="5 4" opacity="0.85" />}

        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} stroke="var(--accent)" strokeOpacity="0.35" />
            <circle cx={x(hover)} cy={y(data[hover].value)} r="4.5" fill="var(--accent)" stroke="var(--card)" strokeWidth="2" />
          </g>
        )}

        {data.map((d, i) => (
          <text
            key={d.label}
            x={x(i)}
            y={h - 6}
            textAnchor="middle"
            fontSize="10.5"
            fill={hover === i ? 'var(--text)' : 'var(--muted)'}
            fontWeight={hover === i ? 700 : 500}
          >
            {d.label}
          </text>
        ))}
      </svg>

      {hover !== null && (
        <div
          className="pointer-events-none absolute top-2 rounded-lg px-2.5 py-1.5 text-[11px] shadow-lg"
          style={{
            left: `${(x(hover) / w) * 100}%`,
            transform: `translateX(${hover > data.length / 2 ? '-105%' : '5%'})`,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            color: 'var(--text)',
          }}
        >
          <p className="font-semibold">{money(data[hover].value)}</p>
          {seriesLabel && <p className="text-muted-ink">{seriesLabel} · {data[hover].label}</p>}
        </div>
      )}
    </div>
  );
}

export function BarChart({ data, height = 200, color = 'var(--accent)' }: { data: Point[]; height?: number; color?: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="flex items-end gap-1.5 overflow-hidden px-1" style={{ height }}>
      {data.map((d, i) => (
        <div key={d.label} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
          <span className="whitespace-nowrap text-[9px] font-semibold text-muted-ink opacity-0 transition group-hover:opacity-100">{compactMoney(d.value)}</span>
          <div
            className="w-full max-w-[34px] rounded-t-md transition-all duration-300"
            style={{
              height: `${Math.max(4, (d.value / max) * 82)}%`,
              background: hover === i ? 'var(--accent)' : `linear-gradient(180deg, ${color}, ${color}55)`,
              opacity: hover === null || hover === i ? 1 : 0.55,
            }}
          />
          <span className="w-full truncate text-center text-[10px] text-muted-ink">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Donut({
  segments, size = 148, thickness = 16, centerLabel, centerValue,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--card-3)" strokeWidth={thickness} />
        {segments.map((s) => {
          const len = (s.value / total) * c;
          const dash = `${Math.max(0, len - 3)} ${c - Math.max(0, len - 3)}`;
          const el = (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              strokeLinecap="round"
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[20px] font-bold leading-none text-body" style={{ fontFamily: 'var(--font-display)' }}>{centerValue ?? total}</span>
        <span className="mt-1 text-[10px] uppercase tracking-wider text-muted-ink">{centerLabel ?? 'total'}</span>
      </div>
    </div>
  );
}

export function Sparkline({ values, color = 'var(--accent)', width = 84, height = 30 }: { values: number[]; color?: string; width?: number; height?: number }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * (width - 2) + 1;
      const y = height - 2 - ((v - min) / (max - min || 1)) * (height - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HorizontalBars({ rows, format = compactMoney }: { rows: { label: string; value: number; color?: string; hint?: string }[]; format?: (n: number) => string }) {
  const max = useMemo(() => Math.max(...rows.map((r) => r.value), 1), [rows]);
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex items-center justify-between gap-3 text-[11.5px]">
            <span className="truncate font-medium text-soft">{r.label}</span>
            <span className="shrink-0 font-semibold text-body">{format(r.value)}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--card-3)' }}>
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(r.value / max) * 100}%`, background: r.color ?? 'var(--accent)' }} />
          </div>
          {r.hint && <p className="mt-1 text-[10px] text-muted-ink">{r.hint}</p>}
        </div>
      ))}
    </div>
  );
}
