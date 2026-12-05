"use client";

import { GraduationCap, Presentation, type LucideIcon } from "lucide-react";
import type { Role } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const ROLES: { value: Role; label: string; description: string; icon: LucideIcon }[] = [
  {
    value: "estudiante",
    label: "Estudiante",
    description: "Consulto el contenido",
    icon: GraduationCap,
  },
  {
    value: "profesor",
    label: "Profesor",
    description: "Administro la página",
    icon: Presentation,
  },
];

type RoleSelectorProps = {
  value: Role | "";
  onChange: (role: Role) => void;
  error?: string;
};

/** Control segmentado con radios nativos: flechas del teclado y lectores de pantalla funcionan solos. */
export function RoleSelector({ value, onChange, error }: RoleSelectorProps) {
  return (
    <fieldset aria-describedby={error ? "registro-rol-error" : undefined}>
      <legend className="text-[0.95rem] font-semibold">¿Cómo vas a usar el aula?</legend>
      <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl border border-input bg-muted p-1">
        {ROLES.map(({ value: role, label, description, icon: Icon }) => {
          const checked = value === role;
          return (
            <label
              key={role}
              className={cn(
                "relative flex cursor-pointer flex-col items-center gap-1 rounded-lg px-2 py-3 text-center transition-colors",
                "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                checked
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-foreground hover:bg-raised/80",
              )}
            >
              <input
                type="radio"
                name="role"
                value={role}
                checked={checked}
                onChange={() => onChange(role)}
                className="sr-only"
              />
              <Icon aria-hidden="true" className="size-6" />
              <span className="font-semibold">{label}</span>
              <span className={cn("text-xs", checked ? "opacity-90" : "text-muted-foreground")}>
                {description}
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p id="registro-rol-error" className="mt-2 text-small font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
