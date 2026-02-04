"use client";

import { useEffect, useState } from "react";
import { getMe } from "@/lib/me";
import { djangoBaseUrl } from "@/lib/django";
import { SHOW_EMERGENCY_ADMIN } from "@/lib/flags";
import { Button } from "@/components/ui/Button";

export default function EmergencyAdminLink() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!SHOW_EMERGENCY_ADMIN) return;
    getMe().then(({ data }) => {
      if (data?.can_emergency_admin) setShow(true);
    });
  }, []);

  if (!show) return null;

  const adminUrl = `${djangoBaseUrl()}/admin/`;

  return (
    <a href={adminUrl}>
      <Button variant="ghost" className="w-full sm:w-auto">Emergency Admin</Button>
    </a>
  );
}
