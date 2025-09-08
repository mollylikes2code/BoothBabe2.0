// src/components/EventChip.jsx
import React from "react";
import useEvent from "../state/useEvent.js";


export default function EventChip() {
  const { eventStart, toggleEvent } = useEvent();
  return (
    <button
      type="button"
      className="bb-chip"
      data-variant={eventStart ? "active" : "inactive"}
      onClick={toggleEvent}
      aria-pressed={!!eventStart}
    >
      {eventStart ? "End Event" : "Start Event"}
    </button>
  );
}
