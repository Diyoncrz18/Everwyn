import { initials } from "@/lib/profile";
import { cn } from "@/lib/utils";

export function UserAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-medium text-primary-foreground",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
