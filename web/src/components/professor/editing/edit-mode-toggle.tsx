"use client";

import { Pencil } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

type EditModeToggleProps = {
  editing: boolean;
  onChange: (editing: boolean) => void;
};

/** Interruptor "Editar página" de la franja Modo profesor. */
export function EditModeToggle({ editing, onChange }: EditModeToggleProps) {
  return (
    <label
      className={cn(
        "inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-2.5 pl-3 text-sm font-semibold transition-colors select-none",
        editing
          ? "border-[#1d4ed8] bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
          : "border-[color-mix(in_oklab,var(--theme-text)_22%,transparent)] bg-raised/70 text-foreground hover:bg-raised",
      )}
    >
      <Pencil aria-hidden="true" className="size-4" />
      <span>
        Editar<span className="max-sm:sr-only"> página</span>
      </span>
      <Switch
        checked={editing}
        onCheckedChange={(checked) => onChange(checked)}
        className="data-checked:bg-white/35 [&_[data-slot=switch-thumb]]:bg-white"
      />
    </label>
  );
}
