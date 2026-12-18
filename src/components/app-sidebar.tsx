"use client";

import {
  CalendarDays,
  ChartColumn,
  ChartPie,
  Contact,
  FolderKanban,
  Gem,
  HandCoins,
  Landmark,
  LayoutDashboard,
  NotebookPen,
  PiggyBank,
  Receipt,
  ReceiptText,
  Sparkles,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { Logo } from "@/components/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const GROUPS = [
  {
    label: "Utama",
    items: [
      { title: "Dasbor", href: "/", icon: LayoutDashboard },
      { title: "AI", href: "/ai", icon: Sparkles },
    ],
  },
  {
    label: "Finansial",
    items: [
      { title: "Keuangan", href: "/keuangan", icon: Wallet },
      { title: "Rekening", href: "/rekening", icon: Landmark },
      { title: "Anggaran", href: "/anggaran", icon: ChartPie },
      { title: "Tagihan", href: "/tagihan", icon: Receipt },
      { title: "Utang piutang", href: "/utang-piutang", icon: HandCoins },
      { title: "Target tabungan", href: "/tabungan", icon: PiggyBank },
      { title: "Aset", href: "/aset", icon: Gem },
    ],
  },
  {
    label: "Bisnis",
    items: [
      { title: "Klien", href: "/klien", icon: Contact },
      { title: "Faktur", href: "/faktur", icon: ReceiptText },
      { title: "Laporan", href: "/laporan", icon: ChartColumn },
    ],
  },
  {
    label: "Produktivitas",
    items: [
      { title: "Jadwal", href: "/jadwal", icon: CalendarDays },
      { title: "Proyek", href: "/proyek", icon: FolderKanban },
      { title: "Catatan", href: "/catatan", icon: NotebookPen },
    ],
  },
];

export function AppSidebar() {
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="flex-row items-center gap-2 pb-4">
        <Logo />
        <span className="text-base leading-tight font-medium group-data-[collapsible=icon]:hidden">
          Everwyn
          <span className="block text-xs font-normal text-muted-foreground">
            Dasbor pribadi
          </span>
        </span>
      </SidebarHeader>
      <SidebarContent>
        {/* The path of a project is only known at request time. */}
        <Suspense fallback={<NavGroups />}>
          <ActiveNavGroups />
        </Suspense>
      </SidebarContent>
    </Sidebar>
  );
}

function ActiveNavGroups() {
  return <NavGroups pathname={usePathname()} />;
}

function NavGroups({ pathname = "" }: { pathname?: string }) {
  const { setOpenMobile } = useSidebar();
  const section = `/${pathname.split("/")[1]}`;

  return GROUPS.map(({ label, items }) => (
    <SidebarGroup key={label}>
      <SidebarGroupLabel className="uppercase">{label}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map(({ title, href, icon: Icon }) => (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton
              tooltip={title}
              isActive={href === section}
              className="h-9 gap-3 data-active:bg-primary data-active:text-primary-foreground data-active:hover:bg-primary data-active:hover:text-primary-foreground"
              render={<Link href={href} onClick={() => setOpenMobile(false)} />}
            >
              <Icon />
              <span>{title}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  ));
}
