import { useRef, useState, type ReactNode } from "react";

interface NavDrawerProps {
  title: string;
  children: ReactNode;
}

export function NavDrawer({ title, children }: NavDrawerProps) {
  const [open, setOpen] = useState(false);
  const asideRef = useRef<HTMLElement | null>(null);

  function jumpToSection(ariaLabel: string, focusInput = false) {
    setOpen(true);
    window.setTimeout(() => {
      const target = asideRef.current?.querySelector<HTMLElement>(
        `[aria-label="${ariaLabel}"]`,
      );
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (focusInput) {
        target?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
      }
    }, 50);
  }

  return (
    <>
      <div className="mobile-fab-row">
        <button
          type="button"
          className="mobile-burger-btn"
          aria-label="Take a reflection note"
          onClick={() => jumpToSection("Personal reflection", true)}
        >
          <span>Note</span>
        </button>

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
          <span>{open ? "Close" : `${title} · Tafsir`}</span>
        </button>
      </div>

      {open && (
        <div
          className="drawer-backdrop"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        ref={asideRef}
        className={`tafsir-panel ${open ? "drawer-open" : ""}`}
        aria-label="Tafsir panel"
      >
        <div className="drawer-quick-tabs">
          <button
            type="button"
            className="chip"
            onClick={() => jumpToSection("Audio recitation")}
          >
            Audio
          </button>
          <button
            type="button"
            className="chip"
            onClick={() => jumpToSection("Personal reflection", true)}
          >
            Notes
          </button>
          <button
            type="button"
            className="chip"
            onClick={() => asideRef.current?.scrollTo({ top: asideRef.current.scrollHeight, behavior: "smooth" })}
          >
            Tafsir &amp; Saved
          </button>
        </div>
        {children}
      </aside>
    </>
  );
}
