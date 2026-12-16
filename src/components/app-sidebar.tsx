"use client";

import {
  CalendarDays,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  NotebookPen,
  Sparkles,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { signOut } from "@/app/login/actions";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const ITEMS = [
  { title: "Dasbor", href: "/", icon: LayoutDashboard },
  { title: "Keuangan", href: "/keuangan", icon: Wallet },
  { title: "Jadwal", href: "/jadwal", icon: CalendarDays },
  { title: "Proyek", href: "/proyek", icon: FolderKanban },
  { title: "Catatan", href: "/catatan", icon: NotebookPen },
  { title: "AI", href: "/ai", icon: Sparkles },
];

export function AppSidebar({ user }: { user: ReactNode }) {
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="flex-row items-center gap-2 pb-4">
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-sm font-semibold text-primary-foreground"
        >
          E
        </span>
        <span className="text-base leading-tight font-medium group-data-[collapsible=icon]:hidden">
          Everwyn
          <span className="block text-xs font-normal text-muted-foreground">
            Dasbor pribadi
          </span>
        </span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="uppercase">Menu</SidebarGroupLabel>
          <SidebarMenu>
            {/* The path of a project is only known at request time. */}
            <Suspense fallback={<NavItems />}>
              <ActiveNavItems />
            </Suspense>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      {user && (
        <SidebarFooter className="border-t">
          <div className="truncate px-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
            {user}
          </div>
          <form action={signOut}>
            <SidebarMenuButton type="submit" tooltip="Keluar">
              <LogOut />
              <span>Keluar</span>
            </SidebarMenuButton>
          </form>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}

function ActiveNavItems() {
  return <NavItems pathname={usePathname()} />;
}

function NavItems({ pathname = "" }: { pathname?: string }) {
  const { setOpenMobile } = useSidebar();

  return ITEMS.map(({ title, href, icon: Icon }) => (
    <SidebarMenuItem key={href}>
      <SidebarMenuButton
        tooltip={title}
        isActive={href === `/${pathname.split("/")[1]}`}
        className="h-10 gap-3 data-active:bg-primary data-active:text-primary-foreground data-active:hover:bg-primary data-active:hover:text-primary-foreground"
        render={<Link href={href} onClick={() => setOpenMobile(false)} />}
      >
        <Icon />
        <span>{title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  ));
}
