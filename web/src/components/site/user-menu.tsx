"use client";

import { ChevronDown, LayoutDashboard, LogOut } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout } from "@/hooks/use-logout";
import { ROLE_LABEL, homeForRole, type Session } from "@/lib/roles";
import { UserAvatar } from "./user-avatar";

export function UserMenu({ user }: { user: Session }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, pending } = useLogout();
  const home = homeForRole(user.role);
  const roleLabel = ROLE_LABEL[user.role];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-11 cursor-pointer items-center gap-2 rounded-full py-1 pr-2.5 pl-1 transition-colors outline-none hover:bg-accent aria-expanded:bg-accent">
        <UserAvatar name={user.name} />
        <span className="sr-only">Menú de la cuenta: </span>
        {/* El nombre siempre forma parte del nombre accesible; en pantallas medianas solo se oculta a la vista */}
        <span className="sr-only max-w-40 text-left leading-tight md:not-sr-only md:block">
          <span className="block truncate text-[0.95rem] font-semibold">{user.name}</span>
          <span className="block text-xs text-muted-foreground">{roleLabel}</span>
        </span>
        <ChevronDown aria-hidden="true" className="size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-64">
        <div className="flex items-center gap-3 px-2.5 py-2.5">
          <UserAvatar name={user.name} className="size-10" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="mt-0.5 inline-flex rounded-full bg-highlight/25 px-2 py-0.5 text-xs font-semibold text-foreground">
              {roleLabel}
            </p>
          </div>
        </div>
        <DropdownMenuSeparator />
        {pathname !== home ? (
          <DropdownMenuItem onClick={() => router.push(home)}>
            <LayoutDashboard aria-hidden="true" />
            {user.role === "profesor" ? "Ir al modo profesor" : "Ir a mi aula"}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={logout} disabled={pending}>
          <LogOut aria-hidden="true" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
