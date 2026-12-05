import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type AuthCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  notice?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

/** Tarjeta de vidrio para login y registro (capa opaca alta para conservar el contraste). */
export function AuthCard({ icon: Icon, title, description, notice, children, footer }: AuthCardProps) {
  return (
    <div className="glass w-full max-w-md rounded-3xl bg-raised/88 p-6 text-foreground shadow-2xl sm:p-8">
      <div className="mb-6 flex flex-col gap-3">
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm"
        >
          <Icon className="size-6" />
        </span>
        <h1 className="text-section font-bold">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
      </div>
      {notice ? <div className="mb-5">{notice}</div> : null}
      {children}
      {footer ? <div className="mt-6 border-t pt-5 text-small">{footer}</div> : null}
    </div>
  );
}
