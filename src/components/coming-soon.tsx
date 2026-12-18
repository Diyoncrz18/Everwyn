import { ListChecks } from "lucide-react";

import { DashboardCard } from "@/components/dashboard-card";
import { Badge } from "@/components/ui/badge";

/** Stand-in for a page that is planned but not built yet. */
export function ComingSoon({
  title,
  summary,
  plans,
}: {
  title: string;
  summary: string;
  plans: string[];
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-medium">{title}</h1>
          <Badge variant="outline">Segera hadir</Badge>
        </div>
        <p className="text-muted-foreground">{summary}</p>
      </div>
      <DashboardCard title="Rencana fitur" icon={ListChecks}>
        <ul className="grid max-w-prose list-disc gap-2 pl-5">
          {plans.map((plan) => (
            <li key={plan}>{plan}</li>
          ))}
        </ul>
      </DashboardCard>
    </div>
  );
}
