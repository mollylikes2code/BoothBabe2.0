// ⬇️ put this EXACTLY at the top of src/pages/Sales.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import useCatalog from "../state/useCatalog.js";   // ✅ lives in /src/state
import useSales from "../state/useSales.js";       // ✅ lives in /src/state
import QuickAdd from "../components/QuickAdd.jsx"; // ✅ lives in /src/components


export default function Sales() {
  // Catalog hooks
  const { getActiveTypes, getAllSeries, getFabricsBySeries } = useCatalog();

  // Sales hooks
  const { cart, cartTotal, addLine, updateLine, removeLine, clearCart, finalizeSale } = useSales();

  // Draft state (form)
  const [typeId, setTypeId] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState(1);

  const [seriesId, setSeriesId] = useState("s-misc"); // default “Miscellaneous”
  const [fabricId, setFabricId] = useState("");

  // Modal state
  const [openQuickAdd, setOpenQuickAdd] = useState(false);

  // Form helpers
  const typeObj = useMemo(() => getActiveTypes.find(t => t.id === typeId) || null, [getActiveTypes, typeId]);
  const usesFabric = !!typeObj?.usesFabric;

  const seriesOptions = getAllSeries;
  const fabricOptions = useMemo(() => getFabricsBySeries(seriesId), [getFabricsBySeries, seriesId]);

  // Price defaults to product type's default price on change
  useEffect(() => {
    if (typeObj) setPrice(typeObj.defaultPrice ?? 0);
  }, [typeObj]);

  // If user toggles a type that doesn't use fabric, clear fabric fields
  useEffect(() => {
    if (!usesFabric) {
      setFabricId("");
    }
  }, [usesFabric]);

  const priceInputRef = useRef(null);
  const qtyInputRef = useRef(null);

  function addToCart(e) {
    e?.preventDefault?.();
    if (!typeObj) return;

    const selectedFabric = usesFabric ? fabricOptions.find(f => f.id === fabricId) : null;
    if (usesFabric && !selectedFabric) {
      // require fabric if the type uses fabric
      alert("Please select a fabric pattern for this product type.");
      return;
    }

    const label = selectedFabric ? `${seriesOptions.find(s => s.id === selectedFabric.seriesId)?.name || "Series"} / ${selectedFabric.name}` : "";

    addLine({
      typeId: typeObj.id,
      typeName: typeObj.name,
      usesFabric,
      fabricId: selectedFabric?.id ?? null,
      fabricLabel: label,
      price: Number(price) || 0,
      qty: Math.max(1, Number(qty) || 1),
    });

    // Reset only qty; keep your current type & fabric for speed
    setQty(1);
    // Focus qty for rapid adds
    qtyInputRef.current?.focus();
  }

  function submitSale() {
    const sale = finalizeSale({});
    if (sale) {
      // simple toast
      alert("Sale submitted!");
    }
  }

  function handleQuickAddCreated({ fabric }) {
    // Auto select the newly created fabric + series
    setSeriesId(fabric.seriesId);
    setFabricId(fabric.id);
  }

  // Keyboard shortcut: Enter on Qty or Price should Add to Cart
  function onKeyDown(e) {
    if (e.key === "Enter") {
      addToCart(e);
    }
  }

  return (
    <div className="sales-page">
      {/* Add Item Form */}
      <section className="add-card">
        <h2 className="card-title">Add Item</h2>
        <form onSubmit={addToCart} className="form-grid">
          {/* Product Type */}
          <label className="f-label">
            Product Type
            <select
              value={typeId}
              onChange={(e) => setTypeId(e.target.value)}
              required
            >
              <option value="">— Select a type —</option>
              {getActiveTypes
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.usesFabric ? "• uses fabric" : ""}
                  </option>
                ))}
            </select>
          </label>

          {/* Series (conditional) */}
          {usesFabric && (
            <label className="f-label">
              Series
              <select
                value={seriesId}
                onChange={(e) => { setSeriesId(e.target.value); setFabricId(""); }}
              >
                {seriesOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          )}

          {/* Fabric (conditional) */}
          {usesFabric && (
            <label className="f-label">
              Fabric Pattern
              <div className="row">
                <select
                  className="grow"
                  value={fabricId}
                  onChange={(e) => setFabricId(e.target.value)}
                >
                  <option value="">— Select pattern —</option>
                  {fabricOptions.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
                <button type="button" className="btn ghost" onClick={() => setOpenQuickAdd(true)}>+ Quick Add</button>
              </div>
            </label>
          )}

          {/* Price */}
          <label className="f-label">
            Price
            <input
              ref={priceInputRef}
              type="number"
              step="0.01"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              onKeyDown={onKeyDown}
              required
            />
          </label>

          {/* Quantity */}
          <label className="f-label">
            Quantity
            <input
              ref={qtyInputRef}
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              onKeyDown={onKeyDown}
              required
            />
          </label>

          <div className="actions">
            <button className="btn primary" type="submit">Add to Cart</button>
          </div>
        </form>
      </section>

      {/* Cart */}
      <section className="cart-card">
        <div className="cart-head">
          <h2 className="card-title">Current Cart</h2>
          {cart.length > 0 && (
            <button className="btn ghost" onClick={clearCart}>Clear</button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="empty">No items yet. Add something above.</div>
        ) : (
          <ul className="cart-list">
            {cart.map((li) => (
              <li key={li.id} className="cart-row">
                <div className="info">
                  <div className="top">
                    <strong>{li.typeName}</strong>
                    {li.fabricLabel ? <span className="meta"> • {li.fabricLabel}</span> : null}
                  </div>
                  <div className="sub">
                    ${li.price.toFixed(2)} × {li.qty} = <b>${(li.price * li.qty).toFixed(2)}</b>
                  </div>
                </div>

                <div className="edit">
                  <label>
                    Price
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={li.price}
                      onChange={e => updateLine(li.id, { price: Number(e.target.value) || 0 })}
                    />
                  </label>
                  <label>
                    Qty
                    <input
                      type="number"
                      min="1"
                      value={li.qty}
                      onChange={e => updateLine(li.id, { qty: Math.max(1, Number(e.target.value) || 1) })}
                    />
                  </label>
                  <button className="btn danger" onClick={() => removeLine(li.id)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Submit footer */}
      <footer className="submit-bar">
        <div className="total">Total: <b>${cartTotal.toFixed(2)}</b></div>
        <button className="btn primary lg" disabled={cart.length === 0} onClick={submitSale}>
          Submit Sale
        </button>
      </footer>

      {/* Quick Add Modal */}
      <QuickAdd
        open={openQuickAdd}
        onClose={() => setOpenQuickAdd(false)}
        onCreated={handleQuickAddCreated}
      />

      {/* Inline styles for drop-in usage */}
      <style>{`
        .sales-page {
          display: grid; gap: 16px; padding: 16px; height: 100%;
          grid-template-rows: auto 1fr auto;
          background: var(--wallpaper, radial-gradient(60% 60% at 70% 10%, #15203f 0%, transparent 60%));
        }
        .card-title { font-size: 1.05rem; font-weight: 700; margin: 0 0 8px; }
        .add-card, .cart-card {
          background: rgba(10, 16, 32, .6); border: 1px solid #2b3550; color: #e6ebff;
          border-radius: 16px; padding: 12px;
        }
        .form-grid {
          display: grid;
          grid-template-columns: repeat(12, 1fr);
          gap: 10px;
          align-items: end;
        }
        .f-label { display: grid; gap: 6px; font-size: .9rem; grid-column: span 6; }
        .f-label input, .f-label select {
          background: #0f1730; border: 1px solid #2b3550; color: #e6ebff;
          padding: 10px 12px; border-radius: 10px; font-size: .95rem;
        }
        .row { display: flex; gap: 8px; align-items: center; }
        .grow { flex: 1 1 auto; }

        .actions { grid-column: 1 / -1; display: flex; justify-content: flex-end; margin-top: 4px; }

        .cart-head { display: flex; justify-content: space-between; align-items: center; }
        .empty { opacity: .8; padding: 8px; }
        .cart-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
        .cart-row {
          display: grid; gap: 8px; grid-template-columns: 1fr auto;
          border: 1px solid #283150; border-radius: 12px; padding: 8px;
          background: #0b1220;
        }
        .info .top { font-size: .95rem; }
        .meta { opacity: .8; }
        .sub { font-size: .9rem; opacity: .9; margin-top: 2px; }

        .edit { display: flex; align-items: end; gap: 8px; }
        .edit label { display: grid; gap: 4px; font-size: .8rem; }
        .edit input {
          width: 100px; background: #0f1730; border: 1px solid #2b3550; color: #e6ebff;
          padding: 8px 10px; border-radius: 8px;
        }

        .submit-bar {
          position: sticky; bottom: 0; display: flex; justify-content: space-between; align-items: center;
          background: linear-gradient(180deg, rgba(10,16,32,.5), rgba(10,16,32,.9));
          border: 1px solid #2b3550; border-radius: 16px; padding: 10px 12px; backdrop-filter: blur(6px);
          color: #e6ebff;
        }
        .total { font-size: 1rem; }

        .btn {
          border-radius: 10px; padding: 10px 14px; border: 1px solid #2b3550; cursor: pointer;
          background: #121a34; color: #e6ebff; font-weight: 600;
        }
        .btn.ghost { background: transparent; }
        .btn.primary { background: linear-gradient(180deg, #3a63ff, #2a49cf); border-color: #3a63ff; }
        .btn.danger { background: #2a1730; border-color: #6a2f55; }
        .btn.lg { font-size: 1rem; padding: 12px 16px; }
        .btn:focus { outline: 2px solid #80a0ff; outline-offset: 2px; }
      `}</style>
    </div>
  );
}
