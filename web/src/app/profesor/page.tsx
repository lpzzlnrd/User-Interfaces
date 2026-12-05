import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClassroomPage } from "@/components/site/classroom-page";
import { ProfessorModeBar } from "@/components/site/professor-mode-bar";
import { getCourse, getGallery, getSession } from "@/lib/api/server";
import { homeForRole } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Modo profesor",
};

// Vista provisional: la misma del estudiante con la franja de modo profesor.
export default async function ProfessorPage() {
  const [session, data, gallery] = await Promise.all([getSession(), getCourse(), getGallery()]);
  if (!session) redirect("/login?next=/profesor");
  if (session.role !== "profesor") redirect(homeForRole(session.role));

  return (
    <ClassroomPage
      session={session}
      data={data}
      gallery={gallery ?? []}
      headerNotice={<ProfessorModeBar />}
      welcomeMessage="Así ven la materia tus estudiantes. Desde aquí podrás editar el contenido y la apariencia del sitio."
    />
  );
}
