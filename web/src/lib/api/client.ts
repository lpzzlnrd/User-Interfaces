// Cliente de la API para el navegador. Todo pasa por /api (mismo origen,
// Next reescribe hacia la API), así la cookie httpOnly viaja sola.
import type {
  ApiErrorBody,
  CourseData,
  CourseInput,
  Font,
  FontUpdate,
  GalleryImage,
  GalleryUpdate,
  LoginInput,
  RegisterInput,
  Settings,
  Topic,
  TopicInput,
  Unit,
  UnitInput,
  UnitUpdate,
  User,
} from "./types";
import type { ThemeColors } from "@/lib/theme";

export class ApiError extends Error {
  readonly status: number;
  readonly fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

const FALLBACK_MESSAGES: Record<number, string> = {
  0: "No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.",
  400: "Revisa los datos e intenta de nuevo.",
  401: "Tu sesión terminó. Inicia sesión de nuevo.",
  403: "No tienes permiso para hacer esto.",
  404: "No encontramos lo que buscabas.",
  409: "Hay un conflicto con los datos actuales.",
  413: "El archivo es demasiado grande.",
  500: "Ocurrió un error en el servidor. Intenta de nuevo en unos minutos.",
};

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, signal } = options;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: body !== undefined && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      signal,
    });
  } catch {
    throw new ApiError(FALLBACK_MESSAGES[0], 0);
  }

  if (response.status === 204) return undefined as T;

  const data = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    const error = (data as ApiErrorBody | null)?.error;
    const message =
      error?.message ?? FALLBACK_MESSAGES[response.status] ?? FALLBACK_MESSAGES[500];
    throw new ApiError(message, response.status, error?.fields);
  }
  return data as T;
}

export const authApi = {
  login: (input: LoginInput) =>
    apiRequest<{ user: User }>("/auth/login", { method: "POST", body: input }),
  register: (input: RegisterInput) =>
    apiRequest<{ user: User }>("/auth/register", { method: "POST", body: input }),
  logout: () => apiRequest<void>("/auth/logout", { method: "POST" }),
  me: () => apiRequest<{ user: User }>("/auth/me"),
};

export const settingsApi = {
  get: () => apiRequest<Settings>("/settings"),
  updateColors: (colors: ThemeColors) =>
    apiRequest<{ colors: ThemeColors }>("/settings/colors", { method: "PUT", body: colors }),
};

export const fontsApi = {
  list: () => apiRequest<Font[]>("/fonts"),
  create: (form: FormData) => apiRequest<Font>("/fonts", { method: "POST", body: form }),
  update: (id: number, input: FontUpdate) =>
    apiRequest<Font>(`/fonts/${id}`, { method: "PATCH", body: input }),
  activate: (id: number) => apiRequest<Font>(`/fonts/${id}/activate`, { method: "POST" }),
  remove: (id: number) => apiRequest<void>(`/fonts/${id}`, { method: "DELETE" }),
};

export const courseApi = {
  get: () => apiRequest<CourseData>("/course"),
  update: (input: CourseInput) =>
    apiRequest<Pick<CourseData, "course">>("/course", { method: "PUT", body: input }),
  uploadBanner: (form: FormData) =>
    apiRequest<Pick<CourseData, "course">>("/course/banner", { method: "POST", body: form }),
};

export const unitsApi = {
  create: (input: UnitInput) => apiRequest<Unit>("/units", { method: "POST", body: input }),
  reorder: (ids: number[]) => apiRequest<void>("/units/order", { method: "PUT", body: { ids } }),
  update: (id: number, input: UnitUpdate) =>
    apiRequest<Unit>(`/units/${id}`, { method: "PUT", body: input }),
  remove: (id: number) => apiRequest<void>(`/units/${id}`, { method: "DELETE" }),
  addTopic: (unitId: number, input: TopicInput) =>
    apiRequest<Topic>(`/units/${unitId}/topics`, { method: "POST", body: input }),
};

export const topicsApi = {
  update: (id: number, input: Partial<TopicInput>) =>
    apiRequest<Topic>(`/topics/${id}`, { method: "PUT", body: input }),
  remove: (id: number) => apiRequest<void>(`/topics/${id}`, { method: "DELETE" }),
};

export const galleryApi = {
  list: () => apiRequest<GalleryImage[]>("/gallery"),
  create: (form: FormData) => apiRequest<GalleryImage>("/gallery", { method: "POST", body: form }),
  reorder: (ids: number[]) => apiRequest<void>("/gallery/order", { method: "PUT", body: { ids } }),
  update: (id: number, input: GalleryUpdate) =>
    apiRequest<GalleryImage>(`/gallery/${id}`, { method: "PUT", body: input }),
  remove: (id: number) => apiRequest<void>(`/gallery/${id}`, { method: "DELETE" }),
};
