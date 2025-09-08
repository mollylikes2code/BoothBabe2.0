// src/pages/ProductSettings.jsx
import React, { useEffect, useMemo, useState } from "react";

/* LocalStorage keys */
const LS_TYPES   = "bb2_product_types";
const LS_FABRICS = "bb2_fabrics";
const LS_SERIES  = "bb2_series";

/* Seeds */
const SEED_TYPES = [
  { id: "scrunchie", name: "Scrunchie",    defaultPrice: 5,  requiresFabric: true  },
  { id: "pouch",     name: "Zipper Pouch", defaultPrice: 10, requiresFabric: true  },
  { id: "buttons",   name: "Buttons",      defaultPrice: 2,  requiresFabric: false },
];

const safeParse = (raw, fallback) => { try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } };
const uid = () => (typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : "id_" + Math.random().toString(36).slice(2, 10));

/* Lightweight modal (same pattern you already use) */
function Modal({ title = "Edit", open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="bb-modal__backdrop" onClick={onClose}>
      <div className="bb-modal__card" role="dialog" aria-modal="true" aria-label={title} onClick={(e)=>e.stopPropagation()}>
        <div className="bb-modal__header">
          <div className="bb-modal__title">{title}</div>
          <button className="bb-modal__close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="bb-modal__body">{children}</div>
      </div>
    </div>
  );
}

export default function ProductSettings() {
  /* ---------- data ---------- */
  const [types, setTypes] = useState(() => safeParse(localStorage.getItem(LS_TYPES), SEED_TYPES));
  useEffect(() => { try { localStorage.setItem(LS_TYPES, JSON.stringify(types)); } catch {} }, [types]);

  const [fabrics, setFabrics] = useState(() => safeParse(localStorage.getItem(LS_FABRICS), []));
  useEffect(() => { try { localStorage.setItem(LS_FABRICS, JSON.stringify(fabrics)); } catch {} }, [fabrics]);

  const [series, setSeries] = useState(() => safeParse(localStorage.getItem(LS_SERIES), [])); // [{id,name}]
  useEffect(() => { try { localStorage.setItem(LS_SERIES, JSON.stringify(series)); } catch {} }, [series]);

  /* ---------- derived ---------- */
  const seriesCounts = useMemo(() => {
    const m = new Map();
    fabrics.forEach(f => {
      const key = f.series?.trim() || "Miscellaneous";
      m.set(key, (m.get(key) || 0) + 1);
    });
    return m;
  }, [fabrics]);

  const allSeriesNames = useMemo(() => {
    const names = new Set(series.map(s => s.name));
    seriesCounts.forEach((_n, name) => names.add(name));
    return [...names].sort((a,b) => a.localeCompare(b));
  }, [series, seriesCounts]);

  const fabricsBySeries = useMemo(() => {
    const by = new Map();
    fabrics.forEach(f => {
      const key = f.series?.trim() || "Miscellaneous";
      if (!by.has(key)) by.set(key, []);
      by.get(key).push(f);
    });
    by.forEach(list => list.sort((a,b)=>a.name.localeCompare(b.name)));
    return by;
  }, [fabrics]);

  /* ---------- section edit toggles ---------- */
  const [editTypesMode, setEditTypesMode]       = useState(false);
  const [editFabricsMode, setEditFabricsMode]   = useState(false);
  const [editSeriesMode, setEditSeriesMode]     = useState(false);

  /* ---------- NEW: collapse/expand ---------- */
  const [openTypes, setOpenTypes]     = useState(true);
  const [openFabrics, setOpenFabrics] = useState(true);
  const [openSeries, setOpenSeries]   = useState(true);

  /* ---------- modals ---------- */
  const [editType, setEditType]     = useState(null);
  const [editFabric, setEditFabric] = useState(null);
  const [editSeries, setEditSeries] = useState(null);

  /* ---------- handlers: types ---------- */
  function addType(initial = { name: "", defaultPrice: "", requiresFabric: true }) {
    setEditType({ id: null, ...initial });
  }
  function saveType() {
    if (!editType) return;
    const name = String(editType.name || "").trim();
    const price = Number(editType.defaultPrice);
    if (!name || Number.isNaN(price)) return;

    if (editType.id) {
      setTypes(prev => prev.map(t => t.id === editType.id ? { ...t, name, defaultPrice: price, requiresFabric: !!editType.requiresFabric } : t));
    } else {
      setTypes(prev => prev.concat({
        id: name.toLowerCase().replace(/\s+/g, "-") + "_" + Date.now(),
        name, defaultPrice: price, requiresFabric: !!editType.requiresFabric
      }));
    }
    setEditType(null);
  }
  function deleteType(id) { setTypes(prev => prev.filter(t => t.id !== id)); }

  /* ---------- handlers: fabrics ---------- */
  function addFabric(initial = { name: "", series: "", img: "" }) {
    setEditFabric({ id: null, ...initial });
  }
  function saveFabric() {
    if (!editFabric) return;
    const name = String(editFabric.name || "").trim();
    if (!name) return;
    const next = {
      id: editFabric.id || uid(),
      name,
      series: (editFabric.series || "").trim() || null,
      img: (editFabric.img || "").trim() || null,
    };
    setFabrics(prev => {
      const exists = prev.some(f => f.id === editFabric.id);
      return exists ? prev.map(f => (f.id === editFabric.id ? next : f)) : prev.concat(next);
    });
    setEditFabric(null);
  }
  function deleteFabric(id) { setFabrics(prev => prev.filter(f => f.id !== id)); }

  /* ---------- handlers: series ---------- */
  function addSeries(initial = { name: "" }) {
    setEditSeries({ id: null, ...initial });
  }
  function saveSeries() {
    if (!editSeries) return;
    const name = String(editSeries.name || "").trim();
    if (!name) return;

    if (editSeries.id) {
      const prevName = series.find(s => s.id === editSeries.id)?.name;
      setSeries(prev => prev.map(s => s.id === editSeries.id ? { ...s, name } : s));
      if (prevName && prevName !== name) {
        setFabrics(prev => prev.map(f => (f.series?.trim() === prevName ? { ...f, series: name } : f)));
      }
    } else {
      setSeries(prev => prev.concat({ id: uid(), name }));
    }
    setEditSeries(null);
  }
  function deleteSeries(id) {
    const s = series.find(x => x.id === id);
    setSeries(prev => prev.filter(x => x.id !== id));
    if (s) setFabrics(prev => prev.map(f => (f.series?.trim() === s.name ? { ...f, series: null } : f)));
  }

  /* ============================== UI ============================== */
  return (
    <div className="grid gap-3 max-w-3xl">
      {/* page intro (kept light) */}
      <div className="rounded-2xl p-4 bg-white/5 border border-white/10 grid gap-1">
        <div className="text-lg font-semibold">Product Settings</div>
        <p className="opacity-80 text-sm">
          Create and manage product <b>types</b>, <b>fabric patterns</b>, and <b>series</b>.
        </p>
      </div>

      {/* ===================== CARD: PRODUCT TYPES ===================== */}
      <div className="mg-card" data-open={openTypes}>
        <div className="mg-card__title">
          <button
            className="mg-caret"
            aria-label={openTypes ? "Collapse Product Types" : "Expand Product Types"}
            onClick={()=>setOpenTypes(v=>!v)}
          >
            ▸
          </button>
          <span>Product Types</span>
          <div className="mg-title-actions">
            <button className="secondary" onClick={()=>setEditTypesMode(v=>!v)}>{editTypesMode ? "Done" : "Edit"}</button>
            <button className="primary" onClick={()=>addType()}>Add New Type</button>
          </div>
        </div>

        <div className="mg-card__content">
          {types.length === 0 ? (
            <div className="opacity-80 text-sm">No product types yet. Add your first one ✨</div>
          ) : (
            <ul className="grid gap-2">
              {types.map(t => (
                <li key={t.id} className="mg-row mg-row--two">
                  <div className="mg-row__left">
                    <div className="font-medium">{t.name}</div>
                  </div>
                  <div className="mg-row__right">
                    <div className="tabular-nums opacity-80">${Number(t.defaultPrice).toFixed(2)}</div>
                    {editTypesMode && (
                      <div className="mg-row__buttons">
                        <button className="secondary" onClick={()=>setEditType({ ...t })}>Edit</button>
                        <button className="danger" onClick={()=>deleteType(t.id)}>Delete</button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* ==================== CARD: FABRIC PATTERNS ==================== */}
      <div className="mg-card" data-open={openFabrics}>
        <div className="mg-card__title">
          <button
            className="mg-caret"
            aria-label={openFabrics ? "Collapse Fabric Patterns" : "Expand Fabric Patterns"}
            onClick={()=>setOpenFabrics(v=>!v)}
          >
            ▸
          </button>
          <span>Fabric Patterns</span>
          <div className="mg-title-actions">
            <button className="secondary" onClick={()=>setEditFabricsMode(v=>!v)}>{editFabricsMode ? "Done" : "Edit"}</button>
            <button className="primary" onClick={()=>setEditFabric({ id:null, name:"", series:"", img:"" })}>Add New Fabric</button>
          </div>
        </div>

        <div className="mg-card__content">
          {fabrics.length === 0 ? (
            <div className="opacity-80 text-sm">No fabrics yet. Add some patterns ✨</div>
          ) : (
            <div className="grid gap-4">
              {[...fabricsBySeries.keys()].sort().map(seriesName => (
                <div key={seriesName} className="grid gap-2">
                  <div className="text-sm font-medium opacity-80">
                    {seriesName} · {(seriesCounts.get(seriesName) ?? 0)} fabric(s)
                  </div>
                  <ul className="grid gap-2">
                    {fabricsBySeries.get(seriesName).map(f => (
                      <li key={f.id} className="mg-row mg-row--two">
                        <div className="mg-row__left">
                          <div className="mg-thumb">
                            {f.img ? <img alt={f.name} src={f.img}/> : <span>—</span>}
                          </div>
                          <div>
                            <div className="font-medium">{f.name}</div>
                            <div className="text-xs opacity-70">{f.series || "Miscellaneous"}</div>
                          </div>
                        </div>
                        <div className="mg-row__right">
                          {editFabricsMode && (
                            <div className="mg-row__buttons">
                              <button className="secondary" onClick={()=>setEditFabric({ ...f })}>Edit</button>
                              <button className="danger" onClick={()=>deleteFabric(f.id)}>Delete</button>
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ======================== CARD: SERIES ========================= */}
      <div className="mg-card" data-open={openSeries}>
        <div className="mg-card__title">
          <button
            className="mg-caret"
            aria-label={openSeries ? "Collapse Series" : "Expand Series"}
            onClick={()=>setOpenSeries(v=>!v)}
          >
            ▸
          </button>
          <span>Series</span>
          <div className="mg-title-actions">
            <button className="secondary" onClick={()=>setEditSeriesMode(v=>!v)}>{editSeriesMode ? "Done" : "Edit"}</button>
            <button className="primary" onClick={()=>setEditSeries({ id:null, name:"" })}>Add Series</button>
          </div>
        </div>

        <div className="mg-card__content">
          {allSeriesNames.length === 0 ? (
            <div className="opacity-80 text-sm">No series yet. You can add one or let fabrics create them automatically.</div>
          ) : (
            <ul className="grid gap-2">
              {allSeriesNames.map(name => {
                const s = series.find(x => x.name === name) || null;
                const count = seriesCounts.get(name) ?? 0;
                return (
                  <li key={name} className="mg-row mg-row--two">
                    <div className="mg-row__left">
                      <div className="font-medium">{name}</div>
                    </div>
                    <div className="mg-row__right">
                      <span className="bb-pill">{count} fabric{count === 1 ? "" : "s"}</span>
                      {editSeriesMode && (
                        <div className="mg-row__buttons">
                          {s ? (
                            <>
                              <button className="secondary" onClick={()=>setEditSeries({ ...s })}>Rename</button>
                              <button className="danger" onClick={()=>deleteSeries(s.id)}>Delete</button>
                            </>
                          ) : (
                            <button className="secondary" onClick={()=>setEditSeries({ id:null, name })}>Make Editable</button>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* -------------------- Modals -------------------- */}
      <Modal title={editType?.id ? "Edit Product Type" : "Add Product Type"} open={!!editType} onClose={()=>setEditType(null)}>
        {editType && (
          <div className="grid gap-3">
            <label className="grid gap-1">
              <span className="text-sm opacity-80">Name</span>
              <input className="bb-input" value={editType.name || ""} onChange={e=>setEditType({...editType, name:e.target.value})}/>
            </label>
            <label className="grid gap-1">
              <span className="text-sm opacity-80">Default Price</span>
              <input className="bb-input" type="number" step="0.01" value={editType.defaultPrice} onChange={e=>setEditType({...editType, defaultPrice:e.target.value})}/>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={!!editType.requiresFabric} onChange={e=>setEditType({...editType, requiresFabric:e.target.checked})}/>
              <span className="text-sm opacity-90">Requires Fabric</span>
            </label>
            <div className="flex gap-2 justify-end">
              <button className="secondary" onClick={()=>setEditType(null)}>Cancel</button>
              <button className="primary" onClick={saveType}>Save</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal title={editFabric?.id ? "Edit Fabric" : "Add Fabric"} open={!!editFabric} onClose={()=>setEditFabric(null)}>
        {editFabric && (
          <div className="grid gap-3">
            <label className="grid gap-1">
              <span className="text-sm opacity-80">Pattern / Fabric Name</span>
              <input className="bb-input" value={editFabric.name || ""} onChange={e=>setEditFabric({...editFabric, name:e.target.value})}/>
            </label>
            <label className="grid gap-1">
              <span className="text-sm opacity-80">Series</span>
              <input className="bb-input" list="bb-series" value={editFabric.series || ""} onChange={e=>setEditFabric({...editFabric, series:e.target.value})} placeholder="e.g., Pokémon"/>
              <datalist id="bb-series">
                {allSeriesNames.map(n => <option key={n} value={n} />)}
              </datalist>
            </label>
            <label className="grid gap-1">
              <span className="text-sm opacity-80">Image URL (optional)</span>
              <input className="bb-input" value={editFabric.img || ""} onChange={e=>setEditFabric({...editFabric, img:e.target.value})} placeholder="https://…"/>
            </label>
            <div className="flex gap-2 justify-end">
              <button className="secondary" onClick={()=>setEditFabric(null)}>Cancel</button>
              <button className="primary" onClick={saveFabric}>Save</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal title={editSeries?.id ? "Rename Series" : "Add Series"} open={!!editSeries} onClose={()=>setEditSeries(null)}>
        {editSeries && (
          <div className="grid gap-3">
            <label className="grid gap-1">
              <span className="text-sm opacity-80">Series Name</span>
              <input className="bb-input" value={editSeries.name || ""} onChange={e=>setEditSeries({...editSeries, name:e.target.value})}/>
            </label>
            <div className="flex gap-2 justify-end">
              <button className="secondary" onClick={()=>setEditSeries(null)}>Cancel</button>
              <button className="primary" onClick={saveSeries}>Save</button>
            </div>
          </div>
        )}
      </Modal>

      {/* datalist for fabric modal */}
      <datalist id="bb-series">
        {allSeriesNames.map(n => <option key={n} value={n} />)}
      </datalist>
    </div>
  );
}
