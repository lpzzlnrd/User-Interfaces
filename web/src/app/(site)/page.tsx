import { ArrowDown, LayoutDashboard, UserPlus } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { AccessCallout } from "@/components/site/access-callout";
import { CourseFactsCard } from "@/components/site/course-facts-card";
import { CourseInfo } from "@/components/site/course-info";
import { CourseUnavailable } from "@/components/site/course-unavailable";
import { Gallery } from "@/components/site/gallery";
import { HeroBanner } from "@/components/site/hero-banner";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SkipLink } from "@/components/site/skip-link";
import { UnitsSummary } from "@/components/site/units-summary";
import { getCourse, getGallery, getSession } from "@/lib/api/server";
import { FALLBACK_COURSE_NAME, PUBLIC_SECTIONS, availableSections, sortUnits } from "@/lib/course";
import { homeForRole } from "@/lib/roles";

export default async function HomePage() {
  const [data, gallery, session] = await Promise.all([getCourse(), getGallery(), getSession()]);
  const course = data?.course ?? null;
  const units = sortUnits(data?.units ?? []);
  const courseName = course?.name ?? FALLBACK_COURSE_NAME;
  const sections = availableSections(PUBLIC_SECTIONS, course !== null);

  return (
    <>
      <SkipLink />
      <SiteHeader courseName={courseName} links={sections} user={session} />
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
              aside={<CourseFactsCard course={course} units={units} />}
              actions={
                <>
                  <a href="#contenido" className={buttonVariants({ variant: "highlight", size: "lg" })}>
                    Ver unidades
                    <ArrowDown aria-hidden="true" />
                  </a>
                  {session ? (
                    <Link
                      href={homeForRole(session.role)}
                      className={buttonVariants({ variant: "media", size: "lg" })}
                    >
                      <LayoutDashboard aria-hidden="true" />
                      {session.role === "profesor" ? "Ir al modo profesor" : "Ir a mi aula"}
                    </Link>
                  ) : (
                    <Link
                      href="/registro"
                      className={buttonVariants({ variant: "media", size: "lg" })}
                    >
                      <UserPlus aria-hidden="true" />
                      Crear cuenta
                    </Link>
                  )}
                </>
              }
            />
            <CourseInfo course={course} units={units} />
            <Gallery images={gallery ?? []} />
            <UnitsSummary units={units} footer={session ? null : <AccessCallout />} />
          </>
        ) : (
          <CourseUnavailable />
        )}
      </main>
      <SiteFooter courseName={courseName} course={course} links={sections} user={session} />
    </>
  );
}
