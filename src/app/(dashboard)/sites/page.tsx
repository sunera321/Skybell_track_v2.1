import Link from "next/link";
import { Plus, Download, MapPin, Image as ImageIcon, FileText, Mic } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { SiteFilters } from "@/components/sites/SiteFilters";
import { Pagination, pageFromParams } from "@/components/ui/Pagination";
import { JOB_STATUS_LABELS, JOB_STATUS_TONE, QUOTATION_STATUS_LABELS, QUOTATION_STATUS_TONE } from "@/lib/labels";
import { formatDate } from "@/lib/utils";
import type { Prisma } from "@/generated/prisma/client";

// Rendering every site at once made this page ~1 MB; 25 keeps it light on phones
const PAGE_SIZE = 25;

export default async function SitesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await requireUser();
  const branch = { branchId: user.branchId };
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const engineer = typeof sp.engineer === "string" ? sp.engineer : "";
  const microbusinessManager =
    typeof sp.microbusinessManager === "string" ? sp.microbusinessManager : "";
  const jobStatus = typeof sp.jobStatus === "string" ? sp.jobStatus : "";
  const quotationStatus = typeof sp.quotationStatus === "string" ? sp.quotationStatus : "";

  const where: Prisma.SiteWhereInput = { ...branch };
  if (q) {
    where.OR = [
      { customerName: { contains: q, mode: "insensitive" } },
      { address: { contains: q, mode: "insensitive" } },
      { scope: { contains: q, mode: "insensitive" } },
      { contactNumber: { contains: q, mode: "insensitive" } },
    ];
  }
  if (engineer) where.engineer = engineer;
  if (microbusinessManager) where.microbusinessManager = microbusinessManager;
  if (jobStatus) where.jobStatus = jobStatus as Prisma.EnumJobStatusFilter["equals"];
  if (quotationStatus)
    where.quotationStatus = quotationStatus as Prisma.EnumQuotationStatusFilter["equals"];

  const [totalSites, engineerRows, managerRows] = await Promise.all([
    prisma.site.count({ where }),
    prisma.site.findMany({
      where: branch,
      distinct: ["engineer"],
      select: { engineer: true },
      orderBy: { engineer: "asc" },
    }),
    prisma.site.findMany({
      where: branch,
      distinct: ["microbusinessManager"],
      select: { microbusinessManager: true },
      orderBy: { microbusinessManager: "asc" },
    }),
  ]);
  const { page, totalPages, skip } = pageFromParams(sp.page, totalSites, PAGE_SIZE);

  const sites = await prisma.site.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    skip,
    take: PAGE_SIZE,
    include: {
      _count: { select: { bomItems: true, photos: true, documents: true, voiceNotes: true } },
    },
  });
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-foreground">Sites</h1>
        <div className="flex gap-2">
          <LinkButton href="/api/export" variant="secondary" size="sm">
            <Download size={16} />
            Export
          </LinkButton>
          <LinkButton href="/sites/new" size="sm">
            <Plus size={16} />
            New site
          </LinkButton>
        </div>
      </div>

      <SiteFilters
        engineers={engineerRows.map((e) => e.engineer)}
        managers={managerRows.map((m) => m.microbusinessManager)}
      />

      {sites.length === 0 ? (
        <Card className="px-4 py-10 text-center text-sm text-muted">
          No sites match these filters.
        </Card>
      ) : (
        <>
          {/* Mobile: card list */}
          <div className="grid grid-cols-1 gap-3 sm:hidden">
            {sites.map((site) => (
              <Link
                key={site.id}
                href={`/sites/${site.id}`}
                className="block min-w-0 rounded-xl border border-border bg-surface p-4 active:bg-black/[.02]"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">{site.customerName}</div>
                    <div className="truncate text-xs text-muted">{site.address}</div>
                  </div>
                  {site.lat != null && (
                    <MapPin size={16} className="shrink-0 text-brand-600" />
                  )}
                </div>

                <div className="mb-3 flex flex-wrap gap-1.5">
                  <Badge tone={JOB_STATUS_TONE[site.jobStatus]}>
                    {JOB_STATUS_LABELS[site.jobStatus]}
                  </Badge>
                  <Badge tone={QUOTATION_STATUS_TONE[site.quotationStatus]}>
                    {QUOTATION_STATUS_LABELS[site.quotationStatus]}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span>{site.engineer}</span>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <FileText size={13} /> {site._count.bomItems}
                    </span>
                    <span className="flex items-center gap-1">
                      <ImageIcon size={13} /> {site._count.photos}
                    </span>
                    <span className="flex items-center gap-1">
                      <Mic size={13} /> {site._count.voiceNotes}
                    </span>
                  </div>
                </div>
                <div className="mt-2 text-xs text-muted">Updated {formatDate(site.updatedAt)}</div>
              </Link>
            ))}
          </div>

          {/* Desktop: table */}
          <Card className="hidden overflow-hidden sm:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-black/[.02] text-xs uppercase text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Telecom location</th>
                    <th className="px-4 py-3 font-medium">Contact</th>
                    <th className="px-4 py-3 font-medium">Scope</th>
                    <th className="px-4 py-3 font-medium">Job status</th>
                    <th className="px-4 py-3 font-medium">Quotation</th>
                    <th className="px-4 py-3 font-medium">Attachments</th>
                    <th className="px-4 py-3 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sites.map((site) => (
                    <tr key={site.id} className="hover:bg-black/[.02]">
                      <td className="px-4 py-3">
                        <Link href={`/sites/${site.id}`} className="font-medium text-foreground hover:text-brand-600">
                          {site.customerName}
                        </Link>
                        <div className="max-w-xs truncate text-xs text-muted">{site.address}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted">{site.engineer}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted">
                        {site.contactNumber ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-muted">
                        <div className="max-w-[14rem] truncate" title={site.scope ?? undefined}>
                          {site.scope ?? "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={JOB_STATUS_TONE[site.jobStatus]}>
                          {JOB_STATUS_LABELS[site.jobStatus]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={QUOTATION_STATUS_TONE[site.quotationStatus]}>
                          {QUOTATION_STATUS_LABELS[site.quotationStatus]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 text-xs text-muted">
                          <span className="flex items-center gap-1">
                            <FileText size={13} /> {site._count.bomItems}
                          </span>
                          <span className="flex items-center gap-1">
                            <ImageIcon size={13} /> {site._count.photos}
                          </span>
                          <span className="flex items-center gap-1">
                            <Mic size={13} /> {site._count.voiceNotes}
                          </span>
                          {site.lat != null && (
                            <span className="flex items-center gap-1 text-brand-600">
                              <MapPin size={13} />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted">
                        {formatDate(site.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Pagination
            basePath="/sites"
            params={sp}
            page={page}
            totalPages={totalPages}
            totalItems={totalSites}
            pageSize={PAGE_SIZE}
          />
        </>
      )}
    </div>
  );
}
