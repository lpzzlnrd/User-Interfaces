import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getSettings } from "@/lib/api/server";
import type { Font } from "@/lib/api/types";
import { DEFAULT_COLORS, DEFAULT_TYPE_SCALE, fontFaceRule, themeStyleSheet } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Métodos Cuantitativos · Aula virtual",
    template: "%s · Métodos Cuantitativos",
  },
  description:
    "Aula virtual de la asignatura Métodos Cuantitativos: teoría, ejercicios, galería y contenido por unidades.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const FONT_MIME: Record<Font["format"], string> = {
  woff2: "font/woff2",
  woff: "font/woff",
  truetype: "font/ttf",
  opentype: "font/otf",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Si la API no responde se usan Natural cálida y la serif del sistema.
  const settings = await getSettings();
  const font = settings?.font ?? null;
  const preloadFont = font && fontFaceRule(font) ? font : null;
  const css = themeStyleSheet({
    colors: settings?.colors ?? DEFAULT_COLORS,
    scale: font
      ? { title: font.sizeTitle, subtitle: font.sizeSubtitle, paragraph: font.sizeParagraph }
      : DEFAULT_TYPE_SCALE,
    font,
  });

  return (
    <html lang="es" className="h-full">
      <head>
        {preloadFont ? (
          <link
            rel="preload"
            href={preloadFont.url}
            as="font"
            type={FONT_MIME[preloadFont.format]}
            crossOrigin="anonymous"
          />
        ) : null}
        <style id="theme-variables" dangerouslySetInnerHTML={{ __html: css }} />
      </head>
      <body className="flex min-h-full flex-col">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}
