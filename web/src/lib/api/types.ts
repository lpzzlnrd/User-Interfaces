// Tipos del contrato de la API (todo bajo /api).
import type { ThemeColors } from "@/lib/theme";

export type Role = "profesor" | "estudiante";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
};

export type FontFormat = "woff2" | "woff" | "truetype" | "opentype";

export type Font = {
  id: number;
  name: string;
  family: string;
  url: string;
  format: FontFormat;
  weightRange: string;
  sizeTitle: number;
  sizeSubtitle: number;
  sizeParagraph: number;
  isActive: boolean;
  createdAt: string;
  /** Nombre de quien la registró; null si esa cuenta ya no existe. */
  createdByName: string | null;
};

export type Settings = {
  colors: ThemeColors;
  font: Font | null;
};

export type Course = {
  name: string;
  code: string | null;
  description: string | null;
  professorName: string | null;
  professorEmail: string | null;
  schedule: string | null;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
  bannerUrl: string | null;
  bannerOverlay: number;
  updatedAt: string;
};

export type Topic = {
  id: number;
  title: string;
  description: string | null;
  position: number;
};

export type Unit = {
  id: number;
  number: number;
  title: string;
  description: string | null;
  isPublished: boolean;
  position: number;
  topics: Topic[];
};

export type CourseData = {
  course: Course;
  units: Unit[];
};

export type GalleryImage = {
  id: number;
  url: string;
  title: string;
  caption: string | null;
  position: number;
};

export type ApiErrorBody = {
  error: {
    message: string;
    fields?: Record<string, string>;
  };
};

/* Cuerpos de las peticiones */

export type LoginInput = { email: string; password: string };
export type RegisterInput = { name: string; email: string; password: string; role: Role };

export type CourseInput = {
  name: string;
  code: string;
  description: string;
  professorName: string;
  professorEmail: string;
  schedule: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerOverlay: number;
};

export type UnitInput = { title: string; description: string; isPublished?: boolean };
export type UnitUpdate = Partial<Pick<Unit, "number" | "title" | "description" | "isPublished">>;
export type TopicInput = { title: string; description?: string | null };
export type FontUpdate = Partial<Pick<Font, "name" | "sizeTitle" | "sizeSubtitle" | "sizeParagraph">>;
export type GalleryUpdate = Partial<Pick<GalleryImage, "title" | "caption">>;
