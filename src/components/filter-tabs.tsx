import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export function FilterTabs({
  label,
  items,
}: {
  label: string;
  items: { label: string; href: string; active: boolean }[];
}) {
  return (
    <nav
      aria-label={label}
      className="flex flex-wrap gap-1 border-b px-4 py-3 sm:px-6"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          className={buttonVariants({
            variant: item.active ? "default" : "ghost",
          })}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
