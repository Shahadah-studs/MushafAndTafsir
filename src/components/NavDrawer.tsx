import { useState, type ReactNode } from "react";

interface NavDrawerProps {
  title: string;
  children: ReactNode;
}

export function NavDrawer({ title, children }: NavDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="mobile-burger-btn"
        aria-expanded={open}
        aria-label={open ? "Close study drawer" : "Open tafsir and audio drawer"}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="burger-icon" aria-hidden="true">
          {open ? "✕" : "☰"}
        </span>
        <span>{open ? "Close" : `${title} · Tafsir & Audio`}</span>
      </button>

      {open && (
        <div
          className="drawer-backdrop"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`tafsir-panel ${open ? "drawer-open" : ""}`}
        aria-label="Tafsir panel"
      >
        {children}
      </aside>
    </>
  );
}
