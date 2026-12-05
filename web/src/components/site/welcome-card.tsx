import { ArrowDown, BookOpenCheck, Layers } from "lucide-react";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import type { Unit } from "@/lib/api/types";
import { courseStats } from "@/lib/course";
import { ROLE_LABEL, type Session } from "@/lib/roles";
import { firstName, pluralize } from "@/lib/utils";
import { UserAvatar } from "./user-avatar";

type WelcomeCardProps = {
  user: Session;
  units: Unit[];
  message?: string;
  /** Acciones a la derecha; por defecto, ir al contenido. */
  actions?: ReactNode;
};

/** Saludo que se superpone al borde inferior del banner en las vistas con sesión. */
export function WelcomeCard({ user, units, message, actions }: WelcomeCardProps) {
  const stats = courseStats(units);

  return (
    <section aria-labelledby="saludo-titulo" className="relative z-10 -mt-16 sm:-mt-20">
      <div className="wrap">
        <div className="flex flex-col gap-5 rounded-3xl border bg-card p-5 shadow-xl shadow-black/5 sm:p-7 lg:flex-row lg:items-center lg:gap-8">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-4">
              <UserAvatar name={user.name} className="size-14 rounded-2xl text-lg" />
              <div className="min-w-0">
                <p className="text-small font-semibold tracking-[0.12em] text-secondary-text uppercase">
                  {ROLE_LABEL[user.role]}
                </p>
                <h2 id="saludo-titulo" className="text-subtitle font-bold">
                  Hola, {firstName(user.name)}
                </h2>
              </div>
            </div>
            <p className="mt-3 max-w-2xl text-muted-foreground lg:pl-18">
              {message ??
                "Te damos la bienvenida al aula. Aquí tienes el contenido completo de la materia."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:max-w-md lg:justify-end">
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3.5 py-2 text-small font-medium">
              <Layers aria-hidden="true" className="size-4 text-primary-text" />
              {stats.published} de {stats.total} unidades
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3.5 py-2 text-small font-medium">
              <BookOpenCheck aria-hidden="true" className="size-4 text-primary-text" />
              {pluralize(stats.topics, "tema", "temas")}
            </span>
            {actions ?? (
              <a href="#contenido" className={buttonVariants({ className: "w-full sm:w-auto" })}>
                Ir al contenido
                <ArrowDown aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
