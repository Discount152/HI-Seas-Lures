export function djangoBaseUrl(): string {
  return process.env.NEXT_PUBLIC_DJANGO_BASE_URL?.trim() || "http://localhost:8000";
}
