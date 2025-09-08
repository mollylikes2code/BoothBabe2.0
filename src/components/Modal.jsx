// src/components/Modal.jsx
import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

/**
 * Props:
 *  - open: boolean
 *  - title: string | node
 *  - onClose: () => void
 *  - actions: node (right side of header or footer buttons)
 *  - children: body content
 *  - closeOnBackdrop?: boolean (default true)
 */
export default function Modal({
  open,
  title,
  onClose,
  actions,
  children,
  closeOnBackdrop = true,
}) {
  const overlayRef = useRef(null);
  const dialogRef = useRef(null);

  // Close on ESC
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Basic focus: move focus to dialog when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => dialogRef.current?.focus(), 0);
    }
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="bb-modal-overlay"
      role="presentation"
      onMouseDown={(e) => {
        // close only when clicking on the overlay itself
        if (closeOnBackdrop && e.target === overlayRef.current) onClose?.();
      }}
    >
      <div
        ref={dialogRef}
        className="bb-modal"
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
      >
        <div className="bb-modal__header">
          <div className="bb-modal__title">{title}</div>
          <div className="bb-modal__actions">{actions}</div>
          <button
            aria-label="Close dialog"
            className="bb-modal__close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="bb-modal__body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
