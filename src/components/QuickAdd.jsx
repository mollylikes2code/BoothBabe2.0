// src/components/QuickAdd.jsx
import { useState } from "react";

export default function QuickAdd({ open = false, onClose = () => {}, onCreated = () => {} }) {
  const [name, setName] = useState("");

  if (!open) return null;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", display: "grid", placeItems: "center" }}>
      <div style={{ background: "white", padding: 16, borderRadius: 12, minWidth: 320 }}>
        <h3 style={{ marginTop: 0 }}>Quick Add</h3>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name…" />
        <div style={{ marginTop: 12, display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onClose}>Cancel</button>
          <button onClick={() => { onCreated({ name }); onClose(); }}>Add</button>
        </div>
      </div>
    </div>
  );
}
