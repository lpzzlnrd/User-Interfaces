"use client";

import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";

/** router.refresh() dentro de una transición, con su estado pendiente. */
export function useRefresh() {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const refresh = useCallback(() => startTransition(() => router.refresh()), [router]);
  return { refresh, refreshing };
}
