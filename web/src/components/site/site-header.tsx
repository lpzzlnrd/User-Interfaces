"use client";

import type { ReactNode } from "react";
import { useActiveSection } from "@/hooks/use-active-section";
import type { SectionLink } from "@/lib/course";
import type { Session } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { AuthLinks } from "./auth-links";
import { BrandMark } from "./brand-mark";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";

type SiteHeaderProps = {
  courseName: string;
  links: SectionLink[];
  user: Session | null;
  /** Botones extra antes del menú de usuario (por ejemplo, configuración del profesor). */
  actions?: ReactNode;
  /** Franja opcional debajo de la barra (por ejemplo, "Modo profesor"). */
  notice?: ReactNode;
};

export function SiteHeader({ courseName, links, user, actions, notice }: SiteHeaderProps) {
  const active = useActiveSection(
    links.map((link) => link.id),
    { fallback: links[0]?.id ?? null, lastAtBottom: true },
  );

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 pt-3">
      <div className="wrap pointer-events-auto">
        <div className="glass flex h-16 items-center gap-2 rounded-2xl px-2 sm:px-3">
          <a
            href="#inicio"
            className="min-w-0 shrink rounded-xl px-1.5 py-1 transition-colors hover:bg-accent/60"
          >
            {/* En móvil, con los botones del profesor, el nombre pasa a dos líneas en vez de cortarse. */}
            <BrandMark name={courseName} wrap />
            <span className="sr-only">, ir al inicio</span>
          </a>

          <nav aria-label="Secciones de la página" className="mx-auto hidden xl:block">
            <ul className="flex items-center gap-1">
              {links.map((link) => {
                const isActive = active === link.id;
                return (
                  <li key={link.id}>
                    <a
                      href={`#${link.id}`}
                      aria-current={isActive ? "location" : undefined}
                      className={cn(
                        "inline-flex h-10 items-center rounded-full px-4 text-[0.95rem] font-medium whitespace-nowrap text-foreground/85 transition-colors hover:bg-accent hover:text-foreground",
                        isActive && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                      )}
                    >
                      {link.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 xl:ml-0">
            {actions}
            {/* En móvil la cuenta se administra desde el menú lateral */}
            {user ? (
              <div className="hidden sm:block">
                <UserMenu user={user} />
              </div>
            ) : (
              <AuthLinks className="hidden sm:flex" />
            )}
            <MobileNav courseName={courseName} links={links} active={active} user={user} />
          </div>
        </div>
        {notice}
      </div>
    </header>
  );
}
