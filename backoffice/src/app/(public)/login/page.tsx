import Link from "next/link";
import { djangoBaseUrl } from "@/lib/django";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import EmergencyAdminLink from "@/components/bo/EmergencyAdminLink";

export default function LoginPage() {
  const loginUrl = `${djangoBaseUrl()}/accounts/login/`;
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-white">
      <div className="w-full max-w-lg">
        <Card>
          <CardHeader>
            <CardTitle>Backoffice login</CardTitle>
            <CardDescription>Log in via Django (staff), then return here.</CardDescription>
          </CardHeader>

          <CardContent>
            <div className="flex flex-col gap-3">
              <a href={loginUrl}>
                <Button variant="primary" className="w-full sm:w-auto">Open Django login</Button>
              </a>

              <EmergencyAdminLink />

              <Link href="/dashboard">
                <Button variant="secondary" className="w-full sm:w-auto">Go to dashboard</Button>
              </Link>
            </div>

            <p className="mt-5 text-xs text-gray-500">
              Tip: use <code className="px-1 py-0.5 rounded bg-gray-100">localhost</code> consistently
              (avoid mixing with <code className="px-1 py-0.5 rounded bg-gray-100">127.0.0.1</code>) to
              keep cookie domains predictable.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
