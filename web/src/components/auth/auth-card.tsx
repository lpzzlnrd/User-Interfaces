import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type AuthIntroProps = {
  icon: LucideIcon;
  title: string;
  description: string;
};

/** Encabezado de login y registro: ícono, título y una línea de ayuda. */
export function AuthIntro({ icon: Icon, title, description }: AuthIntroProps) {
  return (
    <div className="flex flex-col gap-3">
      <span
        aria-hidden="true"
        className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm"
      >
        <Icon className="size-6" />
      </span>
      <h1 className="text-section font-bold">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}

type AuthCardProps = {
  /** Encabezado (AuthIntro). En la variante ancha lo ubica el propio formulario. */
  intro?: ReactNode;
  notice?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Tarjeta ancha en escritorio, para formularios en dos columnas. */
  wide?: boolean;
};

/** Tarjeta de vidrio para login y registro (capa opaca alta para conservar el contraste). */
export function AuthCard({ intro, notice, children, footer, wide = false }: AuthCardProps) {
  return (
    <div
      className={cn(
        "glass w-full max-w-md rounded-3xl bg-raised/88 p-6 text-foreground shadow-2xl sm:p-8",
        wide && "sm:max-w-xl lg:max-w-5xl lg:p-10",
      )}
    >
      {intro ? <div className="mb-6">{intro}</div> : null}
      {notice ? <div className="mb-5">{notice}</div> : null}
      {children}
      {footer ? <div className="mt-6 border-t pt-5 text-small">{footer}</div> : null}
    </div>
  );
}
