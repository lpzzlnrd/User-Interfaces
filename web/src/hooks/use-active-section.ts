"use client";

import { useEffect, useState } from "react";

type Options = {
  /** Valor cuando ningún elemento pasó todavía la línea de lectura. */
  fallback?: string | null;
  /** Al llegar al final de la página, marca el último id (útil para el footer). */
  lastAtBottom?: boolean;
};

/**
 * Devuelve el último id cuyo borde superior ya cruzó el 40 % de la pantalla.
 * Sirve para marcar el enlace activo del menú y del índice del curso.
 */
export function useActiveSection(ids: string[], options: Options = {}): string | null {
  const { fallback = null, lastAtBottom = false } = options;
  const [active, setActive] = useState<string | null>(fallback);
  const key = ids.join("|");

  useEffect(() => {
    const list = key ? key.split("|") : [];
    let frame = 0;

    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current: string | null = null;
      for (const id of list) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= line) current = id;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (lastAtBottom && atBottom && window.scrollY > 0 && list.length > 0) {
        current = list[list.length - 1];
      }
      setActive(current ?? fallback);
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [key, fallback, lastAtBottom]);

  return active;
}
