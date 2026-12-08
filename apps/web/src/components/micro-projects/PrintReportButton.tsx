"use client";

import { Button } from "@/components/ui/button";

export function PrintReportButton() {
  return <Button variant="outline" onClick={() => window.print()}>Download PDF</Button>;
}
