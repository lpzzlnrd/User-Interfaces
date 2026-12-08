import { Clock, Mail, UserRound } from "lucide-react";
import Link from "next/link";
import type { Course } from "@/lib/api/types";
import type { SectionLink } from "@/lib/course";
import { homeForRole, type Session } from "@/lib/roles";
import { paragraphs } from "@/lib/utils";
import { BrandMark } from "./brand-mark";

type SiteFooterProps = {
  courseName: string;
  course: Course | null;
  links: SectionLink[];
  user: Session | null;
};

const linkClass =
  "rounded-sm underline decoration-dark-foreground/30 underline-offset-4 transition-colors hover:decoration-dark-foreground";

export function SiteFooter({ courseName, course, links, user }: SiteFooterProps) {
  const year = new Date().getFullYear();
  const summary = paragraphs(course?.description)[0];

  return (
    <footer id="contacto" data-zone="footer" className="scope-dark bg-dark text-dark-foreground">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.8fr)] lg:gap-14">
        <div className="sm:col-span-2 lg:col-span-1">
          <BrandMark name={courseName} tagline="Aula virtual" />
          {summary ? (
            <p className="mt-5 line-clamp-4 max-w-md text-small text-dark-muted">{summary}</p>
          ) : null}
        </div>

        <div>
          <h2 className="text-lead font-bold">Profesor y contacto</h2>
          <ul className="mt-4 flex flex-col gap-3 text-small">
            {course?.professorName ? (
              <li className="flex items-center gap-2.5">
                <UserRound aria-hidden="true" className="size-4 shrink-0 text-dark-muted" />
                {course.professorName}
              </li>
            ) : null}
            {course?.professorEmail ? (
              <li className="flex items-center gap-2.5">
                <Mail aria-hidden="true" className="size-4 shrink-0 text-dark-muted" />
                <a href={`mailto:${course.professorEmail}`} className={linkClass}>
                  {course.professorEmail}
                </a>
              </li>
            ) : null}
            {course?.schedule ? (
              <li className="flex items-center gap-2.5">
                <Clock aria-hidden="true" className="size-4 shrink-0 text-dark-muted" />
                <span>
                  <span className="text-dark-muted">Horario: </span>
                  {course.schedule}
                </span>
              </li>
            ) : null}
            {!course ? (
              <li className="text-dark-muted">Los datos de contacto no están disponibles.</li>
            ) : null}
          </ul>
        </div>

        <nav aria-label="Enlaces del pie de página">
          <h2 className="text-lead font-bold">Enlaces</h2>
          <ul className="mt-4 flex flex-col gap-2.5 text-small">
            {links
              .filter((link) => link.id !== "contacto")
              .map((link) => (
                <li key={link.id}>
                  <a href={`#${link.id}`} className={linkClass}>
                    {link.label}
                  </a>
                </li>
              ))}
            {user ? (
              <li>
                <Link href={homeForRole(user.role)} className={linkClass}>
                  {user.role === "profesor" ? "Modo profesor" : "Mi aula"}
                </Link>
              </li>
            ) : (
              <>
                <li>
                  <Link href="/login" className={linkClass}>
                    Iniciar sesión
                  </Link>
                </li>
                <li>
                  <Link href="/registro" className={linkClass}>
                    Crear cuenta
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>

      <div className="border-t border-dark-foreground/12">
        <div className="wrap flex flex-col gap-2 py-6 text-xs text-dark-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {courseName} · Aula virtual
          </p>
          <p>Ilustraciones del aula virtual de la materia. Fotografías de Unsplash vía Wikimedia Commons (CC0).</p>
        </div>
      </div>
    </footer>
  );
}
