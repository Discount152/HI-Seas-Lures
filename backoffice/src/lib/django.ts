export function djangoBaseUrl(): string {
  return process.env.NEXT_PUBLIC_DJANGO_BASE_URL?.trim() || "http://localhost:8000";
}

export function docsBaseUrl(): string {
  return process.env.NEXT_PUBLIC_DOCS_URL?.trim() || "http://localhost:3001";
}
