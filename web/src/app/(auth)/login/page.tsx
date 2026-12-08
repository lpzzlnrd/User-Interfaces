import { Info, LogIn } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard, AuthIntro } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;

  return (
    <AuthCard
      intro={
        <AuthIntro
          icon={LogIn}
          title="Inicia sesión"
          description="Entra con tu cuenta para ver el contenido completo de la materia."
        />
      }
      notice={
        nextPath ? (
          <p className="flex items-start gap-2.5 rounded-xl bg-highlight/20 px-4 py-3 text-small">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Inicia sesión para continuar a la página que querías ver.
          </p>
        ) : null
      }
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>
            ¿No tienes cuenta?{" "}
            <Link
              href="/registro"
              className="font-semibold text-primary-text underline underline-offset-4"
            >
              Regístrate
            </Link>
          </p>
          <Link href="/" className="text-muted-foreground underline underline-offset-4 sm:hidden">
            Volver al inicio
          </Link>
        </div>
      }
    >
      <LoginForm next={nextPath} />
    </AuthCard>
  );
}
