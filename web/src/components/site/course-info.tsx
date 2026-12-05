import { Clock, Hash, Mail } from "lucide-react";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import type { Course, Unit } from "@/lib/api/types";
import { courseStats } from "@/lib/course";
import { cn, initials, paragraphs } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { SectionHeading } from "./section-heading";

type CourseInfoProps = {
  course: Course;
  units: Unit[];
  actions?: ReactNode;
  className?: string;
};

export function CourseInfo({ course, units, actions, className }: CourseInfoProps) {
  const stats = courseStats(units);
  const text = paragraphs(course.description);

  return (
    <section
      id="materia"
      aria-labelledby="materia-titulo"
      data-zone="materia"
      className={cn("relative isolate py-20 sm:py-24", className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(40rem_18rem_at_15%_0%,color-mix(in_oklab,var(--theme-accent)_14%,transparent),transparent_70%)]"
      />
      <div className="wrap grid gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <SectionHeading
            id="materia-titulo"
            eyebrow="La materia"
            title="Sobre la materia"
            actions={actions}
          />
          <div className="mt-6 flex max-w-[65ch] flex-col gap-4">
            {text.length > 0 ? (
              text.map((paragraph, index) => <p key={index}>{paragraph}</p>)
            ) : (
              <p className="text-muted-foreground">
                El profesor todavía no agregó una descripción de la materia.
              </p>
            )}
          </div>

          <dl className="mt-10 grid max-w-xl grid-cols-3 gap-3">
            {[
              { value: stats.total, label: stats.total === 1 ? "Unidad" : "Unidades" },
              { value: stats.published, label: stats.published === 1 ? "Publicada" : "Publicadas" },
              { value: stats.topics, label: stats.topics === 1 ? "Tema" : "Temas" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border bg-card px-4 py-4 shadow-xs">
                <dt className="text-small text-muted-foreground">{item.label}</dt>
                <dd className="mt-1 text-section leading-none font-bold text-primary-text">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <aside
          aria-labelledby="profesor-titulo"
          className="h-fit rounded-3xl border bg-card p-6 shadow-sm sm:p-7 lg:mt-12"
        >
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="grid size-16 shrink-0 place-items-center rounded-2xl bg-primary text-xl font-bold text-primary-foreground"
            >
              {initials(course.professorName ?? "Profesor")}
            </span>
            <div className="min-w-0">
              <p className="text-small font-semibold tracking-[0.12em] text-secondary-text uppercase">
                Profesor
              </p>
              <h3 id="profesor-titulo" className="text-lead leading-snug font-bold">
                {course.professorName ?? "Por confirmar"}
              </h3>
            </div>
          </div>

          <ul className="mt-6 flex flex-col divide-y">
            {course.professorEmail ? (
              <li className="flex items-center gap-3 py-3">
                <Mail aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                <a
                  href={`mailto:${course.professorEmail}`}
                  className="min-w-0 flex-1 truncate font-medium text-primary-text underline decoration-primary-text/40 hover:decoration-primary-text"
                >
                  {course.professorEmail}
                </a>
                <CopyButton
                  value={course.professorEmail}
                  label="Copiar correo del profesor"
                  successMessage="Correo copiado"
                />
              </li>
            ) : null}
            {course.schedule ? (
              <li className="flex items-center gap-3 py-3">
                <Clock aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                <span>
                  <span className="text-muted-foreground">Horario: </span>
                  <span className="font-semibold">{course.schedule}</span>
                </span>
              </li>
            ) : null}
            {course.code ? (
              <li className="flex items-center gap-3 py-3">
                <Hash aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                <span>
                  <span className="text-muted-foreground">Código: </span>
                  <span className="font-semibold">{course.code}</span>
                </span>
              </li>
            ) : null}
          </ul>

          {course.professorEmail ? (
            <a
              href={`mailto:${course.professorEmail}`}
              className={buttonVariants({ variant: "secondary", className: "mt-5 w-full" })}
            >
              <Mail aria-hidden="true" />
              Escribir al profesor
            </a>
          ) : null}
        </aside>
      </div>
    </section>
  );
}
