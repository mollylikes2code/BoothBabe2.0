// useSales.js
import { useEffect, useMemo, useState } from "react";

const LS_KEY = "bb_sales_v2";

function readLS() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : { sales: [] };
  } catch {
    return { sales: [] };
  }
}
function writeLS(data) {
  localStorage.setItem(LS_KEY, JSON.stringify(data));
}
function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function useSales() {
  const [store, setStore] = useState(readLS);
  const [cart, setCart] = useState([]); // draft cart line items

  useEffect(() => writeLS(store), [store]);

  const cartTotal = useMemo(
    () => cart.reduce((sum, li) => sum + li.price * li.qty, 0),
    [cart]
  );

  function addLine({ typeId, typeName, usesFabric, fabricId = null, fabricLabel = "", price, qty }) {
    const p = Number(price) || 0;
    const q = Math.max(1, Number(qty) || 1);

    // Merge on: same type, same fabric (or both none), and same price
    const idx = cart.findIndex(li =>
      li.typeId === typeId &&
      (li.fabricId || null) === (fabricId || null) &&
      Number(li.price) === p
    );
    if (idx >= 0) {
      const next = [...cart];
      next[idx] = { ...next[idx], qty: next[idx].qty + q };
      setCart(next);
    } else {
      setCart(prev => [
        ...prev,
        {
          id: uid("li"),
          typeId,
          typeName,
          usesFabric: !!usesFabric,
          fabricId: fabricId || null,
          fabricLabel,
          price: p,
          qty: q,
        },
      ]);
    }
  }

  function updateLine(lineId, patch) {
    setCart(prev => prev.map(li => (li.id === lineId ? { ...li, ...patch } : li)));
  }
  function removeLine(lineId) {
    setCart(prev => prev.filter(li => li.id !== lineId));
  }
  function clearCart() {
    setCart([]);
  }

  function finalizeSale({ eventId = null } = {}) {
    if (cart.length === 0) return null;
    const sale = {
      id: uid("sale"),
      createdAt: new Date().toISOString(),
      eventId: eventId || null,
      items: cart.map(li => ({ ...li })), // snapshot
      grandTotal: cart.reduce((s, li) => s + li.price * li.qty, 0),
    };
    const next = { ...store, sales: [sale, ...store.sales] };
    setStore(next);
    clearCart();
    return sale;
  }

  return {
    // draft cart
    cart,
    cartTotal,
    addLine,
    updateLine,
    removeLine,
    clearCart,

    // submitted sales
    sales: store.sales,
    finalizeSale,
  };
}
