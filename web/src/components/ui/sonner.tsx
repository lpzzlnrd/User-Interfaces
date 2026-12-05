"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

// Tema claro fijo: los colores salen de las variables del sitio.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      position="bottom-right"
      closeButton
      icons={{
        success: <CircleCheckIcon className="size-5 text-[#15803D]" />,
        info: <InfoIcon className="size-5 text-primary-text" />,
        warning: <TriangleAlertIcon className="size-5 text-[#B45309]" />,
        error: <OctagonXIcon className="size-5 text-destructive" />,
        loading: <Loader2Icon className="size-5 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--theme-raised)",
          "--normal-text": "var(--theme-text)",
          "--normal-border": "var(--theme-border)",
          "--border-radius": "calc(var(--radius) * 1.4)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast font-sans gap-3! text-[0.95rem]! shadow-lg!",
          title: "font-semibold!",
          description: "text-muted-foreground! text-sm!",
          closeButton: "bg-raised! border-border!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
