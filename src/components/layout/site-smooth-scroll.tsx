"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function SiteSmoothScroll() {
  const storefront = !["admin", "custom-order"].includes(usePathname().split("/")[2]);

  useEffect(() => {
    if (!storefront) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let scroll: Lenis | undefined;

    function update() {
      if (preference.matches) {
        scroll?.destroy();
        scroll = undefined;
        return;
      }
      scroll ??= new Lenis({
        autoRaf: true,
        smoothWheel: true,
        lerp: 0.105,
        anchors: true,
        stopInertiaOnNavigate: true,
        prevent: (element) =>
          element.matches("dialog, [data-scroll-native]") ||
          (element instanceof HTMLTextAreaElement && element.scrollHeight > element.clientHeight),
      });
    }

    update();
    preference.addEventListener("change", update);
    return () => {
      preference.removeEventListener("change", update);
      scroll?.destroy();
    };
  }, [storefront]);

  return null;
}
