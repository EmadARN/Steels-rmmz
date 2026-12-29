"use client";

import { useEffect, useState, type ReactNode } from "react";

export function MobileQuote({ children }: { children: ReactNode }) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const form = document.querySelector("#product-quote form");
    if (!form || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "-84px 0px -72px 0px",
    });
    observer.observe(form);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="mobile-quote" hidden={inView}>
      {children}
    </div>
  );
}
