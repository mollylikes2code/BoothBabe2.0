// QuickAdd.jsx
import React, { useEffect, useState } from "react";
import useSales from "../state/useSales.js";
import useCatalog from "../state/useCatalog.js";


export default function QuickAdd({ open, onClose, onCreated }) {
  const { getAllSeries, addSeries, quickAddFabric } = useCatalog();
  const [seriesId, setSeriesId] = useState("");
  const [seriesName, setSeriesName] = useState("");
  const [patternName, setPatternName] = useState("");

  useEffect(() => {
    if (open) {
      setPatternName("");
      setSeriesName("");
    }
  }, [open]);

  if (!open) return null;

  function handleSave(e) {
    e.preventDefault();
    if (!patternName.trim()) return;

    let targetSeriesId = seriesId;
    if (!targetSeriesId) {
      // Create a new series by name if provided; else default to Misc
      const nameToUse = seriesName.trim() || "Miscellaneous";
      const s = addSeries(nameToUse);
      targetSeriesId = s.id;
    }
    const { fabric, series } = quickAddFabric(targetSeriesId, patternName.trim());
    onCreated?.({ fabric, series });
    onClose?.();
  }

  return (
    <div className="qa-backdrop" onClick={onClose}>
      <div className="qa-modal" onClick={e => e.stopPropagation()}>
        <h3 className="qa-title">Quick Add Fabric</h3>
        <form onSubmit={handleSave} className="qa-form">
          <label className="qa-label">
            Series (pick existing)
            <select value={seriesId} onChange={e => setSeriesId(e.target.value)}>
              <option value="">— None —</option>
              {getAllSeries.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>

          <div className="qa-or">or</div>

          <label className="qa-label">
            New Series Name
            <input
              type="text"
              placeholder="e.g., Summer Fruits"
              value={seriesName}
              onChange={e => setSeriesName(e.target.value)}
            />
          </label>

          <label className="qa-label">
            Pattern Name
            <input
              type="text"
              placeholder="e.g., Strawberry Picnic"
              autoFocus
              value={patternName}
              onChange={e => setPatternName(e.target.value)}
            />
          </label>

          <div className="qa-actions">
            <button type="button" onClick={onClose} className="btn ghost">Cancel</button>
            <button type="submit" className="btn primary">Save</button>
          </div>
        </form>
      </div>

      {/* Inline styles so this file is plug-and-play */}
      <style>{`
        .qa-backdrop {
          position: fixed; inset: 0; background: rgba(0,0,0,.35);
          display: grid; place-items: center; z-index: 50;
        }
        .qa-modal {
          background: #0b1220; color: #e6ebff; border: 1px solid #2b3550;
          width: min(520px, 92vw); border-radius: 16px; padding: 16px 16px 12px;
          box-shadow: 0 10px 30px rgba(0,0,0,.45);
        }
        .qa-title { margin: 4px 2px 12px; font-size: 1.125rem; font-weight: 700; }
        .qa-form { display: grid; gap: 10px; }
        .qa-label { display: grid; gap: 6px; font-size: .9rem; }
        .qa-label input, .qa-label select {
          background: #0f1730; border: 1px solid #2b3550; color: #e6ebff;
          padding: 10px 12px; border-radius: 10px; font-size: .95rem;
        }
        .qa-or { text-align: center; color: #9fb0ff; font-size: .8rem; margin: 2px 0; }
        .qa-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
        .btn {
          border-radius: 10px; padding: 10px 14px; border: 1px solid #2b3550; cursor: pointer;
          background: #121a34; color: #e6ebff; font-weight: 600;
        }
        .btn.ghost { background: transparent; }
        .btn.primary { background: linear-gradient(180deg, #3a63ff, #2a49cf); border-color: #3a63ff; }
        .btn:focus { outline: 2px solid #80a0ff; outline-offset: 2px; }
      `}</style>
    </div>
  );
}
