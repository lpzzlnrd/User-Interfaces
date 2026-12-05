"use client";

import { useCallback, useState } from "react";

/**
 * Valor del servidor con una capa local que se descarta sola cuando llegan
 * datos nuevos (router.refresh). Así los cambios se ven al instante y la
 * página no parpadea mientras se actualiza.
 */
export function useOptimisticList<T>(server: T) {
  const [overlay, setOverlay] = useState<{ base: T; value: T } | null>(null);
  const value = overlay && overlay.base === server ? overlay.value : server;

  const update = useCallback(
    (next: (current: T) => T) =>
      setOverlay((current) => {
        const base = current && current.base === server ? current.value : server;
        return { base: server, value: next(base) };
      }),
    [server],
  );
  const reset = useCallback(() => setOverlay(null), []);

  return [value, update, reset] as const;
}
