import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  size?: "default" | "sm";
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  size = "default",
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-4 rounded-2xl border border-dashed border-input/70 bg-raised/60 sm:flex-row sm:items-center",
        size === "sm" ? "p-4" : "p-6 sm:p-8",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground",
          size === "sm" ? "size-10" : "size-14",
        )}
      >
        <Icon className={size === "sm" ? "size-5" : "size-7"} />
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("font-semibold", size === "sm" ? "text-paragraph" : "text-lead")}>
          {title}
        </p>
        {description ? (
          <p className="mt-1 text-small text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
