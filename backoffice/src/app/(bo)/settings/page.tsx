import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Next: sections + validation (shipping threshold, discounts, etc.)." />
      <Card>
        <CardContent>
          <div className="p-5 text-sm text-gray-600">Placeholder.</div>
        </CardContent>
      </Card>
    </div>
  );
}
