"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type CopyButtonProps = {
  value: string;
  label: string;
  successMessage: string;
};

export function CopyButton({ value, label, successMessage }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(successMessage, { description: value });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No se pudo copiar", { description: "Selecciona el texto y cópialo manualmente." });
    }
  }

  return (
    <Button variant="ghost" size="icon-sm" onClick={copy} aria-label={label} title={label}>
      {copied ? <Check aria-hidden="true" className="text-[#15803D]" /> : <Copy aria-hidden="true" />}
    </Button>
  );
}
