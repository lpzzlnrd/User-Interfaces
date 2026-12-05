import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type HintTone = "info" | "success" | "warning" | "danger";

const TONES: Record<HintTone, { icon: LucideIcon; box: string; iconClass: string }> = {
  info: { icon: Info, box: "border-[#C7D7FE] bg-[#F3F6FF] text-[#1E3A8A]", iconClass: "text-[#2563EB]" },
  success: { icon: CircleCheck, box: "border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]", iconClass: "text-[#15803D]" },
  warning: { icon: TriangleAlert, box: "border-[#FDE68A] bg-[#FFFBEB] text-[#713F12]", iconClass: "text-[#B45309]" },
  danger: { icon: CircleAlert, box: "border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]", iconClass: "text-[#B42318]" },
};

type HintProps = {
  tone?: HintTone;
  title?: string;
  children?: ReactNode;
  /** Botón o enlace opcional a la derecha (por ejemplo, "Corregir"). */
  action?: ReactNode;
  id?: string;
  className?: string;
};

/** Sugerencia en contexto, con ícono y tono según su importancia. */
export function Hint({ tone = "info", title, children, action, id, className }: HintProps) {
  const { icon: Icon, box, iconClass } = TONES[tone];
  return (
    <div id={id} className={cn("flex gap-2.5 rounded-xl border px-3 py-2.5 text-sm", box, className)}>
      <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", iconClass)} />
      <div className="min-w-0 flex-1 leading-snug">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn(title && "mt-0.5")}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0 self-center">{action}</div> : null}
    </div>
  );
}
