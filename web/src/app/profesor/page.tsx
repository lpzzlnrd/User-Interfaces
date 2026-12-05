import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppearanceLauncher } from "@/components/professor/appearance/appearance-launcher";
import { ProfessorView } from "@/components/professor/editing/professor-view";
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
    <ProfessorView
      session={session}
      data={data}
      gallery={gallery ?? []}
      headerActions={<AppearanceLauncher colors={settings?.colors ?? DEFAULT_COLORS} fonts={fonts} />}
    />
  );
}
