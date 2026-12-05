import { LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Invitación a entrar para ver los temas de cada unidad (vista pública). */
export function AccessCallout() {
  return (
    <div className="relative isolate overflow-hidden rounded-3xl bg-primary px-6 py-8 text-primary-foreground shadow-lg sm:px-10 sm:py-10">
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-highlight/30 blur-3xl"
      />
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <h3 className="text-subtitle font-bold">¿Eres parte del curso?</h3>
          <p className="mt-2 opacity-90">
            Inicia sesión o crea tu cuenta para ver los temas de cada unidad y seguir el contenido
            completo del semestre.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/login" className={buttonVariants({ variant: "highlight", size: "lg" })}>
            <LogIn aria-hidden="true" />
            Iniciar sesión
          </Link>
          <Link
            href="/registro"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "border-primary-foreground/50 text-primary-foreground hover:bg-primary-foreground/10",
            )}
          >
            <UserPlus aria-hidden="true" />
            Crear cuenta
          </Link>
        </div>
      </div>
    </div>
  );
}
