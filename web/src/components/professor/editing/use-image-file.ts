"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { checkImageFile, type ImageFileCheck } from "@/lib/image-file";

/** Imagen elegida en un input file: validación local y URL de vista previa. */
export function useImageFile() {
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<ImageFileCheck | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);
  const requestRef = useRef(0);

  const setUrl = useCallback((url: string | null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = url;
    setPreviewUrl(url);
  }, []);

  const select = useCallback(
    async (selected: File): Promise<ImageFileCheck> => {
      const request = ++requestRef.current;
      setFile(selected);
      setCheck(null);
      setUrl(null);
      const result = await checkImageFile(selected);
      if (request !== requestRef.current) return result;
      setCheck(result);
      if (result.ok) setUrl(URL.createObjectURL(selected));
      return result;
    },
    [setUrl],
  );

  const clear = useCallback(() => {
    requestRef.current++;
    setFile(null);
    setCheck(null);
    setUrl(null);
  }, [setUrl]);

  // Al desmontar se libera la URL con un margen, por si la página aún la muestra.
  useEffect(
    () => () => {
      const url = urlRef.current;
      if (url) window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
    [],
  );

  return {
    file,
    check,
    previewUrl,
    /** El archivo es válido y se puede enviar. */
    valid: Boolean(file && check?.ok),
    error: check && !check.ok ? check.message : undefined,
    checking: Boolean(file && !check),
    select,
    clear,
  };
}
