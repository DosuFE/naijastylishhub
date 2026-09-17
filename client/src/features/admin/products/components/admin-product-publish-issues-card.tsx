import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AdminProductPublishIssuesCard({
  issues,
}: {
  issues: string[];
}) {
  if (!issues.length) {
    return null;
  }

  return (
    <Card className="border-warning/40">
      <CardHeader>
        <CardTitle className="text-base">Product cannot be published yet</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
