import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { BrandMark } from "@/components/site/brand-mark";
import { getCourse } from "@/lib/api/server";
import { FALLBACK_COURSE_NAME } from "@/lib/course";

/** Fondo de login y registro: el banner de la materia desenfocado. */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const data = await getCourse();
  const course = data?.course ?? null;
  const courseName = course?.name ?? FALLBACK_COURSE_NAME;

  return (
    <div className="relative isolate flex min-h-dvh flex-1 flex-col overflow-hidden bg-dark">
      {course?.bannerUrl ? (
        <Image
          src={course.bannerUrl}
          alt=""
          fill
          preload
          sizes="50vw"
          className="-z-20 scale-110 object-cover blur-2xl"
        />
      ) : null}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(50rem_30rem_at_15%_10%,color-mix(in_oklab,var(--theme-accent)_30%,transparent),transparent_70%),radial-gradient(40rem_30rem_at_90%_90%,color-mix(in_oklab,var(--theme-primary)_55%,transparent),transparent_70%),linear-gradient(rgb(0_0_0/0.45),rgb(0_0_0/0.55))]"
      />

      <header className="scope-media wrap flex items-center justify-between gap-3 py-4">
        <Link
          href="/"
          className="glass min-w-0 rounded-2xl bg-raised/85 py-1.5 pr-4 pl-1.5 text-foreground"
        >
          <BrandMark name={courseName} />
          <span className="sr-only">, ir a la página de inicio</span>
        </Link>
        <Link
          href="/"
          className={buttonVariants({ variant: "media", className: "hidden sm:inline-flex" })}
        >
          <ArrowLeft aria-hidden="true" />
          Volver al inicio
        </Link>
      </header>

      <main id="contenido-principal" className="wrap flex flex-1 items-center justify-center py-8 sm:py-12">
        {children}
      </main>
    </div>
  );
}
