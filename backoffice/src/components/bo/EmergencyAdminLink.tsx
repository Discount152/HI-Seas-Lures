"use client";

import { useEffect, useState } from "react";
import { getMe } from "@/lib/me";
import { adminUrl } from "@/lib/urls";
import { SHOW_EMERGENCY_ADMIN } from "@/lib/flags";
import { Button } from "@/components/ui/Button";

export default function EmergencyAdminLink() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!SHOW_EMERGENCY_ADMIN) return;
    getMe()
      .then(({ data }) => {
        if (data?.can_emergency_admin) setShow(true);
      })
      .catch(() => {
        // Ignore: user is not logged in or API unreachable
      });
  }, []);

  if (!show) return null;

  const admin = adminUrl();
  if (!admin) return null;

  return (
    <a href={admin}>
      <Button variant="ghost" className="w-full sm:w-auto">Emergency Admin</Button>
    </a>
  );
}
