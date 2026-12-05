"use client";

import { ChevronDown, GraduationCap, Loader2, LogIn, Presentation } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, authApi } from "@/lib/api/client";
import { safeRedirect } from "@/lib/roles";
import { firstName } from "@/lib/utils";
import { hasErrors, validateLogin, type FieldErrors } from "@/lib/validation";
import { FormAlert } from "./form-alert";
import { PasswordToggle } from "./password-toggle";
import { TextField } from "./text-field";

type Field = "email" | "password";

const DEMO_ACCOUNTS = [
  { label: "Profesor", icon: Presentation, email: "profesor@example.com", password: "profesor123" },
  { label: "Estudiante", icon: GraduationCap, email: "estudiante@example.com", password: "estudiante123" },
];

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);

  function revalidate(values: { email: string; password: string }) {
    if (submitted) setErrors(validateLogin(values));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setFormError(null);
    const found = validateLogin({ email, password });
    setErrors(found);
    if (hasErrors(found)) {
      const first = (["email", "password"] as Field[]).find((field) => found[field]);
      if (first) document.getElementById(`login-${first}`)?.focus();
      return;
    }

    setPending(true);
    try {
      const { user } = await authApi.login({ email: email.trim().toLowerCase(), password });
      toast.success(`Hola, ${firstName(user.name)}`, {
        description: "Iniciaste sesión correctamente.",
      });
      router.replace(safeRedirect(next, user.role));
      router.refresh();
    } catch (error) {
      setPending(false);
      if (error instanceof ApiError && error.fields) {
        setErrors({ email: error.fields.email, password: error.fields.password });
      }
      setFormError(
        error instanceof ApiError ? error.message : "No pudimos iniciar sesión. Intenta de nuevo.",
      );
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      {formError ? <FormAlert message={formError} /> : null}

      <TextField
        id="login-email"
        label="Correo electrónico"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        placeholder="nombre@correo.com"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          revalidate({ email: event.target.value, password });
        }}
        error={errors.email}
      />

      <TextField
        id="login-password"
        label="Contraseña"
        type={showPassword ? "text" : "password"}
        name="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          revalidate({ email, password: event.target.value });
        }}
        error={errors.password}
        trailing={
          <PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} />
        }
      />

      <Button type="submit" size="lg" className="mt-1 w-full" disabled={pending}>
        {pending ? (
          <Loader2 aria-hidden="true" className="animate-spin" />
        ) : (
          <LogIn aria-hidden="true" />
        )}
        {pending ? "Entrando…" : "Iniciar sesión"}
      </Button>

      <details className="group rounded-xl border bg-muted/60 px-4 py-3 text-small">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
          Probar con una cuenta de demostración
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
          />
        </summary>
        <p className="mt-2 text-muted-foreground">Completa el formulario con una de estas cuentas:</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map(({ label, icon: Icon, ...account }) => (
            <Button
              key={label}
              type="button"
              variant="outline"
              size="sm"
              className="bg-raised"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
                setErrors({});
                setFormError(null);
              }}
            >
              <Icon aria-hidden="true" />
              {label}
            </Button>
          ))}
        </div>
      </details>
    </form>
  );
}
