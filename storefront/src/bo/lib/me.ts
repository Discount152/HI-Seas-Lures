import { apiGet } from "@/bo/lib/api";

export type MeResponse = {
  is_authenticated: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  can_emergency_admin: boolean;
  email: string;
  name: string;
  permissions: string[];
  groups: string[];
  /** True when the user must set a new password (e.g. after invite). */
  must_change_password?: boolean;
  /** Phase 8: role label derived from permissions. */
  role?: string;
};

export async function getMe(): Promise<{ status: number; data: MeResponse | null }> {
  const { status, data } = await apiGet<MeResponse | { error?: string }>("/bo/api/me");
  if (status !== 200 || !data || "error" in data) {
    return { status: status as number, data: null };
  }
  return { status, data: data as MeResponse };
}
