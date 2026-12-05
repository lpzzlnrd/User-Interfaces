import { ArrowLeft, Compass } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="wrap flex flex-1 flex-col items-start justify-center gap-6 py-24">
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
  );
}
