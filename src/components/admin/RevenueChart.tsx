"use client";

import { useState } from "react";
import { formatEuro } from "@/lib/pricing";

/**
 * Ricavi per mese di arrivo (una sola serie → un solo colore, nessuna legenda).
 * Barre sottili con estremità arrotondate di 4px ancorate alla base, griglia
 * recessiva, tooltip al passaggio (area di hover più ampia della barra),
 * tabella equivalente per screen reader.
 */
export function RevenueChart({ data, currentMonth }: { data: { month: string; cents: number }[]; currentMonth: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.cents));
  const nice = Math.ceil(max / 100 / 5000) * 5000 * 100 || 100;
  const W = 640;
  const H = 220;
  const padL = 44;
  const padB = 26;
  const plotW = W - padL - 8;
  const plotH = H - padB - 10;
  const step = plotW / data.length;
  const barW = Math.min(28, step * 0.5);
  const label = (m: string) => new Intl.DateTimeFormat("it-IT", { month: "short", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Ricavi per mese di arrivo">
        {[0, 0.5, 1].map((t) => {
          const y = 10 + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} x2={W - 8} y1={y} y2={y} className="stroke-line" strokeWidth={1} />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-fg-subtle text-[10px] tabular-nums">
                {Math.round((nice * t) / 100 / 1000)}k
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = Math.max(d.cents > 0 ? 2 : 0, (d.cents / nice) * plotH);
          const x = padL + step * i + (step - barW) / 2;
          const y = 10 + plotH - h;
          const r = Math.min(4, h / 2);
          const current = d.month === currentMonth;
          return (
            <g key={d.month} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={padL + step * i} y={10} width={step} height={plotH + padB} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${x} ${10 + plotH}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + barW - r}Q${x + barW} ${y} ${x + barW} ${y + r}V${10 + plotH}Z`}
                  className={hover === null || hover === i ? "fill-[#3B6A82] dark:fill-[#6093AC]" : "fill-[#3B6A82]/45 dark:fill-[#6093AC]/45"}
                  style={{ transition: "fill-opacity .2s" }}
                />
              )}
              <text x={x + barW / 2} y={H - 8} textAnchor="middle" className={current ? "fill-fg text-[10px] font-semibold" : "fill-fg-subtle text-[10px]"}>
                {label(d.month)}
              </text>
            </g>
          );
        })}
      </svg>
      {hover !== null && data[hover] && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-xl border border-line bg-bg px-3 py-2 text-xs shadow-lift"
          style={{ left: `${((padL + step * hover + step / 2) / W) * 100}%`, top: 0 }}
        >
          <p className="font-semibold capitalize">{label(data[hover].month)} {data[hover].month.slice(0, 4)}</p>
          <p className="tabular-nums text-fg-muted">{formatEuro(data[hover].cents)}</p>
        </div>
      )}
      <table className="sr-only">
        <caption>Ricavi per mese di arrivo</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <th scope="row">{d.month}</th>
              <td>{formatEuro(d.cents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
