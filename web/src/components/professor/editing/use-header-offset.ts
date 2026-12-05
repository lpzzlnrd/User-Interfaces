"use client";

import { useEffect } from "react";

/**
 * El header del profesor es más alto (lleva la franja "Modo profesor"):
 * se mide y se expone como --header-offset, que usan el desplazamiento a
 * las secciones y las pestañas "Editar …" de cada zona.
 */
export function useHeaderOffset() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("body > header, header.fixed");
    if (!header) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--header-offset", `${Math.ceil(header.offsetHeight) + 12}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--header-offset");
    };
  }, []);
}
