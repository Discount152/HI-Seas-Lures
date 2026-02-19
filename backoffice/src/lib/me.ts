import { djangoBaseUrl } from "@/lib/django";

export type MeResponse = {
  is_authenticated: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  can_emergency_admin: boolean;
  email: string;
  name: string;
  permissions: string[];
  groups: string[];
};

export async function getMe(): Promise<{ status: number; data: MeResponse | null }> {
  const url = `${djangoBaseUrl()}/bo/api/me/`;
  const res = await fetch(url, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: MeResponse | null = null;
  try {
    data = (await res.json()) as MeResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}
