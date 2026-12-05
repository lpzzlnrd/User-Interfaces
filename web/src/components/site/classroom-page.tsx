import { ArrowDown, Images } from "lucide-react";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import type { CourseData, GalleryImage } from "@/lib/api/types";
import { CLASSROOM_SECTIONS, FALLBACK_COURSE_NAME, availableSections, sortUnits } from "@/lib/course";
import type { Session } from "@/lib/roles";
import { CourseFactsCard } from "./course-facts-card";
import { CourseInfo } from "./course-info";
import { CourseUnavailable } from "./course-unavailable";
import { Gallery } from "./gallery";
import { HeroBanner } from "./hero-banner";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";
import { UnitsContent } from "./units-content";
import { WelcomeCard } from "./welcome-card";

type ClassroomPageProps = {
  session: Session;
  data: CourseData | null;
  gallery: GalleryImage[];
  /** Botones extra del header (configuración del profesor). */
  headerActions?: ReactNode;
  /** Franja bajo el header ("Modo profesor"). */
  headerNotice?: ReactNode;
  welcomeMessage?: string;
};

/** Vista completa de la materia para usuarios con sesión (solo lectura). */
export function ClassroomPage({
  session,
  data,
  gallery,
  headerActions,
  headerNotice,
  welcomeMessage,
}: ClassroomPageProps) {
  const course = data?.course ?? null;
  const units = sortUnits(data?.units ?? []);
  const courseName = course?.name ?? FALLBACK_COURSE_NAME;
  const sections = availableSections(CLASSROOM_SECTIONS, course !== null);

  return (
    <>
      <SkipLink />
      <SiteHeader
        courseName={courseName}
        links={sections}
        user={session}
        actions={headerActions}
        notice={headerNotice}
      />
      <main id="contenido-principal" tabIndex={-1} className="flex flex-1 flex-col">
        {course ? (
          <>
            <HeroBanner
              eyebrow="Asignatura · Semestre en curso"
              title={course.bannerTitle || course.name}
              subtitle={course.bannerSubtitle}
              imageUrl={course.bannerUrl}
              imageAlt={`Fotografía de portada de ${course.name}`}
              overlay={course.bannerOverlay}
              overlapBelow
              aside={<CourseFactsCard course={course} units={units} />}
              actions={
                <>
                  <a href="#contenido" className={buttonVariants({ variant: "highlight", size: "lg" })}>
                    Ver contenido
                    <ArrowDown aria-hidden="true" />
                  </a>
                  <a href="#galeria" className={buttonVariants({ variant: "media", size: "lg" })}>
                    <Images aria-hidden="true" />
                    Ver galería
                  </a>
                </>
              }
            />
            <WelcomeCard user={session} units={units} message={welcomeMessage} />
            <CourseInfo course={course} units={units} />
            <UnitsContent units={units} />
            <Gallery images={gallery} />
          </>
        ) : (
          <CourseUnavailable />
        )}
      </main>
      <SiteFooter
        courseName={courseName}
        course={course}
        links={sections}
        user={session}
      />
    </>
  );
}
