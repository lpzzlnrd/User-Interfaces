import { Clock, Hash, Layers, UserRound, type LucideIcon } from "lucide-react";
import type { Course, Unit } from "@/lib/api/types";
import { courseStats } from "@/lib/course";

type CourseFactsCardProps = {
  course: Course;
  units: Unit[];
};

/** Tarjeta de vidrio del banner con los datos clave de la materia. */
export function CourseFactsCard({ course, units }: CourseFactsCardProps) {
  const stats = courseStats(units);
  const facts: { icon: LucideIcon; label: string; value: string | null }[] = [
    { icon: UserRound, label: "Profesor", value: course.professorName },
    { icon: Clock, label: "Horario", value: course.schedule },
    { icon: Hash, label: "Código", value: course.code },
    {
      icon: Layers,
      label: "Unidades",
      value: stats.total ? `${stats.published} de ${stats.total} publicadas` : null,
    },
  ];
  const visible = facts.filter((fact) => fact.value);
  if (visible.length === 0) return null;

  return (
    <div className="glass w-full max-w-sm rounded-3xl bg-raised/85 p-6 text-foreground">
      <p className="text-small font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        Datos de la materia
      </p>
      <dl className="mt-5 flex flex-col gap-4">
        {visible.map(({ icon: Icon, label, value }) => (
          <div key={label} className="relative min-h-10 pl-13">
            <dt className="text-small text-muted-foreground">
              <span
                aria-hidden="true"
                className="absolute top-0 left-0 grid size-10 place-items-center rounded-xl bg-primary/12 text-primary-text"
              >
                <Icon className="size-5" />
              </span>
              {label}
            </dt>
            <dd className="leading-snug font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
