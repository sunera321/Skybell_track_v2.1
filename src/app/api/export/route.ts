import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { JOB_STATUS_LABELS, QUOTATION_STATUS_LABELS } from "@/lib/labels";
import type { Prisma } from "@/generated/prisma/client";

export const runtime = "nodejs";

type SiteWithBom = Prisma.SiteGetPayload<{ include: { bomItems: true } }>;

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFDCE6F7" },
};

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true };
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.alignment = { vertical: "middle", wrapText: true };
  });
}

// Excel sheet names: max 31 chars, none of \ / ? * [ ] :
function sheetName(raw: string, used: Set<string>): string {
  const base = raw.replace(/^(Mr|Ms|Mrs)\.\s*/i, "").replace(/[\\/?*[\]:]/g, "-").slice(0, 31) || "Sheet";
  let name = base;
  for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base.slice(0, 28)} ${n}`;
  used.add(name.toLowerCase());
  return name;
}

function jobStatusText(site: SiteWithBom): string {
  const label = JOB_STATUS_LABELS[site.jobStatus];
  const note = site.jobStatusNote?.trim();
  return note && note.toLowerCase() !== label.toLowerCase() ? `${label} (${note})` : label;
}

// Same columns as the client's per-engineer sheets
function addEngineerSheet(workbook: ExcelJS.Workbook, name: string, sites: SiteWithBom[]) {
  const sheet = workbook.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = [
    { header: "Telecom Location", key: "engineer", width: 20 },
    { header: "Customer Name", key: "customerName", width: 32 },
    { header: "Location", key: "address", width: 40 },
    { header: "Contact Number", key: "contactNumber", width: 22 },
    { header: "Scope", key: "scope", width: 32 },
    { header: "Job Status", key: "jobStatus", width: 26 },
    { header: "Solution Details", key: "solutionDetails", width: 60 },
    { header: "Quotation Status", key: "quotationStatus", width: 22 },
    { header: "PO", key: "poNumber", width: 24 },
    { header: "Invoice", key: "invoiceNumber", width: 16 },
    { header: "UAT", key: "uatStatus", width: 10 },
    { header: "EMAIL TO MB", key: "emailToMb", width: 12 },
  ];
  styleHeader(sheet.getRow(1));

  for (const site of sites) {
    const row = sheet.addRow({
      engineer: site.engineer,
      customerName: site.customerName,
      address: site.address,
      contactNumber: site.contactNumber ?? "",
      scope: site.scope ?? "",
      jobStatus: jobStatusText(site),
      solutionDetails: site.solutionDetails ?? "",
      quotationStatus: site.quotationNote
        ? `${QUOTATION_STATUS_LABELS[site.quotationStatus]} (${site.quotationNote})`
        : QUOTATION_STATUS_LABELS[site.quotationStatus],
      poNumber: site.poNumber ?? "",
      invoiceNumber: site.invoiceNumber ?? "",
      uatStatus: site.uatStatus ?? "",
      emailToMb: site.emailToMb ?? "",
    });
    row.alignment = { vertical: "top", wrapText: true };
  }
}

// One block per site, stacked vertically, mirroring the client's
// "Site Inspection details" sheet
function addBomSheet(workbook: ExcelJS.Workbook, sites: SiteWithBom[]) {
  const sheet = workbook.addWorksheet("Site Inspection details");
  sheet.columns = [{ width: 32 }, { width: 44 }, { width: 18 }];

  for (const site of sites.filter((s) => s.bomItems.length > 0)) {
    const title = sheet.addRow([site.customerName]);
    sheet.mergeCells(title.number, 1, title.number, 3);
    title.font = { bold: true, size: 13 };
    title.getCell(1).fill = HEADER_FILL;

    const sections = new Map<string, typeof site.bomItems>();
    for (const b of site.bomItems) {
      const key = b.section ?? "";
      if (!sections.has(key)) sections.set(key, []);
      sections.get(key)!.push(b);
    }

    for (const [section, items] of sections) {
      if (section) {
        const sectionRow = sheet.addRow([section]);
        sheet.mergeCells(sectionRow.number, 1, sectionRow.number, 3);
        sectionRow.font = { bold: true, italic: true };
      }
      styleHeader(sheet.addRow(["Category", "Item", "Quantity"]));
      for (const b of items) {
        sheet.addRow([b.category, b.item, b.quantity]).alignment = { vertical: "top", wrapText: true };
      }
    }
    sheet.addRow([]);
  }
}

type ExpenseRow = Prisma.TravelExpenseGetPayload<{
  include: { site: { select: { customerName: true } }; user: { select: { name: true } } };
}>;

// Side-by-side tables per expense type, like the client's "Traveling Expenses" sheet
const EXPENSE_LAYOUTS: { type: string; columns: [string, (e: ExpenseRow) => string | number][] }[] = [
  {
    type: "PickMe",
    columns: [
      ["Date", (e) => e.date.toISOString().slice(0, 10)],
      ["Trip ID", (e) => e.tripId ?? ""],
      ["Pickup Location", (e) => e.fromLocation ?? ""],
      ["Drop-off Location", (e) => e.toLocation ?? ""],
      ["Paid Amount (LKR)", (e) => e.amount],
    ],
  },
  {
    type: "Public transport",
    columns: [
      ["Date", (e) => e.date.toISOString().slice(0, 10)],
      ["Mode", (e) => e.transportMode ?? ""],
      ["In Location", (e) => e.fromLocation ?? ""],
      ["Out Location", (e) => e.toLocation ?? ""],
      ["Paid Amount (LKR)", (e) => e.amount],
    ],
  },
  {
    type: "Food",
    columns: [
      ["Date", (e) => e.date.toISOString().slice(0, 10)],
      ["Paid Amount (LKR)", (e) => e.amount],
    ],
  },
  {
    type: "Other",
    columns: [
      ["Date", (e) => e.date.toISOString().slice(0, 10)],
      ["Purpose", (e) => e.purpose],
      ["Site", (e) => e.site?.customerName ?? ""],
      ["Recorded by", (e) => e.user?.name ?? ""],
      ["Paid Amount (LKR)", (e) => e.amount],
    ],
  },
];

function addExpenseSheet(workbook: ExcelJS.Workbook, expenses: ExpenseRow[]) {
  const sheet = workbook.addWorksheet("Traveling Expenses", {
    views: [{ state: "frozen", ySplit: 2 }],
  });
  let startCol = 1;

  for (const layout of EXPENSE_LAYOUTS) {
    const rows = expenses.filter((e) => (e.type ?? "Other") === layout.type);
    // "Other" only appears when someone has logged one
    if (layout.type === "Other" && rows.length === 0) continue;

    const width = layout.columns.length;
    const lastCol = startCol + width - 1;
    sheet.mergeCells(1, startCol, 1, lastCol);
    const title = sheet.getCell(1, startCol);
    title.value = layout.type;
    title.font = { bold: true, size: 12 };
    title.alignment = { horizontal: "center" };
    title.fill = HEADER_FILL;

    layout.columns.forEach(([heading], i) => {
      const cell = sheet.getCell(2, startCol + i);
      cell.value = heading;
      cell.font = { bold: true };
      cell.fill = HEADER_FILL;
      sheet.getColumn(startCol + i).width = heading.includes("Location") || heading === "Purpose" ? 36 : 16;
    });

    rows.forEach((e, r) => {
      layout.columns.forEach(([heading, value], i) => {
        const cell = sheet.getCell(3 + r, startCol + i);
        cell.value = value(e);
        if (heading.startsWith("Paid Amount")) cell.numFmt = "#,##0.00";
      });
    });

    if (rows.length > 0) {
      const totalRow = 3 + rows.length;
      sheet.getCell(totalRow, lastCol - 1).value = "Total";
      sheet.getCell(totalRow, lastCol - 1).font = { bold: true };
      const total = sheet.getCell(totalRow, lastCol);
      total.value = Math.round(rows.reduce((sum, e) => sum + e.amount, 0) * 100) / 100;
      total.numFmt = "#,##0.00";
      total.font = { bold: true };
    }

    startCol = lastCol + 2; // one blank column between tables, as in the client's sheet
  }
}

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [sites, expenses] = await Promise.all([
    prisma.site.findMany({
      where: { branchId: user.branchId },
      orderBy: [{ engineer: "asc" }, { customerName: "asc" }],
      include: { bomItems: { orderBy: { createdAt: "asc" } } },
    }),
    prisma.travelExpense.findMany({
      // Staff only see their own expenses, as on the Expenses page
      where:
        user.role === "ADMIN"
          ? { branchId: user.branchId }
          : { branchId: user.branchId, userId: user.id },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      include: { site: { select: { customerName: true } }, user: { select: { name: true } } },
    }),
  ]);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Sites");

  sheet.columns = [
    { header: "Engineer", key: "engineer", width: 16 },
    { header: "Microbusiness Manager", key: "microbusinessManager", width: 20 },
    { header: "Customer Name", key: "customerName", width: 30 },
    { header: "Address", key: "address", width: 40 },
    { header: "Contact Number", key: "contactNumber", width: 20 },
    { header: "Scope", key: "scope", width: 30 },
    { header: "Job Status", key: "jobStatus", width: 18 },
    { header: "Job Status Note", key: "jobStatusNote", width: 30 },
    { header: "Quotation Status", key: "quotationStatus", width: 16 },
    { header: "Solution Details", key: "solutionDetails", width: 60 },
    { header: "BOM Items", key: "bomSummary", width: 60 },
    { header: "Updated", key: "updatedAt", width: 14 },
  ];
  sheet.getRow(1).font = { bold: true };

  for (const site of sites) {
    sheet.addRow({
      engineer: site.engineer,
      microbusinessManager: site.microbusinessManager,
      customerName: site.customerName,
      address: site.address,
      contactNumber: site.contactNumber ?? "",
      scope: site.scope ?? "",
      jobStatus: JOB_STATUS_LABELS[site.jobStatus],
      jobStatusNote: site.jobStatusNote ?? "",
      quotationStatus: QUOTATION_STATUS_LABELS[site.quotationStatus],
      solutionDetails: site.solutionDetails ?? "",
      bomSummary: site.bomItems
        .map((b) => `${b.section ? `${b.section} / ` : ""}${b.category}: ${b.item} x ${b.quantity}`)
        .join("; "),
      updatedAt: site.updatedAt.toISOString().slice(0, 10),
    });
  }

  // Client-format sheets: one per telecom location, then BOM and expenses
  const usedNames = new Set(["sites"]);
  const byEngineer = new Map<string, SiteWithBom[]>();
  for (const site of sites) {
    if (!byEngineer.has(site.engineer)) byEngineer.set(site.engineer, []);
    byEngineer.get(site.engineer)!.push(site);
  }
  for (const [engineer, engineerSites] of byEngineer) {
    addEngineerSheet(workbook, sheetName(engineer, usedNames), engineerSites);
  }

  addBomSheet(workbook, sites);

  addExpenseSheet(workbook, expenses);

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="skybell-sites-${new Date().toISOString().slice(0, 10)}.xlsx"`,
    },
  });
}
