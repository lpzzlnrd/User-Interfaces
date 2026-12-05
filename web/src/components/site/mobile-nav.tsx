"use client";

import {
  BookOpen,
  House,
  Images,
  LayoutDashboard,
  ListTree,
  LogOut,
  Mail,
  Menu,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useLogout } from "@/hooks/use-logout";
import { scrollToId, type SectionLink } from "@/lib/course";
import { ROLE_LABEL, homeForRole, type Session } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { AuthLinks } from "./auth-links";
import { BrandMark } from "./brand-mark";
import { UserAvatar } from "./user-avatar";

const SECTION_ICONS: Record<string, LucideIcon> = {
  inicio: House,
  materia: BookOpen,
  galeria: Images,
  contenido: ListTree,
  contacto: Mail,
};

type MobileNavProps = {
  courseName: string;
  links: SectionLink[];
  active: string | null;
  user: Session | null;
};

export function MobileNav({ courseName, links, active, user }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pendingTarget = useRef<string | null>(null);
  const pathname = usePathname();
  const { logout, pending } = useLogout();

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => {
        // Se desplaza cuando el panel ya cerró y se liberó el bloqueo de scroll.
        if (!isOpen && pendingTarget.current) {
          scrollToId(pendingTarget.current);
          pendingTarget.current = null;
        }
      }}
    >
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className="xl:hidden" />}
        aria-label="Abrir menú"
      >
        <Menu className="size-6" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" className="w-[min(22rem,88vw)] gap-0 bg-background p-0">
        <SheetHeader className="border-b px-5 pt-5 pb-4">
          <BrandMark name={courseName} tagline="Aula virtual" wrap className="pr-10" />
          <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
          <SheetDescription className="sr-only">
            Elige una sección de la página o administra tu cuenta.
          </SheetDescription>
        </SheetHeader>

        <nav aria-label="Secciones de la página" className="flex-1 overflow-y-auto p-3">
          <ul className="flex flex-col gap-1">
            {links.map((link) => {
              const Icon = SECTION_ICONS[link.id] ?? ListTree;
              const isActive = active === link.id;
              return (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    aria-current={isActive ? "location" : undefined}
                    onClick={(event) => {
                      event.preventDefault();
                      pendingTarget.current = link.id;
                      setOpen(false);
                    }}
                    className={cn(
                      "flex min-h-12 items-center gap-3 rounded-xl px-3 text-lead font-medium transition-colors hover:bg-accent",
                      isActive && "bg-primary/10 text-primary-text",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-5 shrink-0 opacity-80" />
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t bg-surface/60 p-5">
          {user ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <UserAvatar name={user.name} className="size-11" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{user.name}</p>
                  <p className="text-small text-muted-foreground">{ROLE_LABEL[user.role]}</p>
                </div>
              </div>
              {pathname !== homeForRole(user.role) ? (
                <Link
                  href={homeForRole(user.role)}
                  onClick={() => setOpen(false)}
                  className={buttonVariants({ className: "w-full" })}
                >
                  <LayoutDashboard aria-hidden="true" />
                  {user.role === "profesor" ? "Ir al modo profesor" : "Ir a mi aula"}
                </Link>
              ) : null}
              <Button
                variant="outline"
                className="w-full"
                disabled={pending}
                onClick={async () => {
                  setOpen(false);
                  await logout();
                }}
              >
                <LogOut aria-hidden="true" />
                Cerrar sesión
              </Button>
            </div>
          ) : (
            <AuthLinks stacked />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
