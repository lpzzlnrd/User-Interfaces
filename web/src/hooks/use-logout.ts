"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { ApiError, authApi } from "@/lib/api/client";

export function useLogout() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const logout = useCallback(async () => {
    setPending(true);
    try {
      await authApi.logout();
    } catch (error) {
      setPending(false);
      toast.error("No pudimos cerrar la sesión", {
        description: error instanceof ApiError ? error.message : undefined,
      });
      return;
    }
    toast.success("Cerraste sesión", { description: "Vuelve cuando quieras." });
    router.replace("/");
    router.refresh();
    setPending(false);
  }, [router]);

  return { logout, pending };
}
