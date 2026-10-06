"use client";

import { useEffect, useState } from "react";
import { fetchProfile } from "@/lib/api";
import type { ProfileData } from "@/lib/api";

export function useAccountProfile(enabled: boolean) {
  const [profile, setProfile] = useState<ProfileData | null>(null);

  useEffect(() => {
    if (!enabled) return;
    fetchProfile()
      .then(setProfile)
      .catch(() => setProfile(null));
  }, [enabled]);

  return profile;
}
