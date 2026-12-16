import {
  ArrowRight,
  CalendarDays,
  ChartPie,
  FolderKanban,
  Lightbulb,
  ReceiptText,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { AddMeeting, AddProject, AddTransaction } from "@/components/forms";
import { CashflowChart } from "@/components/cashflow-chart";
import { CARD, DashboardCard } from "@/components/dashboard-card";
import { DeskIllustration } from "@/components/desk-illustration";
import { PeriodSelect } from "@/components/period-select";
import { ProjectTable } from "@/components/project-table";
import { SEGMENT_BG, TickBar, TickDial } from "@/components/tick-meter";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  cashflowStart,
  groupDays,
  parsePeriod,
  percentChange,
  summarizeCashflow,
  topCategories,
} from "@/lib/cashflow";
import {
  formatDateTime,
  formatDay,
  formatRelativeDay,
  formatRupiah,
  greeting,
  toDateString,
} from "@/lib/format";
import { BAD, GOOD, isLate } from "@/lib/project-status";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

const WEEK_MS = 7 * 86_400_000;
const MEETING_LIMIT = 4;
const PROJECT_LIMIT = 5;

export default function DashboardPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<Skeleton className="h-[60rem] w-full" />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function loadDashboard(period: number) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const now = new Date();
  const today = toDateString(now);
  const [cashflow, meetings, projects, meetingCategories] = await Promise.all([
    supabase
      .from("daily_cashflow")
      .select("occurred_on, income, expense, transaction_count")
      .gte("occurred_on", cashflowStart(today, period))
      .lte("occurred_on", today),
    supabase
      .from("meetings")
      .select("id, title, starts_at, location")
      .gte("ends_at", now.toISOString())
      .order("starts_at"),
    supabase
      .from("projects")
      .select("id, name, status, github_repo, start_date, due_date")
      .order("due_date", { nullsFirst: false }),
    supabase.from("meeting_categories").select("id, name, color").order("name"),
  ]);
  const summary = summarizeCashflow(cashflow.data ?? [], today, period);
  const categories = await supabase.rpc("expense_by_category", {
    from_date: summary.days[0].date,
    to_date: today,
  });
  const error =
    cashflow.error ??
    meetings.error ??
    projects.error ??
    meetingCategories.error ??
    categories.error;
  if (error) throw new Error(`Gagal memuat dasbor: ${error.message}`);

  return {
    now,
    today,
    ...summary,
    categories: topCategories(categories.data ?? []),
    meetings: meetings.data ?? [],
    meetingCategories: meetingCategories.data ?? [],
    projects: projects.data ?? [],
  };
}

async function Dashboard({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  const period = parsePeriod((await searchParams).periode);
  const {
    now,
    today,
    days,
    current,
    previous,
    categories,
    meetings,
    meetingCategories,
    projects,
  } = await loadDashboard(period);
  const nextMeeting = meetings.at(0);
  const weekEnd = now.getTime() + WEEK_MS;
  const openProjects = projects.filter(({ status }) => status !== "done");
  const lateCount = openProjects.filter((project) =>
    isLate(project, today),
  ).length;
  const spentShare =
    current.income > 0
      ? Math.min(current.expense / current.income, 1)
      : Number(current.expense > 0);
  const comparison = `dari ${period} hari sebelumnya`;

  return (
    <div className="grid grid-cols-12 gap-4 duration-500 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
      <Card
        className={cn(
          CARD,
          "col-span-12 flex-row items-end justify-between gap-6 px-6 pb-0 sm:px-10 lg:col-span-8",
        )}
      >
        <div className="space-y-5 self-center pb-4">
          <h1 className="text-xl font-medium">
            {greeting(now)} <span aria-hidden>👋</span>
          </h1>
          <p className="max-w-sm text-muted-foreground">
            {nextMeeting
              ? `Meeting berikutnya ${nextMeeting.title}, ${formatDateTime(nextMeeting.starts_at)}.`
              : `Tidak ada meeting terjadwal. Hari ini ${formatDay(today, { dateStyle: "full" })}.`}
          </p>
          <Link
            href="/jadwal"
            className={cn(buttonVariants({ size: "lg" }), "h-10 px-4")}
          >
            Lihat jadwal
            <ArrowRight />
          </Link>
        </div>
        <DeskIllustration className="hidden h-44 shrink-0 sm:block" />
      </Card>
      <DashboardCard
        title="Sorotan"
        icon={Lightbulb}
        className="col-span-12 lg:col-span-4"
        contentClassName="flex flex-col justify-between gap-4 px-6"
      >
        <div>
          <p className="text-sm text-muted-foreground">Selisih kas</p>
          <p className="text-2xl font-semibold">{formatRupiah(current.net)}</p>
          <Change
            current={current.net}
            previous={previous.net}
            note={comparison}
          />
        </div>
        <div className="space-y-3">
          <TickBar
            shares={
              current.income || current.expense
                ? [spentShare, 0, 1 - spentShare]
                : []
            }
          />
          <div className="flex gap-4 text-xs">
            <Legend className={SEGMENT_BG[0]}>
              Terpakai {Math.round(spentShare * 100)}% dari pemasukan
            </Legend>
            <Legend className={SEGMENT_BG[2]}>Tersisa</Legend>
          </div>
        </div>
      </DashboardCard>

      <DashboardCard
        title="Arus kas"
        icon={TrendingUp}
        action={<AddTransaction today={today} projects={projects} />}
        className="col-span-12 lg:col-span-8"
        contentClassName="flex flex-col justify-between gap-6 p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-base">Pemasukan</p>
            <p className="text-2xl font-semibold">
              {formatRupiah(current.income)}
            </p>
            <Change
              current={current.income}
              previous={previous.income}
              note={comparison}
            />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Legend className={SEGMENT_BG[0]}>Pemasukan</Legend>
            <Legend className={SEGMENT_BG[1]}>Pengeluaran</Legend>
            <PeriodSelect period={period} />
          </div>
        </div>
        {current.count > 0 ? (
          <CashflowChart
            data={groupDays(days).map(({ from, to, income, expense }) => ({
              label: formatDay(from),
              range:
                from === to
                  ? formatDay(from)
                  : `${formatDay(from)} - ${formatDay(to)}`,
              income,
              expense,
            }))}
          />
        ) : (
          <Empty>{`Belum ada transaksi dalam ${period} hari terakhir.`}</Empty>
        )}
      </DashboardCard>
      <DashboardCard
        title="Pengeluaran per kategori"
        icon={ChartPie}
        className="col-span-12 lg:col-span-4"
        contentClassName="flex flex-col justify-between gap-6 p-6"
      >
        <div className="relative mx-auto aspect-square w-full max-w-60">
          <TickDial
            shares={categories.map(({ total }) => total / current.expense)}
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
            <span className="rounded-full bg-muted p-2.5">
              <Wallet className="size-4" />
            </span>
            <p className="text-xs text-muted-foreground">Total pengeluaran</p>
            <p className="text-lg font-semibold">
              {formatRupiah(current.expense)}
            </p>
          </div>
        </div>
        <div className="space-y-3">
          <Change
            current={current.expense}
            previous={previous.expense}
            note={comparison}
            lowerIsBetter
          />
          <ul className="space-y-3">
            {categories.map(({ category, total }, index) => (
              <li key={category} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={cn("h-4 w-1 rounded-full", SEGMENT_BG[index])}
                />
                <span className="min-w-0 flex-1 truncate">{category}</span>
                <span className="font-medium">{formatRupiah(total)}</span>
                <span className="w-9 text-right text-muted-foreground">
                  {Math.round((total / current.expense) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      </DashboardCard>

      <Stat
        icon={CalendarDays}
        label="Meeting 7 hari ke depan"
        value={
          meetings.filter(({ starts_at }) => Date.parse(starts_at) < weekEnd)
            .length
        }
        href="/jadwal"
        linkLabel="Lihat jadwal"
      />
      <Stat
        icon={FolderKanban}
        label="Proyek berjalan"
        value={projects.filter(({ status }) => status === "active").length}
        badge={
          lateCount > 0 && <Badge className={BAD}>{lateCount} terlambat</Badge>
        }
        href="/proyek"
        linkLabel="Lihat proyek"
      />
      <Stat
        icon={ReceiptText}
        label={`Transaksi ${period} hari`}
        value={current.count}
        href="/keuangan"
        linkLabel="Lihat transaksi"
      />

      <DashboardCard
        title="Meeting mendatang"
        icon={CalendarDays}
        className="col-span-12 lg:col-span-4"
        contentClassName="flex flex-col justify-between p-0"
      >
        {meetings.length > 0 ? (
          <ul className="divide-y">
            {meetings.slice(0, MEETING_LIMIT).map((meeting) => (
              <li
                key={meeting.id}
                className="flex items-center gap-3 px-6 py-4"
              >
                <IconBox icon={CalendarDays} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{meeting.title}</p>
                  <p className="truncate text-muted-foreground">
                    {formatDateTime(meeting.starts_at)}
                    {meeting.location && `, ${meeting.location}`}
                  </p>
                </div>
                <Badge className={GOOD}>
                  {formatRelativeDay(
                    toDateString(new Date(meeting.starts_at)),
                    today,
                  )}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Tidak ada meeting terjadwal.</Empty>
        )}
        <div className="border-t px-6 py-4">
          <AddMeeting
            today={today}
            categories={meetingCategories}
            projects={projects}
            className="w-full"
          />
        </div>
      </DashboardCard>
      <DashboardCard
        title="Proyek"
        icon={FolderKanban}
        action={<AddProject />}
        className="col-span-12 lg:col-span-8"
        contentClassName="p-0"
      >
        {openProjects.length > 0 ? (
          <ProjectTable
            projects={openProjects.slice(0, PROJECT_LIMIT)}
            today={today}
          />
        ) : (
          <Empty>Belum ada proyek yang dikerjakan.</Empty>
        )}
      </DashboardCard>
    </div>
  );
}

function IconBox({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="shrink-0 rounded-md border p-2.5">
      <Icon className="size-4" />
    </span>
  );
}

function Legend({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={cn("size-2 rounded-full", className)} />
      {children}
    </span>
  );
}

function Change({
  current,
  previous,
  note,
  lowerIsBetter = false,
}: {
  current: number;
  previous: number;
  note: string;
  lowerIsBetter?: boolean;
}) {
  const change = percentChange(current, previous);
  if (change === null) return null;
  const tone =
    change === 0
      ? "bg-muted text-foreground"
      : change > 0 !== lowerIsBetter
        ? GOOD
        : BAD;

  return (
    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <Badge className={tone}>
        {change > 0 && "+"}
        {change}%
      </Badge>
      {note}
    </p>
  );
}

function Stat({
  icon,
  label,
  value,
  badge,
  href,
  linkLabel,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  badge?: ReactNode;
  href: string;
  linkLabel: string;
}) {
  return (
    <Card className={cn(CARD, "col-span-12 px-6 sm:col-span-4")}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p>{label}</p>
          <p className="flex flex-wrap items-center gap-2 text-2xl font-semibold">
            {value}
            {badge}
          </p>
        </div>
        <IconBox icon={icon} />
      </div>
      <Link
        href={href}
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "w-fit",
        )}
      >
        {linkLabel}
        <ArrowRight />
      </Link>
    </Card>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <p className="grid min-h-40 flex-1 place-items-center p-4 text-center text-muted-foreground">
      {children}
    </p>
  );
}
