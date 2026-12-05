"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useRef, type KeyboardEvent, type TouchEvent } from "react";
import type { GalleryImage } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type GalleryLightboxProps = {
  images: GalleryImage[];
  index: number | null;
  onIndexChange: (index: number | null) => void;
};

const controlClass =
  "glass-dark grid size-12 cursor-pointer place-items-center rounded-full transition-[background-color,transform] hover:bg-black/70 active:scale-95";

/** Visor de imágenes: flechas del teclado, Inicio/Fin, Escape y deslizar en móvil. */
export function GalleryLightbox({ images, index, onIndexChange }: GalleryLightboxProps) {
  const touchStart = useRef<number | null>(null);
  const total = images.length;
  const image = index !== null ? images[index] : null;
  const canNavigate = total > 1;

  function go(delta: number) {
    if (index === null || !canNavigate) return;
    onIndexChange((index + delta + total) % total);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      onIndexChange(0);
    } else if (event.key === "End") {
      event.preventDefault();
      onIndexChange(total - 1);
    }
  }

  function handleTouchEnd(event: TouchEvent) {
    if (touchStart.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(delta) > 50) go(delta < 0 ? 1 : -1);
  }

  return (
    <Dialog.Root
      open={image !== null}
      onOpenChange={(open) => {
        if (!open) onIndexChange(null);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-[rgb(12_10_8/0.9)] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-sm" />
        <Dialog.Popup
          onKeyDown={handleKeyDown}
          className="scope-media fixed inset-0 z-50 flex flex-col text-white outline-none transition-[opacity,scale] duration-200 data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0"
        >
          {image ? (
            <>
              <div className="flex items-center justify-between gap-3 p-3 sm:p-5">
                <p
                  className="glass-dark rounded-full px-4 py-2 text-sm font-semibold tabular-nums"
                  aria-live="polite"
                >
                  Imagen {(index ?? 0) + 1} de {total}
                </p>
                <Dialog.Close className={controlClass} aria-label="Cerrar visor">
                  <X aria-hidden="true" className="size-6" />
                </Dialog.Close>
              </div>

              <div
                className="relative min-h-0 flex-1"
                onClick={(event) => {
                  if (event.target === event.currentTarget) onIndexChange(null);
                }}
                onTouchStart={(event) => {
                  touchStart.current = event.touches[0].clientX;
                }}
                onTouchEnd={handleTouchEnd}
              >
                <div className="pointer-events-none absolute inset-x-3 inset-y-0 sm:inset-x-20">
                  <Image
                    key={image.id}
                    src={image.url}
                    alt={image.caption || image.title}
                    fill
                    sizes="100vw"
                    className="object-contain drop-shadow-2xl"
                  />
                </div>
                {canNavigate ? (
                  <>
                    <button
                      type="button"
                      onClick={() => go(-1)}
                      aria-label="Imagen anterior"
                      className={cn(controlClass, "absolute top-1/2 left-3 -translate-y-1/2 sm:left-5")}
                    >
                      <ChevronLeft aria-hidden="true" className="size-6" />
                    </button>
                    <button
                      type="button"
                      onClick={() => go(1)}
                      aria-label="Imagen siguiente"
                      className={cn(controlClass, "absolute top-1/2 right-3 -translate-y-1/2 sm:right-5")}
                    >
                      <ChevronRight aria-hidden="true" className="size-6" />
                    </button>
                  </>
                ) : null}
              </div>

              <div className="p-3 sm:p-5">
                <div className="glass-dark mx-auto max-w-3xl rounded-2xl px-5 py-4">
                  <Dialog.Title className="text-lead font-bold">{image.title}</Dialog.Title>
                  {image.caption ? (
                    <Dialog.Description className="mt-1 text-small text-white/85">
                      {image.caption}
                    </Dialog.Description>
                  ) : null}
                  {canNavigate ? (
                    <p className="mt-2 hidden text-xs text-white/70 sm:block">
                      Usa las flechas del teclado para cambiar de imagen y Escape para cerrar.
                    </p>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
