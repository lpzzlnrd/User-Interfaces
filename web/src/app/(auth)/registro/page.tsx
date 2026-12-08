import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard, AuthIntro } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Crear cuenta",
};

export default function RegisterPage() {
  return (
    <AuthCard
      wide
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>
            ¿Ya tienes cuenta?{" "}
            <Link href="/login" className="font-semibold text-primary-text underline underline-offset-4">
              Inicia sesión
            </Link>
          </p>
          <Link href="/" className="text-muted-foreground underline underline-offset-4 sm:hidden">
            Volver al inicio
          </Link>
        </div>
      }
    >
      <RegisterForm
        intro={
          <AuthIntro
            icon={UserPlus}
            title="Crea tu cuenta"
            description="Elige tu rol y completa tus datos. Solo toma un minuto."
          />
        }
      />
    </AuthCard>
  );
}
