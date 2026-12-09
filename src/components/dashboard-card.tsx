import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const CARD = "border bg-background ring-0";

export function DashboardCard({
  title,
  icon: Icon,
  action,
  className,
  contentClassName,
  children,
}: {
  title: string;
  icon: LucideIcon;
  action?: ReactNode;
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn(CARD, "gap-0 pb-0", className)}>
      <CardHeader className="border-b px-6">
        <CardTitle>
          <h2 className="flex items-center gap-2">
            <Icon className="size-4 text-muted-foreground" />
            {title}
          </h2>
        </CardTitle>
        {action && (
          <CardAction className="-my-1 flex items-center gap-2">
            {action}
          </CardAction>
        )}
      </CardHeader>
      <CardContent className={cn("flex-1 py-4", contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
}
