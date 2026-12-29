"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function EditorialMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current) return;
    const elements = Array.from(root.current.querySelectorAll<HTMLElement>("[data-editorial-reveal]"));
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    function paint() {
      frame = 0;
      const edge = window.innerHeight;
      const range = Math.min(250, edge * 0.28);
      // Measure the layout position, removing our own translation from the DOM rect.
      const positions = elements.map(
        (element) =>
          element.getBoundingClientRect().top -
          (parseFloat(element.style.getPropertyValue("--reveal-shift")) || 0),
      );
      elements.forEach((element, index) => {
        const progress = preference.matches
          ? 1
          : Math.max(0, Math.min(1, (edge + 22 - positions[index]) / range));
        const remaining = (1 - progress) ** 2;
        const shift = `${(remaining * 28).toFixed(2)}px`;
        if (element.style.getPropertyValue("--reveal-shift") !== shift) {
          element.style.setProperty("--reveal-shift", shift);
          element.style.setProperty("--reveal-opacity", (1 - remaining * 0.48).toFixed(3));
        }
      });
    }

    function queuePaint() {
      if (!frame) frame = requestAnimationFrame(paint);
    }

    queuePaint();
    window.addEventListener("scroll", queuePaint, { passive: true });
    window.addEventListener("resize", queuePaint);
    preference.addEventListener("change", queuePaint);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queuePaint);
      window.removeEventListener("resize", queuePaint);
      preference.removeEventListener("change", queuePaint);
      elements.forEach((element) => {
        element.style.removeProperty("--reveal-shift");
        element.style.removeProperty("--reveal-opacity");
      });
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
