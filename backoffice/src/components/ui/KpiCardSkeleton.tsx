import { Card, CardContent, CardHeader } from "@/components/ui/Card";

export default function KpiCardSkeleton() {
  return (
    <Card className="animate-pulse">
      <CardHeader>
        <div className="h-4 w-32 bg-gray-200 rounded" />
      </CardHeader>
      <CardContent>
        <div className="h-8 w-24 bg-gray-200 rounded mb-2" />
        <div className="h-4 w-40 bg-gray-100 rounded" />
      </CardContent>
    </Card>
  );
}
