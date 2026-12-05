"use client";

import { Expand, ImageOff } from "lucide-react";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import type { GalleryImage } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { EmptyState } from "./empty-state";
import { GalleryLightbox } from "./gallery-lightbox";
import { SectionHeading } from "./section-heading";

type GalleryProps = {
  images: GalleryImage[];
  title?: string;
  description?: string;
  /** Botones junto al título (por ejemplo, "Agregar imagen" del profesor). */
  actions?: ReactNode;
  /** Controles extra sobre cada imagen; requiere un componente cliente como padre. */
  renderImageActions?: (image: GalleryImage, index: number) => ReactNode;
  /** Reemplaza el estado vacío (por ejemplo, con un llamado a la acción del profesor). */
  emptyState?: ReactNode;
  className?: string;
};

export function Gallery({
  images,
  title = "La materia en imágenes",
  description = "Fotografías que acompañan los temas del curso. Toca una imagen para verla en grande.",
  actions,
  renderImageActions,
  emptyState,
  className,
}: GalleryProps) {
  const [index, setIndex] = useState<number | null>(null);
  const sorted = [...images].sort((a, b) => a.position - b.position);

  return (
    <section
      id="galeria"
      aria-labelledby="galeria-titulo"
      data-zone="galeria"
      className={cn("border-y bg-surface/70 py-20 sm:py-24", className)}
    >
      <div className="wrap">
        <SectionHeading
          id="galeria-titulo"
          eyebrow="Galería"
          title={title}
          description={description}
          actions={actions}
        />

        {sorted.length === 0 ? (
          (emptyState ?? (
            <EmptyState
              className="mt-10"
              icon={ImageOff}
              title="Todavía no hay imágenes en la galería"
              description="Cuando el profesor agregue fotografías de la materia, aparecerán aquí."
            />
          ))
        ) : (
          // 2 columnas desde móvil para no alargar la página; 3 en escritorio.
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {sorted.map((image, i) => (
              <li key={image.id}>
                <figure className="group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow duration-300 hover:shadow-lg sm:rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Ver en grande: ${image.title}`}
                    aria-haspopup="dialog"
                    className="relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden bg-muted"
                  >
                    <Image
                      src={image.url}
                      alt={image.caption || image.title}
                      fill
                      sizes="(min-width: 1280px) 384px, (min-width: 1024px) 31vw, 46vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                    <span
                      aria-hidden="true"
                      className="glass-dark absolute top-2 right-2 grid size-9 place-items-center rounded-full opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 sm:top-3 sm:right-3 sm:size-10"
                    >
                      <Expand className="size-4.5" />
                    </span>
                  </button>
                  <figcaption className="flex flex-1 flex-col gap-1 px-3 pt-2.5 pb-3 sm:px-5 sm:pt-4 sm:pb-5">
                    <span className="text-[0.95rem] leading-snug font-semibold sm:text-paragraph">{image.title}</span>
                    {image.caption ? (
                      // En móvil el pie se acorta; completo en el visor y desde sm.
                      <span className="line-clamp-3 text-small text-muted-foreground sm:line-clamp-none">
                        {image.caption}
                      </span>
                    ) : null}
                  </figcaption>
                  {renderImageActions ? renderImageActions(image, i) : null}
                </figure>
              </li>
            ))}
          </ul>
        )}
      </div>

      <GalleryLightbox images={sorted} index={index} onIndexChange={setIndex} />
    </section>
  );
}
