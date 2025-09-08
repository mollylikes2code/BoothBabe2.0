// useCatalog.js
import { useEffect, useMemo, useState } from "react";

const LS_KEY = "bb_catalog_v2";

// Initial seed so the page isn't empty on first run
const seed = {
  productTypes: [
    { id: "pt-keychain", name: "Keychain", defaultPrice: 8, usesFabric: true, isActive: true },
    { id: "pt-sticker",  name: "Sticker",  defaultPrice: 3, usesFabric: false, isActive: true },
  ],
  // series = broader bucket; fabrics (patterns) live inside series
  series: [
    { id: "s-misc", name: "Miscellaneous", isActive: true },
  ],
  fabrics: [
    { id: "f-misc-1", seriesId: "s-misc", name: "Assorted Prints", isActive: true },
  ],
};

function readLS() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : seed;
  } catch {
    return seed;
  }
}
function writeLS(data) {
  localStorage.setItem(LS_KEY, JSON.stringify(data));
}

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function useCatalog() {
  const [db, setDb] = useState(readLS);

  useEffect(() => writeLS(db), [db]);

  // ------------- Product Types -------------
  const getActiveTypes = useMemo(() => {
    return db.productTypes.filter(t => t.isActive);
  }, [db.productTypes]);

  function addProductType({ name, defaultPrice = 0, usesFabric = false }) {
    const next = {
      ...db,
      productTypes: [
        ...db.productTypes,
        { id: uid("pt"), name, defaultPrice: Number(defaultPrice) || 0, usesFabric: !!usesFabric, isActive: true },
      ],
    };
    setDb(next);
  }

  function updateProductType(id, patch) {
    const next = {
      ...db,
      productTypes: db.productTypes.map(pt => pt.id === id ? { ...pt, ...patch } : pt),
    };
    setDb(next);
  }

  // ------------- Series & Fabrics -------------
  const getAllSeries = useMemo(() => {
    // Keep Misc first, rest alphabetical
    const arr = [...db.series].sort((a, b) => {
      if (a.name === "Miscellaneous") return -1;
      if (b.name === "Miscellaneous") return 1;
      return a.name.localeCompare(b.name);
    });
    return arr.filter(s => s.isActive);
  }, [db.series]);

  function addSeries(name) {
    const exist = db.series.find(s => s.name.toLowerCase() === name.toLowerCase());
    if (exist) return exist;
    const s = { id: uid("s"), name, isActive: true };
    const next = { ...db, series: [...db.series, s] };
    setDb(next);
    return s;
  }

  function getFabricsBySeries(seriesId) {
    return db.fabrics.filter(f => f.seriesId === seriesId && f.isActive)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  function quickAddFabric(seriesNameOrId, patternName) {
    // Accept either a seriesId or a name (create new series if needed)
    let series = db.series.find(s => s.id === seriesNameOrId);
    if (!series) {
      // maybe it's a name—create/find
      series = db.series.find(s => s.name.toLowerCase() === String(seriesNameOrId).toLowerCase());
      if (!series) {
        series = addSeries(seriesNameOrId);
      }
    }
    const f = { id: uid("f"), seriesId: series.id, name: patternName, isActive: true };
    const next = { ...db, fabrics: [...db.fabrics, f] };
    setDb(next);
    return { fabric: f, series };
  }

  return {
    // raw db (if you need it)
    catalog: db,

    // product types
    getActiveTypes,
    addProductType,
    updateProductType,

    // series & fabrics
    getAllSeries,
    getFabricsBySeries,
    addSeries,
    quickAddFabric,
  };
}
