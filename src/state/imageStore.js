// src/state/imageStore.js
// Persistent browser storage for fabric images (IndexedDB + optional downscale)
const DB_NAME = "bb2";
const DB_VERSION = 1;
const STORE = "images";

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(key, value) {
  return openDB().then(
    db =>
      new Promise((res, rej) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      })
  );
}
function idbGet(key) {
  return openDB().then(
    db =>
      new Promise((res, rej) => {
        const tx = db.transaction(STORE, "readonly");
        const r = tx.objectStore(STORE).get(key);
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => rej(r.error);
      })
  );
}
function idbDel(key) {
  return openDB().then(
    db =>
      new Promise((res, rej) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(key);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      })
  );
}

// Optional: downscale for thumbnails (preserves EXIF rotation via createImageBitmap)
async function downscaleToWebp(file, maxSize = 320, quality = 0.9) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));

    const canvas = typeof OffscreenCanvas !== "undefined"
      ? new OffscreenCanvas(w, h)
      : Object.assign(document.createElement("canvas"), { width: w, height: h });

    if (!canvas.width) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bmp, 0, 0, w, h);

    const blob = canvas.convertToBlob
      ? await canvas.convertToBlob({ type: "image/webp", quality })
      : await new Promise(r => canvas.toBlob(r, "image/webp", quality));

    return blob || file;
  } catch {
    // If anything fails, just store the original file
    return file;
  }
}

const keyFor = (fabricId) => `fabric:${fabricId}`;

export async function saveFabricImage(fabricId, fileOrBlob) {
  const blob = await downscaleToWebp(fileOrBlob, 320, 0.9);
  await idbPut(keyFor(fabricId), blob);
}

export async function getFabricImageBlob(fabricId) {
  return idbGet(keyFor(fabricId));
}

export async function getFabricImageURL(fabricId) {
  const blob = await getFabricImageBlob(fabricId);
  return blob ? URL.createObjectURL(blob) : null;
}

export async function deleteFabricImage(fabricId) {
  await idbDel(keyFor(fabricId));
}
