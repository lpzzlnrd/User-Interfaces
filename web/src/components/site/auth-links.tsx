import Link from "next/link";
import { LogIn, UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AuthLinksProps = {
  /** Botones a todo el ancho, uno debajo del otro (menú móvil). */
  stacked?: boolean;
  className?: string;
};

export function AuthLinks({ stacked = false, className }: AuthLinksProps) {
  return (
    <div className={cn(stacked ? "flex flex-col gap-2" : "flex items-center gap-1.5", className)}>
      <Link
        href="/login"
        className={buttonVariants({
          variant: stacked ? "outline" : "ghost",
          className: stacked ? "w-full" : undefined,
        })}
      >
        <LogIn aria-hidden="true" />
        Iniciar sesión
      </Link>
      <Link
        href="/registro"
        className={buttonVariants({ className: stacked ? "w-full" : undefined })}
      >
        <UserPlus aria-hidden="true" />
        Registrarse
      </Link>
    </div>
  );
}
