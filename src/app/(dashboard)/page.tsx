import Link from "next/link";
import { Building2, MapPin, Receipt, FileText, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MapView } from "@/components/map/MapView";
import { JOB_STATUS_LABELS, JOB_STATUS_TONE } from "@/lib/labels";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { requireUser } from "@/lib/session";

export default async function DashboardPage() {
  const user = await requireUser();

  const isAdmin = user.role === "ADMIN";
  const branch = { branchId: user.branchId };

  const [totalSites, byStatus, recentSites, locatedSites, expenseTotal, unassignedTotal, bomCount] =
    await Promise.all([
      prisma.site.count({ where: branch }),
      prisma.site.groupBy({ by: ["jobStatus"], where: branch, _count: { _all: true } }),
      prisma.site.findMany({
        where: branch,
        orderBy: { updatedAt: "desc" },
        take: 6,
        select: { id: true, customerName: true, engineer: true, jobStatus: true, updatedAt: true },
      }),
      prisma.site.findMany({
        where: { ...branch, lat: { not: null }, lng: { not: null } },
        select: { id: true, customerName: true, address: true, lat: true, lng: true },
      }),
      // Staff see their own spend; admins see everyone's
      prisma.travelExpense.aggregate({
        where: isAdmin ? branch : { ...branch, userId: user.id },
        _sum: { amount: true },
      }),
      // Expenses not yet assigned to anyone (e.g. imported from the client's sheet)
      prisma.travelExpense.aggregate({
        where: { ...branch, userId: null },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.bomItem.count({ where: { site: branch } }),
    ]);

  const statusMap = new Map<string, number>(
    byStatus.map((s) => [s.jobStatus, s._count._all])
  );
  const mappableSites = locatedSites.filter(
    (s): s is typeof s & { lat: number; lng: number } => s.lat != null && s.lng != null
  );

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-foreground">
        Welcome back, {user.name?.split(" ")[0] ?? "there"}
      </h1>
      <p className="mb-5 text-sm text-muted">Here&apos;s what&apos;s happening across {user.branchName} site visits.</p>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard icon={Building2} label="Total sites" value={totalSites} href="/sites" />
        <StatCard
          icon={MapPin}
          label="Site visited"
          value={statusMap.get("SITE_VISITED") ?? 0}
          href="/sites?jobStatus=SITE_VISITED"
        />
        <StatCard
          icon={Receipt}
          label={isAdmin ? "Travel expenses" : "My expenses"}
          value={formatCurrency(expenseTotal._sum.amount ?? 0)}
          href="/expenses"
        />
        <StatCard
          icon={Wallet}
          label={`Unassigned expenses (${unassignedTotal._count._all})`}
          value={formatCurrency(unassignedTotal._sum.amount ?? 0)}
          href={isAdmin ? "/expenses?assigned=none" : undefined}
        />
        <StatCard
          icon={FileText}
          label="BOM line items"
          value={bomCount}
          href="/sites"
          className="col-span-2 sm:col-span-1"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recently updated sites</CardTitle>
          </CardHeader>
          <CardBody className="p-0">
            <ul className="divide-y divide-border">
              {recentSites.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <Link href={`/sites/${s.id}`} className="text-sm font-medium text-foreground hover:text-brand-600">
                      {s.customerName}
                    </Link>
                    <p className="text-xs text-muted">
                      {s.engineer} · {formatDate(s.updatedAt)}
                    </p>
                  </div>
                  <Badge tone={JOB_STATUS_TONE[s.jobStatus]}>{JOB_STATUS_LABELS[s.jobStatus]}</Badge>
                </li>
              ))}
              {recentSites.length === 0 && (
                <li className="px-5 py-8 text-center text-sm text-muted">No sites yet.</li>
              )}
            </ul>
          </CardBody>
        </Card>

        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader>
            <CardTitle>Site map</CardTitle>
          </CardHeader>
          <MapView sites={mappableSites} height="320px" />
        </Card>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Job status breakdown</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {(Object.entries(JOB_STATUS_LABELS) as [keyof typeof JOB_STATUS_LABELS, string][]).map(
            ([key, label]) => {
              const count = statusMap.get(key) ?? 0;
              const pct = totalSites ? Math.round((count / totalSites) * 100) : 0;
              return (
                <Link
                  key={key}
                  href={`/sites?jobStatus=${key}`}
                  className="group rounded-xl focus-visible:outline-2 focus-visible:outline-brand-500"
                >
                  <Card className="h-full p-3 transition-colors group-hover:border-brand-500/40 group-active:bg-black/[.02]">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <p className="text-lg font-semibold text-foreground">{count}</p>
                      <span className="text-xs text-muted">{pct}%</span>
                    </div>
                    <p className="mb-2 text-xs text-muted">{label}</p>
                    <div className="h-1.5 overflow-hidden rounded-full bg-black/[.06]">
                      <div
                        className={cn("h-full rounded-full", STATUS_BAR[JOB_STATUS_TONE[key]])}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Card>
                </Link>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
}

const STATUS_BAR: Record<(typeof JOB_STATUS_TONE)[keyof typeof JOB_STATUS_TONE], string> = {
  neutral: "bg-muted",
  brand: "bg-brand-500",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

function StatCard({
  icon: Icon,
  label,
  value,
  href,
  className,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: number | string;
  href?: string;
  className?: string;
}) {
  const card = (
    <Card className={cn("h-full p-4", href && "transition-colors hover:border-brand-500/40")}>
      <Icon size={18} className="mb-2 text-brand-500" />
      <p className="text-lg font-semibold break-words text-foreground">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </Card>
  );
  // Informational cards (e.g. staff's view of unassigned expenses) aren't links
  return href ? (
    <Link href={href} className={className}>
      {card}
    </Link>
  ) : (
    <div className={className}>{card}</div>
  );
}
