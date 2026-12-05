import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClassroomPage } from "@/components/site/classroom-page";
import { getCourse, getGallery, getSession } from "@/lib/api/server";
import { homeForRole } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Mi aula",
};

export default async function StudentPage() {
  const [session, data, gallery] = await Promise.all([getSession(), getCourse(), getGallery()]);
  // El proxy ya protege la ruta; esto cubre un token que venció entre medio.
  if (!session) redirect("/login?next=/estudiante");
  if (session.role !== "estudiante") redirect(homeForRole(session.role));

  return <ClassroomPage session={session} data={data} gallery={gallery ?? []} />;
}
