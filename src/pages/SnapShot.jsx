// ================================
// File: src/pages/SnapShot.jsx   (Snapshot)
// ================================
import React, { useEffect, useMemo, useState } from "react";
import useSales from "../state/useSales.js";
import useEvent from "../state/useEvent.js";

export default function Snapshot() {
  const { sales = [] } = useSales();
  // Guard against older useEvent versions that don't expose sessions
  const ev = useEvent() || {};
  const eventStart = ev.eventStart ?? null;
  const sessions = Array.isArray(ev.sessions) ? ev.sessions : [];

  // ----- Card 1: Event / Today scope -----
  const { scopeName, scopedSales } = useMemo(() => {
    if (eventStart != null) {
      return {
        scopeName: "Event Sales / Today Sales",
        scopedSales: sales.filter((s) => Number(s.timestamp) >= Number(eventStart)),
      };
    }
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return {
      scopeName: "Today’s Sales",
      scopedSales: sales.filter((s) => Number(s.timestamp) >= d.getTime()),
    };
  }, [sales, eventStart]);

  // live-updating elapsed timer (only if event is running)
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (eventStart == null) return;
    const id = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [eventStart]);

  const kpi = useMemo(() => computeKPIs(scopedSales), [scopedSales]);
  const popular = useMemo(() => mostPopularItem(scopedSales), [scopedSales]);
  const recent = useMemo(() => {
    return [...scopedSales]
      .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0))
      .slice(0, 10);
  }, [scopedSales]);

  // ----- Card 2: All-Time grouped by events (fallback to day groups) -----
  const groupedByEvent = useMemo(() => {
    // Fallback: if no sessions recorded, group by day instead
    if (!sessions.length) {
      const byDay = new Map();
      for (const s of sales) {
        const d = new Date(Number(s.timestamp) || 0);
        d.setHours(0, 0, 0, 0);
        const key = d.toISOString();
        if (!byDay.has(key)) byDay.set(key, []);
        byDay.get(key).push(s);
      }
      return [...byDay.entries()]
        .sort((a, b) => new Date(b[0]) - new Date(a[0]))
        .map(([key, list]) => ({
          id: key,
          title: new Date(key).toLocaleDateString(),
          range: null,
          orders: list
            .slice()
            .sort(
              (a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0)
            ),
        }));
    }

    // Group by recorded event sessions
    const groups = sessions
      .map((sess) => {
        const start = Number(sess.start) || 0;
        const end = sess.end == null ? null : Number(sess.end);
        const inRange = (o) =>
          Number(o.timestamp) >= start && (end == null || Number(o.timestamp) <= end);
        const orders = sales
          .filter(inRange)
          .sort(
            (a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0)
          );
        return orders.length
          ? {
              id: String(sess.id ?? start),
              title: formatSessionTitle(sess),
              range: { start, end },
              orders,
            }
          : null;
      })
      .filter(Boolean);
    return groups;
  }, [sales, sessions]);

  const groups = groupedByEvent ?? []; // final safety

  return (
    <div className="grid gap-4">
      {/* Card: Event / Today Sales */}
      <div className="rounded-2xl p-4 bg-white/5 border border-white/10 grid gap-3">
        <div className="text-lg font-semibold">{scopeName}</div>

        {/* KPIs row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Kpi label="Current Revenue" value={`$${kpi.gross.toFixed(2)}`} />
          <Kpi label="Orders" value={kpi.orders} />
          <Kpi
            label="Most Popular Item"
            value={popular ? `${popular.name} (${popular.qty})` : "—"}
          />
          <Kpi
            label="Time Elapsed"
            value={
              eventStart != null
                ? formatDuration(Date.now() - Number(eventStart) + tick * 1000)
                : "—"
            }
          />
        </div>

        {/* Recent Sales Orders (collapsible rows) */}
        <Card title="Recent Sales Orders">
          {recent.length === 0 ? (
            <div className="opacity-70 text-sm">No orders yet ✨</div>
          ) : (
            <ul className="text-sm divide-y divide-white/10">
              {recent.map((o) => (
                <OrderRow key={o.id} order={o} />
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Card: All-Time Sales grouped by Event */}
      <div className="rounded-2xl p-4 bg-white/5 border border-white/10 grid gap-3">
        <div className="text-lg font-semibold">All-Time Sales</div>
        {groups.length === 0 ? (
          <div className="opacity-70 text-sm">No sales recorded yet.</div>
        ) : (
          <div className="grid gap-3">
            {groups.map((group) => {
              const gkpi = computeKPIs(group.orders);
              return (
                <div
                  key={group.id}
                  className="bg-white/5 rounded-xl border border-white/10"
                >
                  <div className="flex items-center justify-between p-3">
                    <div className="font-medium">
                      {group.title}
                      {group.range ? (
                        <span className="opacity-70 text-sm">
                          {" "}
                          — {fmtRange(group.range)}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-sm opacity-80">
                      {group.orders.length} orders · ${gkpi.gross.toFixed(2)}
                    </div>
                  </div>
                  <ul className="text-sm divide-y divide-white/10 px-3 pb-2">
                    {group.orders.map((o) => (
                      <OrderRow key={o.id} order={o} compact />
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- helpers & small components ---------- */

function computeKPIs(list) {
  const orders = list.length;
  const gross = list.reduce(
    (a, s) => a + (Number(s.total ?? s.subtotal) || 0),
    0
  );
  const items = list.reduce(
    (a, s) => a + s.items.reduce((x, i) => x + (i.qty || 0), 0),
    0
  );
  const aov = orders ? gross / orders : 0;
  return { orders, gross, items, aov };
}

function mostPopularItem(list) {
  const tally = new Map();
  for (const s of list) {
    for (const i of s.items) {
      if (!i?.name) continue;
      tally.set(i.name, (tally.get(i.name) || 0) + (i.qty || 0));
    }
  }
  let best = null;
  let qty = 0;
  for (const [name, q] of tally.entries()) {
    if (q > qty) {
      best = name;
      qty = q;
    }
  }
  return best ? { name: best, qty } : null;
}

function formatDuration(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return h
    ? `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`
    : `${m}:${String(ss).padStart(2, "0")}`;
}
function fmtTime(t) {
  return new Date(Number(t) || 0).toLocaleTimeString();
}
function fmtRange(r) {
  const s = new Date(r.start).toLocaleString();
  const e = r.end ? new Date(r.end).toLocaleString() : "now";
  return `${s} → ${e}`;
}
function formatSessionTitle(sess) {
  const d = new Date(Number(sess.start) || 0);
  const day = d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  return sess.end == null ? `Event · ${day} (ongoing)` : `Event · ${day}`;
}

function Kpi({ label, value }) {
  return (
    <div className="rounded-2xl p-4 bg-white/5 border border-white/10">
      <div className="text-xs opacity-70">{label}</div>
      <div className="text-xl font-semibold">{value}</div>
    </div>
  );
}
function Card({ title, children }) {
  return (
    <div className="rounded-2xl p-4 bg-white/5 border border-white/10">
      <div className="text-sm font-medium mb-2">{title}</div>
      {children}
    </div>
  );
}

function OrderRow({ order, compact = false }) {
  const [open, setOpen] = useState(false);
  const itemCount = order.items.reduce((a, i) => a + (i.qty || 0), 0);
  const when = fmtTime(order.timestamp);

  return (
    <li className={compact ? "py-2" : "py-2"}>
      <button
        className="flex w-full items-center justify-between gap-4 text-left"
        onClick={() => setOpen((v) => !v)}
        title="View details"
      >
        <span className="opacity-70 tabular-nums">{when}</span>
        <span className="opacity-80">{order.orderNumber || "—"}</span>
        <span className="opacity-70">{itemCount} items</span>
        <span className="font-semibold tabular-nums">
          ${Number(order.total ?? order.subtotal ?? 0).toFixed(2)}
        </span>
      </button>

      {open && (
        <div className="mt-2 bg-white/5 rounded-xl p-2">
          <div className="text-xs opacity-70 mb-1">
            Payment: {order.paymentType || "—"}
          </div>
          <ul className="grid gap-1">
            {order.items.map((line) => (
              <li key={line.id} className="flex justify-between">
                <span>
                  {line.name}
                  {line.fabricName ? ` · ${line.fabricName}` : ""}
                </span>
                <span className="tabular-nums">
                  ×{line.qty} · ${Number(line.price).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}
