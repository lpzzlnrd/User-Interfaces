import { ArrowLeft, Compass } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/site/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { getCourse } from "@/lib/api/server";
import { FALLBACK_COURSE_NAME } from "@/lib/course";

export default async function NotFound() {
  const data = await getCourse();
  const courseName = data?.course.name ?? FALLBACK_COURSE_NAME;

  return (
    <div className="flex flex-1 flex-col">
      <header className="wrap py-4">
        <Link
          href="/"
          className="inline-flex max-w-full rounded-2xl border bg-card py-1.5 pr-4 pl-1.5 shadow-xs transition-colors hover:bg-accent"
        >
          <BrandMark name={courseName} wrap />
          <span className="sr-only">, ir a la página de inicio</span>
        </Link>
      </header>

      <main
        id="contenido-principal"
        className="wrap flex flex-1 flex-col items-start justify-center gap-6 pt-10 pb-24"
      >
        <span
          aria-hidden="true"
          className="grid size-16 place-items-center rounded-2xl bg-highlight text-highlight-foreground"
        >
          <Compass className="size-8" />
        </span>
        <div>
          <p className="text-small font-semibold tracking-[0.14em] text-secondary-text uppercase">
            Error 404
          </p>
          <h1 className="mt-2 text-section font-bold">No encontramos esta página</h1>
          <p className="mt-3 max-w-prose text-lead text-muted-foreground">
            Puede que el enlace esté mal escrito o que la página ya no exista.
          </p>
        </div>
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          <ArrowLeft aria-hidden="true" />
          Volver al inicio
        </Link>
      </main>
    </div>
  );
}
