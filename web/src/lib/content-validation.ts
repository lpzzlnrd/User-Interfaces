// Reglas de los formularios de edición (los mismos límites que la API) con mensajes en español.
import type { Course, CourseInput } from "@/lib/api/types";
import type { FieldErrors } from "@/lib/validation";
import { validateEmail } from "@/lib/validation";

export const LIMITS = {
  courseName: 120,
  code: 20,
  description: 4000,
  professorName: 120,
  professorEmail: 160,
  schedule: 160,
  bannerTitle: 120,
  bannerSubtitle: 240,
  unitTitle: 120,
  unitDescription: 2000,
  topicTitle: 160,
  topicDescription: 2000,
  imageTitle: 80,
  imageCaption: 240,
} as const;

export const OVERLAY_MAX = 80;
export const DEFAULT_OVERLAY = 35;

function check(value: string, { label, max, required }: { label: string; max: number; required?: boolean }) {
  const text = value.trim();
  if (required && !text) return `Escribe ${label}.`;
  if (text.length > max) return `Usa como máximo ${max} caracteres (llevas ${text.length}).`;
  return undefined;
}

function collect<K extends string>(entries: [K, string | undefined][]): FieldErrors<K> {
  const errors: FieldErrors<K> = {};
  for (const [key, message] of entries) if (message) errors[key] = message;
  return errors;
}

export type BannerFields = { bannerTitle: string; bannerSubtitle: string };

export function validateBanner(input: BannerFields) {
  return collect<keyof BannerFields>([
    ["bannerTitle", check(input.bannerTitle, { label: "el título del banner", max: LIMITS.bannerTitle, required: true })],
    ["bannerSubtitle", check(input.bannerSubtitle, { label: "el subtítulo", max: LIMITS.bannerSubtitle })],
  ]);
}

export type CourseFields = Pick<
  CourseInput,
  "name" | "code" | "description" | "professorName" | "professorEmail" | "schedule"
>;

export function validateCourse(input: CourseFields) {
  const email = input.professorEmail.trim();
  return collect<keyof CourseFields>([
    ["name", check(input.name, { label: "el nombre de la materia", max: LIMITS.courseName, required: true })],
    ["code", check(input.code, { label: "el código", max: LIMITS.code })],
    [
      "description",
      check(input.description, { label: "una descripción de la materia", max: LIMITS.description, required: true }),
    ],
    [
      "professorName",
      check(input.professorName, { label: "el nombre del profesor", max: LIMITS.professorName, required: true }),
    ],
    [
      "professorEmail",
      email.length > LIMITS.professorEmail
        ? `Usa como máximo ${LIMITS.professorEmail} caracteres.`
        : email
          ? validateEmail(email)
          : "Escribe el correo del profesor.",
    ],
    ["schedule", check(input.schedule, { label: "el horario", max: LIMITS.schedule })],
  ]);
}

export type UnitFields = { title: string; description: string };

export function validateUnit(input: UnitFields) {
  return collect<keyof UnitFields>([
    ["title", check(input.title, { label: "el título de la unidad", max: LIMITS.unitTitle, required: true })],
    ["description", check(input.description, { label: "la descripción", max: LIMITS.unitDescription })],
  ]);
}

export type TopicFields = { title: string; description: string };

export function validateTopic(input: TopicFields) {
  return collect<keyof TopicFields>([
    ["title", check(input.title, { label: "el título del tema", max: LIMITS.topicTitle, required: true })],
    ["description", check(input.description, { label: "la descripción", max: LIMITS.topicDescription })],
  ]);
}

export type ImageFields = { title: string; caption: string };

export function validateImage(input: ImageFields) {
  return collect<keyof ImageFields>([
    ["title", check(input.title, { label: "un título para la foto", max: LIMITS.imageTitle, required: true })],
    ["caption", check(input.caption, { label: "el pie de foto", max: LIMITS.imageCaption })],
  ]);
}

/** Cuerpo completo de PUT /api/course a partir de los datos guardados. */
export function toCourseInput(course: Course): CourseInput {
  return {
    name: course.name,
    code: course.code ?? "",
    description: course.description ?? "",
    professorName: course.professorName ?? "",
    professorEmail: course.professorEmail ?? "",
    schedule: course.schedule ?? "",
    bannerTitle: course.bannerTitle || course.name,
    bannerSubtitle: course.bannerSubtitle ?? "",
    bannerOverlay: course.bannerOverlay,
  };
}

/** Mensaje de la API como oración completa (la API los envía sin punto final). */
export function asSentence(text: string): string {
  const value = text.trim();
  return /[.!?]$/.test(value) ? value : `${value}.`;
}
