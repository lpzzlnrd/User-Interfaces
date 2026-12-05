"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="wrap flex flex-1 flex-col items-start justify-center gap-6 py-24">
      <span
        aria-hidden="true"
        className="grid size-16 place-items-center rounded-2xl bg-secondary text-secondary-foreground"
      >
        <TriangleAlert className="size-8" />
      </span>
      <div>
        <h1 className="text-section font-bold">Algo salió mal</h1>
        <p className="mt-3 max-w-prose text-lead text-muted-foreground">
          Ocurrió un problema al mostrar esta página. Puedes intentarlo de nuevo o volver al inicio.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={reset}>
          <RotateCw aria-hidden="true" />
          Intentar de nuevo
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
