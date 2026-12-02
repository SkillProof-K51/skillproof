import { Brand } from "@/components/portal/Brand";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** An unknown or private passport look the same: nothing says which (the student's privacy). */
export default function PassportNotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
      <Brand subtitle="Skill Passport" />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>This passport isn’t available</CardTitle>
          <CardDescription>The link may be old, or its owner made the passport private. Ask them for a new link.</CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}
