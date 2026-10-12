import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/utils";
import { JOB_STATUS_LABELS, QUOTATION_STATUS_LABELS } from "@/lib/labels";
import { AuditFilters } from "@/components/audit/AuditFilters";
import type { JobStatus, Prisma, QuotationStatus } from "@/generated/prisma/client";

const ACTION_LABELS: Record<string, string> = {
  "user.login": "Signed in",
  "site.create": "Created site",
  "site.update": "Edited site",
  "site.delete": "Deleted site",
  "site.jobStatus.change": "Changed job status",
  "site.quotationStatus.change": "Changed quotation status",
  "bom.create": "Added BOM item",
  "bom.update": "Edited BOM item",
  "bom.delete": "Removed BOM item",
  "task.create": "Added task",
  "task.done": "Updated task",
  "task.delete": "Removed task",
  "photo.upload": "Uploaded photo",
  "photo.delete": "Deleted photo",
  "document.upload": "Uploaded document",
  "document.delete": "Deleted document",
  "voiceNote.upload": "Recorded voice note",
  "voiceNote.delete": "Deleted voice note",
  "expense.create": "Added expense",
  "expense.delete": "Deleted expense",
  "user.create": "Added team member",
  "user.delete": "Removed team member",
};

// Filter groups shown in the "Activity" dropdown, keyed by action prefix
const ACTION_GROUPS: Record<string, string> = {
  "user.login": "Sign-ins",
  "site.": "Sites",
  "bom.": "BOM",
  "task.": "Tasks",
  "photo.|document.|voiceNote.": "Photos, documents & voice notes",
  "expense.": "Expenses",
  "user.create|user.delete": "Team changes",
};

const FIELD_LABELS: Record<string, string> = {
  engineer: "telecom location",
  microbusinessManager: "microbusiness manager",
  customerName: "customer name",
  contactNumber: "contact number",
  poNumber: "PO",
  invoiceNumber: "invoice",
  uatStatus: "UAT",
  emailToMb: "email to MB",
  customerRequirement: "customer requirement",
  jobStatusNote: "job status note",
  quotationNote: "quotation note",
  solutionDetails: "solution details",
};

const TONE: Record<string, "neutral" | "brand" | "success" | "warning" | "danger"> = {
  login: "neutral",
  create: "success",
  upload: "success",
  update: "brand",
  done: "brand",
  change: "brand",
  delete: "danger",
};

function toneFor(action: string) {
  return TONE[action.split(".").pop() ?? ""] ?? "neutral";
}

function describeMetadata(action: string, metadata: unknown) {
  if (!metadata || typeof metadata !== "object") return null;
  const m = metadata as Record<string, unknown>;

  if (action === "site.jobStatus.change" && m.from && m.to) {
    return `${JOB_STATUS_LABELS[m.from as JobStatus] ?? m.from} → ${JOB_STATUS_LABELS[m.to as JobStatus] ?? m.to}`;
  }
  if (action === "site.quotationStatus.change" && m.from && m.to) {
    return `${QUOTATION_STATUS_LABELS[m.from as QuotationStatus] ?? m.from} → ${QUOTATION_STATUS_LABELS[m.to as QuotationStatus] ?? m.to}`;
  }
  if (Array.isArray(m.fields)) {
    return `Changed ${m.fields.map((f) => FIELD_LABELS[f as string] ?? f).join(", ")}`;
  }
  if (typeof m.detail === "string") return m.detail;
  if (typeof m.email === "string") return m.email;
  return null;
}

/** The site an entry is about, from entityId for Site entries or metadata otherwise. */
function siteIdOf(entry: { entityType: string; entityId: string; metadata: unknown }) {
  const m = (entry.metadata ?? {}) as Record<string, unknown>;
  if (typeof m.siteId === "string") return m.siteId;
  return entry.entityType === "Site" ? entry.entityId : null;
}

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const userFilter = typeof sp.user === "string" ? sp.user : "";
  const groupFilter = typeof sp.activity === "string" ? sp.activity : "";

  const where: Prisma.AuditLogWhereInput = { branchId: admin.branchId };
  if (userFilter) where.userId = userFilter;
  if (groupFilter && ACTION_GROUPS[groupFilter]) {
    where.OR = groupFilter.split("|").map((prefix) =>
      prefix.endsWith(".") ? { action: { startsWith: prefix } } : { action: prefix }
    );
  }

  const [entries, users] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 300,
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.user.findMany({
      where: { branchId: admin.branchId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Resolve site names in one query; deleted sites fall back to the logged name
  const siteIds = [...new Set(entries.map(siteIdOf).filter((id): id is string => !!id))];
  const sites = await prisma.site.findMany({
    where: { id: { in: siteIds }, branchId: admin.branchId },
    select: { id: true, customerName: true },
  });
  const siteNames = new Map(sites.map((s) => [s.id, s.customerName]));

  const rows = entries.map((entry) => {
    const siteId = siteIdOf(entry);
    const loggedName = (entry.metadata as Record<string, unknown> | null)?.customerName;
    return {
      ...entry,
      who: entry.user?.name ?? entry.user?.email ?? "Unknown",
      label: ACTION_LABELS[entry.action] ?? entry.action,
      details: describeMetadata(entry.action, entry.metadata),
      siteId: siteId && siteNames.has(siteId) ? siteId : null,
      siteName: (siteId && siteNames.get(siteId)) ?? (typeof loggedName === "string" ? loggedName : null),
    };
  });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-foreground">Audit Log</h1>
        <Link href="/team" className="text-sm font-medium text-brand-700 hover:underline">
          Back to Team
        </Link>
      </div>

      <AuditFilters
        users={users}
        groups={Object.entries(ACTION_GROUPS).map(([value, label]) => ({ value, label }))}
        user={userFilter}
        activity={groupFilter}
      />

      <p className="mb-3 text-xs text-muted">
        Showing {rows.length === 300 ? "the latest 300" : rows.length} entr{rows.length === 1 ? "y" : "ies"}
      </p>

      {rows.length === 0 ? (
        <Card className="px-4 py-10 text-center text-sm text-muted">No activity recorded yet.</Card>
      ) : (
        <>
          {/* Mobile: card list */}
          <div className="grid gap-2 sm:hidden">
            {rows.map((r) => (
              <Card key={r.id} className="p-3">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <span className="font-medium text-foreground">{r.who}</span>
                  <Badge tone={toneFor(r.action)}>{r.label}</Badge>
                </div>
                {r.siteName && (
                  <div className="text-sm">
                    {r.siteId ? (
                      <Link href={`/sites/${r.siteId}`} className="text-brand-600 hover:underline">
                        {r.siteName}
                      </Link>
                    ) : (
                      <span className="text-foreground">{r.siteName}</span>
                    )}
                  </div>
                )}
                {r.details && <div className="text-sm break-words text-muted">{r.details}</div>}
                <div className="mt-1 text-xs text-muted">{formatDateTime(r.createdAt)}</div>
              </Card>
            ))}
          </div>

          {/* Desktop: table */}
          <Card className="hidden overflow-hidden sm:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-black/[.02] text-xs uppercase text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">When</th>
                    <th className="px-4 py-3 font-medium">Who</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Site</th>
                    <th className="px-4 py-3 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-black/[.02]">
                      <td className="px-4 py-3 whitespace-nowrap text-muted">
                        {formatDateTime(r.createdAt)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-foreground">{r.who}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge tone={toneFor(r.action)}>{r.label}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        {r.siteId ? (
                          <Link href={`/sites/${r.siteId}`} className="text-brand-600 hover:underline">
                            {r.siteName}
                          </Link>
                        ) : (
                          <span className="text-muted">{r.siteName ?? "—"}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted">{r.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
