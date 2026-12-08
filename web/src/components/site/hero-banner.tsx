import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type HeroBannerProps = {
  title: string;
  subtitle?: string | null;
  eyebrow?: string | null;
  imageUrl?: string | null;
  imageAlt?: string;
  /** Oscurecer la imagen, de 0 a 80 (%). */
  overlay?: number;
  actions?: ReactNode;
  /** Columna derecha opcional (tarjeta de vidrio con datos de la materia). */
  aside?: ReactNode;
  /** Deja espacio abajo para una tarjeta que se superpone al banner. */
  overlapBelow?: boolean;
  className?: string;
};

export function HeroBanner({
  title,
  subtitle,
  eyebrow,
  imageUrl,
  imageAlt = "",
  overlay = 35,
  actions,
  aside,
  overlapBelow = false,
  className,
}: HeroBannerProps) {
  const darken = Math.min(80, Math.max(0, overlay)) / 100;

  return (
    <section
      id="inicio"
      aria-labelledby="inicio-titulo"
      data-zone="banner"
      className={cn(
        "scope-media relative isolate flex min-h-[min(94svh,880px)] items-end overflow-hidden bg-dark text-white lg:items-center",
        className,
      )}
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={imageAlt}
          fill
          preload
          sizes="100vw"
          className="-z-30 object-cover object-[35%_center] md:object-[75%_center] lg:object-[70%_center]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-30 bg-[radial-gradient(80rem_40rem_at_80%_10%,color-mix(in_oklab,var(--theme-accent)_45%,transparent),transparent_60%),linear-gradient(135deg,var(--theme-primary),var(--theme-dark))]"
        />
      )}
      {/* Oscurecer (configurable) y degradado fijo para asegurar la lectura del texto */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20"
        style={{ backgroundColor: `rgb(0 0 0 / ${darken})` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(0_0_0/0.72)_0%,rgb(0_0_0/0.3)_55%,rgb(0_0_0/0.1)_100%)] lg:bg-[linear-gradient(90deg,rgb(0_0_0/0.66)_0%,rgb(0_0_0/0.38)_48%,rgb(0_0_0/0.06)_100%)]"
      />

      <div
        className={cn(
          "wrap grid gap-10 pt-40 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-center lg:pt-44",
          overlapBelow ? "pb-28 sm:pb-32" : "pb-16 sm:pb-20 lg:pb-24",
        )}
      >
        <div className="max-w-3xl">
          {eyebrow ? (
            <p className="glass-dark inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-small font-semibold">
              <span aria-hidden="true" className="size-2 rounded-full bg-highlight" />
              {eyebrow}
            </p>
          ) : null}
          <h1
            id="inicio-titulo"
            className="mt-5 max-w-[16ch] text-title font-bold text-white [text-shadow:0_2px_28px_rgb(0_0_0/0.35)]"
          >
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-5 max-w-[38ch] text-subtitle text-white/90">{subtitle}</p>
          ) : null}
          {actions ? <div className="mt-8 flex flex-wrap gap-3">{actions}</div> : null}
        </div>
        {aside ? <div className="hidden md:block lg:justify-self-end">{aside}</div> : null}
      </div>
    </section>
  );
}
