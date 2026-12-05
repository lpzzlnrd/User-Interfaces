import { Lock } from "lucide-react";
import { cn, toRoman } from "@/lib/utils";

type UnitNumeralProps = {
  number: number;
  locked?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const SIZES = {
  sm: "size-8 rounded-md text-xs",
  md: "size-12 rounded-xl text-lg",
  lg: "size-14 rounded-xl text-xl",
};

/** Cuadro con el numeral romano de la unidad (candado si no está publicada). */
export function UnitNumeral({ number, locked = false, size = "md", className }: UnitNumeralProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center font-bold tracking-wide",
        SIZES[size],
        locked
          ? "border border-dashed border-input bg-muted text-muted-foreground"
          : "bg-secondary text-secondary-foreground shadow-sm",
        className,
      )}
    >
      {toRoman(number)}
      {locked && size !== "sm" ? (
        <span className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full border bg-raised text-muted-foreground shadow-xs">
          <Lock className="size-3.5" />
        </span>
      ) : null}
    </span>
  );
}

/** "Unidad I" visible y "Unidad 1" para lectores de pantalla. */
export function UnitLabel({ number, className }: { number: number; className?: string }) {
  return (
    <span className={cn("block text-small font-semibold tracking-[0.12em] uppercase", className)}>
      <span aria-hidden="true">Unidad {toRoman(number)}</span>
      <span className="sr-only">Unidad {number}</span>
    </span>
  );
}
