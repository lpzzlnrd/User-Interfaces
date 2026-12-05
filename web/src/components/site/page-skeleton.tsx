import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto de carga con la misma estructura de la página (header, banner y secciones). */
export function PageSkeleton({ withWelcome = false }: { withWelcome?: boolean }) {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-1 flex-col">
      <span className="sr-only">Cargando la página…</span>

      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 pt-3">
        <div className="wrap">
          <div className="glass flex h-16 items-center gap-3 rounded-2xl px-3">
            <Skeleton className="size-10 rounded-lg" />
            <Skeleton className="h-4 w-44" />
            <div className="ml-auto flex gap-2">
              <Skeleton className="hidden h-10 w-28 rounded-lg sm:block" />
              <Skeleton className="h-10 w-10 rounded-lg sm:w-28" />
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex min-h-[min(94svh,880px)] items-end bg-dark lg:items-center">
        <div className="wrap flex flex-col gap-5 pt-40 pb-24">
          <Skeleton className="h-8 w-56 rounded-full bg-white/15" />
          <Skeleton className="h-14 w-full max-w-xl bg-white/15" />
          <Skeleton className="h-14 w-3/4 max-w-md bg-white/15" />
          <Skeleton className="h-6 w-full max-w-lg bg-white/10" />
          <div className="mt-3 flex gap-3">
            <Skeleton className="h-12 w-40 rounded-lg bg-white/20" />
            <Skeleton className="h-12 w-40 rounded-lg bg-white/10" />
          </div>
        </div>
      </div>

      {withWelcome ? (
        <div className="relative z-10 -mt-16 sm:-mt-20">
          <div className="wrap">
            <div className="flex items-center gap-4 rounded-3xl border bg-card p-6 shadow-xl shadow-black/5">
              <Skeleton className="size-14 rounded-2xl" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-full max-w-md" />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="wrap grid gap-12 py-20 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
          <div className="mt-6 grid max-w-xl grid-cols-3 gap-3">
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
          </div>
        </div>
        <Skeleton className="h-72 rounded-3xl" />
      </div>

      <div className="wrap grid gap-5 pb-20 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-2xl border bg-card p-3">
            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
