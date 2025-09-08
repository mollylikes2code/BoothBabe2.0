// src/pages/AddFabric.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { saveFabricImage, getFabricImageURL, deleteFabricImage } from "../state/imageStore.js";

const LS_SERIES  = "bb2_series";
const LS_FABRICS = "bb2_fabrics";

function safeParse(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; }
  catch { return fallback; }
}
function save(key, val){ try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }
function uid(){ return typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : "id_" + Math.random().toString(36).slice(2,10); }

export default function AddFabricPage(){
  // --- state (persisted) ---
  const [series,  setSeries]  = useState(() => safeParse(LS_SERIES, [])); // [{id,name}]
  const [fabrics, setFabrics] = useState(() => {
    const raw = safeParse(LS_FABRICS, []);
    return Array.isArray(raw) ? raw.map(f => f.seriesId === undefined ? { ...f, seriesId: null } : f) : [];
  });

  useEffect(()=> save(LS_SERIES, series),  [series]);
  useEffect(()=> save(LS_FABRICS, fabrics),[fabrics]);

  // --- actions ---
  const addSeries = useCallback((name) => {
    const n = String(name || "").trim();
    if(!n) return null;
    const exists = series.find(s => s.name.toLowerCase() === n.toLowerCase());
    if (exists) return exists;
    const s = { id: uid(), name: n };
    setSeries(prev => prev.concat(s));
    return s;
  }, [series]);

  const addFabric = useCallback(({ name, seriesId=null })=>{
    const n = String(name || "").trim();
    if(!n) return null;
    const f = { id: uid(), name: n, seriesId, img: null };  // we store image in IndexedDB
    setFabrics(prev => prev.concat(f));
    return f;
  }, []);

  const removeFabric = useCallback(async (id)=>{
    await deleteFabricImage(id).catch(()=>{});
    setFabrics(prev => prev.filter(f => f.id !== id));
  }, []);

  // --- derive for library ---
  const seriesIndex = useMemo(() => {
    const ix = new Map(series.map(s => [s.id, s.name]));
    ix.set(null, "Unsorted");
    return ix;
  }, [series]);

  const grouped = useMemo(() => {
    const map = new Map(); // sid -> [fabrics]
    fabrics.forEach(f => {
      const sid = f.seriesId ?? null;
      if (!map.has(sid)) map.set(sid, []);
      map.get(sid).push(f);
    });
    const entries = [...map.entries()].sort((a,b) => {
      const an = seriesIndex.get(a[0]) || "Unsorted";
      const bn = seriesIndex.get(b[0]) || "Unsorted";
      if (an === "Unsorted") return 1;
      if (bn === "Unsorted") return -1;
      return an.localeCompare(bn);
    });
    return entries.map(([sid, list]) => ({
      seriesId: sid,
      seriesName: seriesIndex.get(sid) || "Unsorted",
      items: [...list].sort((x,y)=>x.name.localeCompare(y.name))
    }));
  }, [fabrics, seriesIndex]);

  return (
    <div className="mg-grid">
      <AddFabricForm
        series={series}
        onAddSeries={addSeries}
        onAddFabric={addFabric}
      />
      <FabricLibrary
        groups={grouped}
        onRemove={removeFabric}
      />
    </div>
  );
}

/* -------------------------- Add Fabric Form -------------------------- */
function AddFabricForm({ series, onAddSeries, onAddFabric }){
  const [name, setName] = useState("");
  const [seriesId, setSeriesId] = useState("");
  const [file, setFile] = useState(null);

  function handleAddSeries(){
    const name = prompt("New series name?");
    if (!name) return;
    const s = onAddSeries?.(name);
    if (s?.id) setSeriesId(s.id);
  }

  async function handleSave(){
    if(!name.trim()) return;
    const created = onAddFabric?.({ name, seriesId: seriesId || null });
    if (created?.id && file) {
      await saveFabricImage(created.id, file);
    }
    // reset
    setName(""); setSeriesId(""); setFile(null);
  }

  return (
    <div className="mg-card">
      <div className="mg-card__title">Add New Fabric</div>

      <div className="mg-fields">
        <label className="mg-field">
          <span>Pattern / Fabric Name</span>
          <input className="mg-input" value={name} onChange={e=>setName(e.target.value)} placeholder="e.g., Eevee Friends" />
        </label>

        <div className="mg-field-row">
          <label className="mg-field">
            <span>Series</span>
            <div className="mg-inline">
              <select className="mg-select" value={seriesId} onChange={e=>setSeriesId(e.target.value)}>
                <option value="">Unsorted</option>
                {series.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button className="mg-btn" type="button" onClick={handleAddSeries}>+ New</button>
            </div>
          </label>

          <label className="mg-field">
            <span>Icon Image (optional)</span>
            <input
              className="mg-input mg-input--file"
              type="file"
              accept="image/*"
              onChange={(e)=>setFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>
      </div>

      <div className="mg-actions">
        <button className="mg-btn mg-btn--primary" onClick={handleSave}>Save Fabric</button>
      </div>
    </div>
  );
}

/* ------------------------- Fabric Library List ----------------------- */
function FabricLibrary({ groups, onRemove }){
  const [q, setQ] = useState("");
  const [manage, setManage] = useState(false); // 🔒 hide deletes by default

  const filtered = useMemo(() => {
    if(!q.trim()) return groups;
    const s = q.toLowerCase();
    return groups.map(g => ({
      ...g,
      items: g.items.filter(f => f.name.toLowerCase().includes(s))
    })).filter(g => g.items.length);
  }, [groups, q]);

  const total = useMemo(() => groups.reduce((n,g)=>n+g.items.length,0), [groups]);

  function confirmRemove(fabric){
    const ok = confirm(`Delete “${fabric.name}”? This cannot be undone.`);
    if (!ok) return;
    onRemove?.(fabric.id);
  }

  return (
    <div className="mg-card">
      <div className="mg-card__title">
        Fabrics
        <span className="mg-chip">{total}</span>
      </div>

      {/* toolbar: search (left) + manage toggle (right) */}
      <div className="mg-toolbar">
        <input
          className="mg-input"
          value={q}
          onChange={(e)=>setQ(e.target.value)}
          placeholder="Search fabrics…"
        />
        <button
          className={"mg-btn" + (manage ? " mg-btn--danger" : "")}
          type="button"
          aria-pressed={manage}
          onClick={() => setManage(m => !m)}
          title={manage ? "Exit manage mode" : "Show delete buttons"}
        >
          {manage ? "Done" : "Manage"}
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="mg-empty">No fabrics match — try a different search ✨</div>
      ) : (
        <div className="mg-groups">
          {filtered.map(group => (
            <section key={group.seriesId ?? "unsorted"} className="mg-group">
              <header className="mg-group__header">
                <h3 className="mg-group__title">{group.seriesName}</h3>
                <span className="mg-group__count">{group.items.length}</span>
              </header>

              <ul className="mg-list">
                {group.items.map(f => (
                  <li key={f.id} className="mg-row">
                    <FabricThumb id={f.id} name={f.name} />
                    <div className="mg-row__body">
                      <div className="mg-row__title">{f.name}</div>
                      <div className="mg-row__meta">{group.seriesName}</div>
                    </div>

                    {/* Only show delete when in manage mode */}
                    {manage ? (
                      <button
                        className="mg-btn mg-btn--danger"
                        onClick={()=>confirmRemove(f)}
                      >
                        Delete
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}


function FabricThumb({ id, name }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let revoked = null, alive = true;
    (async () => {
      const u = await getFabricImageURL(id);
      if (alive && u) { setUrl(u); revoked = u; }
    })();
    return () => { if (revoked) URL.revokeObjectURL(revoked); alive = false; };
  }, [id]);
  return (
    <div className="mg-imgbubble">
      {url ? <img src={url} alt={name} /> : <span>✦</span>}
    </div>
  );
}
