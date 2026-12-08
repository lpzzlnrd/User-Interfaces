"use client";

import { Check, Circle, Loader2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, authApi } from "@/lib/api/client";
import type { Role } from "@/lib/api/types";
import { homeForRole } from "@/lib/roles";
import { cn, firstName } from "@/lib/utils";
import {
  PASSWORD_MIN,
  hasErrors,
  validateRegister,
  type FieldErrors,
} from "@/lib/validation";
import { FormAlert } from "./form-alert";
import { PasswordToggle } from "./password-toggle";
import { RoleSelector } from "./role-selector";
import { TextField } from "./text-field";

type Field = "name" | "email" | "password" | "confirm" | "role";
const FIELD_ORDER: Field[] = ["name", "email", "password", "confirm", "role"];

function Requirement({ met, children }: { met: boolean; children: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", met && "font-medium text-[#15803D]")}>
      {met ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <Circle aria-hidden="true" className="size-3.5" />
      )}
      {children}
      <span className="sr-only">{met ? "(cumplido)" : "(pendiente)"}</span>
    </span>
  );
}

type RegisterFormProps = {
  /** Encabezado de la página: en escritorio va en la columna izquierda, sobre el rol. */
  intro?: ReactNode;
};

export function RegisterForm({ intro }: RegisterFormProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    role: "estudiante" as Role | "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);

  function update<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    const nextValues = { ...values, [key]: value };
    setValues(nextValues);
    if (submitted) setErrors(validateRegister(nextValues));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setFormError(null);
    const found = validateRegister(values);
    setErrors(found);
    if (hasErrors(found)) {
      const first = FIELD_ORDER.find((field) => found[field]);
      if (first) document.getElementById(`registro-${first}`)?.focus();
      return;
    }

    setPending(true);
    try {
      const { user } = await authApi.register({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        role: values.role as Role,
      });
      toast.success("Cuenta creada", {
        description: `Te damos la bienvenida, ${firstName(user.name)}.`,
      });
      router.replace(homeForRole(user.role));
      router.refresh();
    } catch (error) {
      setPending(false);
      if (error instanceof ApiError) {
        // Errores por campo (por ejemplo, el correo ya registrado): se muestran
        // junto al campo y el foco va al primero, sin repetir el aviso general.
        const fieldErrors = error.fields ?? (error.status === 409 ? { email: error.message } : null);
        const first = fieldErrors ? FIELD_ORDER.find((field) => fieldErrors[field]) : undefined;
        if (fieldErrors && first) {
          setErrors((current) => ({ ...current, ...fieldErrors }));
          document.getElementById(`registro-${first}`)?.focus();
          return;
        }
        setFormError(error.message);
      } else {
        setFormError("No pudimos crear tu cuenta. Intenta de nuevo.");
      }
    }
  }

  const passwordLongEnough = values.password.length >= PASSWORD_MIN;
  const passwordsMatch = values.confirm.length > 0 && values.confirm === values.password;

  return (
    // En escritorio, dos columnas: presentación y rol a la izquierda, datos a la derecha,
    // para que el formulario completo entre en pantalla sin desplazarse.
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid gap-6 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-x-10"
    >
      <div className="flex flex-col gap-6">
        {intro}
        <RoleSelector
          value={values.role}
          onChange={(role) => update("role", role)}
          error={errors.role}
        />
      </div>

      <div className="flex flex-col gap-5 lg:border-l lg:pl-10">
        {formError ? <FormAlert message={formError} /> : null}

        <TextField
          id="registro-name"
          label="Nombre completo"
          name="name"
          autoComplete="name"
          placeholder="Por ejemplo, Ana Pérez"
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          error={errors.name}
        />

        <TextField
          id="registro-email"
          label="Correo electrónico"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nombre@correo.com"
          value={values.email}
          onChange={(event) => update("email", event.target.value)}
          error={errors.email}
        />

        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <TextField
            id="registro-password"
            label="Contraseña"
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="new-password"
            value={values.password}
            onChange={(event) => update("password", event.target.value)}
            error={errors.password}
            hint={<Requirement met={passwordLongEnough}>{`Mínimo ${PASSWORD_MIN} caracteres`}</Requirement>}
            trailing={
              <PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} />
            }
          />

          <TextField
            id="registro-confirm"
            label="Confirmar contraseña"
            type={showPassword ? "text" : "password"}
            name="confirm"
            autoComplete="new-password"
            value={values.confirm}
            onChange={(event) => update("confirm", event.target.value)}
            error={errors.confirm}
            hint={
              values.confirm.length > 0 && !errors.confirm ? (
                <Requirement met={passwordsMatch}>
                  {passwordsMatch ? "Las contraseñas coinciden" : "Las contraseñas aún no coinciden"}
                </Requirement>
              ) : undefined
            }
          />
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" disabled={pending}>
          {pending ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <UserPlus aria-hidden="true" />
          )}
          {pending ? "Creando tu cuenta…" : "Crear cuenta"}
        </Button>
      </div>
    </form>
  );
}
