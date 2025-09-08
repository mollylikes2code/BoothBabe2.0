// ================================
// File: src/state/useEvent.js
// Track event start/end time (very small store)
// ================================
import { useEffect, useState } from "react";
const LS_EVENT_START = "bb2_eventStart";
export default function useEvent() {
const [eventStart, setEventStart] = useState(() => {
const raw = localStorage.getItem(LS_EVENT_START);
const num = raw == null ? null : Number(raw);
return Number.isFinite(num) ? num : null;
});


useEffect(() => {
try { eventStart == null ? localStorage.removeItem(LS_EVENT_START) : localStorage.setItem(LS_EVENT_START, String(eventStart)); } catch {}
}, [eventStart]);


function startEvent() { setEventStart(Date.now()); }
function endEvent() { setEventStart(null); }


return { eventStart, startEvent, endEvent };
}