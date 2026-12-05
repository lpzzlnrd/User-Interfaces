"use client";

import { useEffect, useState } from "react";
import { fontStack } from "@/lib/theme";

export type LocalFontStatus = "idle" | "loading" | "ready" | "error";

type Loaded = { file: File; family: string | null };

let nextPreviewId = 0;

/**
 * Carga un archivo de tipografía local con la API FontFace para la vista
 * previa, sin subirlo. Devuelve la pila CSS lista para usar en `fontFamily`.
 */
export function useLocalFont(file: File | null): { status: LocalFontStatus; fontFamily: string | null } {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!file || typeof FontFace === "undefined") return;
    let cancelled = false;
    let face: FontFace | null = null;
    nextPreviewId += 1;
    const family = `vista-previa-${nextPreviewId}`;

    file
      .arrayBuffer()
      .then((buffer) => {
        face = new FontFace(family, buffer);
        return face.load();
      })
      .then((ready) => {
        if (cancelled) return;
        document.fonts.add(ready);
        setLoaded({ file, family });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ file, family: null });
      });

    return () => {
      cancelled = true;
      if (face) document.fonts.delete(face);
    };
  }, [file]);

  if (!file) return { status: "idle", fontFamily: null };
  if (loaded?.file !== file) return { status: "loading", fontFamily: null };
  if (!loaded.family) return { status: "error", fontFamily: null };
  return { status: "ready", fontFamily: fontStack(loaded.family) };
}
