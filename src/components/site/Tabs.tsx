"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Wires up the WAI-ARIA tabs pattern for server-rendered markup: children
 * contain a [role=tablist] of [role=tab] buttons whose aria-controls point to
 * [role=tabpanel] elements. Without JavaScript every panel's content is still
 * in the page.
 */
export function Tabs({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const tabs = [...root.querySelectorAll<HTMLElement>("[role=tab]")];
    const select = (tab: HTMLElement, focus: boolean) => {
      for (const t of tabs) {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = root.querySelector<HTMLElement>(
          `#${t.getAttribute("aria-controls")}`,
        );
        if (panel) panel.hidden = !on;
      }
      if (focus) tab.focus();
    };
    const onClick = (event: MouseEvent) => {
      const tab = (event.target as Element).closest<HTMLElement>("[role=tab]");
      if (tab && tabs.includes(tab)) select(tab, false);
    };
    const onKey = (event: KeyboardEvent) => {
      const i = tabs.indexOf(event.target as HTMLElement);
      if (i < 0) return;
      const next =
        event.key === "ArrowRight"
          ? tabs[(i + 1) % tabs.length]
          : event.key === "ArrowLeft"
            ? tabs[(i - 1 + tabs.length) % tabs.length]
            : event.key === "Home"
              ? tabs[0]
              : event.key === "End"
                ? tabs[tabs.length - 1]
                : null;
      if (next) {
        event.preventDefault();
        select(next, true);
      }
    };
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
