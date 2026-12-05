import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppearanceLauncher } from "@/components/professor/appearance/appearance-launcher";
import { ClassroomPage } from "@/components/site/classroom-page";
import { ProfessorModeBar } from "@/components/site/professor-mode-bar";
import { getCourse, getFonts, getGallery, getSession, getSettings } from "@/lib/api/server";
import { homeForRole } from "@/lib/roles";
import { DEFAULT_COLORS } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Modo profesor",
};

export default async function ProfessorPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/profesor");
  if (session.role !== "profesor") redirect(homeForRole(session.role));

  const [data, gallery, settings, fonts] = await Promise.all([
    getCourse(),
    getGallery(),
    getSettings(),
    getFonts(),
  ]);

  return (
    <ClassroomPage
      session={session}
      data={data}
      gallery={gallery ?? []}
      headerActions={<AppearanceLauncher colors={settings?.colors ?? DEFAULT_COLORS} fonts={fonts} />}
      headerNotice={<ProfessorModeBar />}
      welcomeMessage="Así ven la materia tus estudiantes. Con el botón Apariencia cambias los colores y la tipografía del sitio."
    />
  );
}
