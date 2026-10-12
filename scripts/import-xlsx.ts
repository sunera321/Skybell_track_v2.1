import "dotenv/config";
import path from "node:path";
import ExcelJS from "exceljs";
import { prisma } from "../src/lib/prisma";
import type { JobStatus, QuotationStatus } from "../src/generated/prisma/client";

const SOURCE_FILE = path.join(
  process.cwd(),
  "data/seed/Telecom Site Inspection details.xlsx"
);

const BOM_SHEET = "Site Inspection details";
const EXPENSE_SHEET = "Traveling Expenses";

function valueText(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return String(v);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((t) => t.text).join("").trim();
    // Hyperlink cells — the display text may itself be rich text
    if ("hyperlink" in v) return valueText(v.text as ExcelJS.CellValue);
    if ("formula" in v || "sharedFormula" in v) {
      return valueText((v as { result?: ExcelJS.CellValue }).result ?? null);
    }
    if ("error" in v) return "";
  }
  return String(v).trim();
}

function cellText(ws: ExcelJS.Worksheet, col: number, row: number): string {
  return valueText(ws.getRow(row).getCell(col).value);
}

function formatPhone(raw: string): string | null {
  if (!raw) return null;
  // Plain 9-digit number lost its leading 0 when Excel stored it numerically
  if (/^\d{9}$/.test(raw)) return `0${raw}`;
  return raw;
}

// The sheets spell the same person several ways ("Ms.Silshara", "Ms. Silshara")
function normalizeEngineer(raw: string): string {
  return raw.replace(/^(Mr|Ms|Mrs)\.\s*/i, (_, t) => `${t}. `).trim();
}

// The client's sheets split solutions by person; the app keeps one field.
// When one text already contains the other, keep the longer one.
function mergeSolutions(a: string, b: string): string {
  if (!a) return b;
  if (!b || a.includes(b)) return a;
  if (b.includes(a)) return b;
  return `${a}\n\n${b}`;
}

function guessJobStatus(raw: string): JobStatus {
  const s = raw.toLowerCase();
  if (!s) return "PENDING";
  // Order matters: "Site Visited (14Aug2026) Cancelled" is a cancellation
  if (s.includes("cancel") || s.includes("no need")) return "CANCELLED";
  if (s.includes("postpon")) return "POSTPONED";
  if (s.includes("revisit")) return "REVISIT_REQUIRED";
  if (s.includes("complet") || s.includes("install") || s === "done") return "COMPLETED";
  if (s.includes("visit") || s.includes("visted")) return "SITE_VISITED";
  return "PENDING";
}

function guessQuotationStatus(raw: string): QuotationStatus {
  const s = raw.toLowerCase();
  if (s.includes("approved")) return "APPROVED";
  if (s.includes("reject")) return "REJECTED";
  if (s.includes("sent")) return "SENT";
  return "NOT_SENT";
}

// ---------------------------------------------------------------------------
// Site sheets (one per telecom location / engineer)
// ---------------------------------------------------------------------------

interface ImportedSite {
  id: string;
  customerName: string;
  text: string; // scope + solution details, used to match BOM blocks
}

/** Maps a header row to column numbers; a repeated heading gets a "#2" suffix. */
function readHeaders(ws: ExcelJS.Worksheet, row: number): Map<string, number> {
  const headers = new Map<string, number>();
  ws.getRow(row).eachCell((cell, col) => {
    const name = valueText(cell.value).toLowerCase().replace(/\s+/g, " ").trim();
    if (!name) return;
    headers.set(headers.has(name) ? `${name}#2` : name, col);
  });
  return headers;
}

function findHeaderRow(ws: ExcelJS.Worksheet): number | null {
  for (let r = 1; r <= Math.min(ws.rowCount, 10); r++) {
    if (cellText(ws, 1, r).toLowerCase() === "telecom location") return r;
  }
  return null;
}

async function importSiteSheet(ws: ExcelJS.Worksheet, adminUserId: string, branchId: string) {
  const created: ImportedSite[] = [];
  const skipped: string[] = [];
  const headerRow = findHeaderRow(ws);
  if (!headerRow) {
    skipped.push(`no "Telecom Location" header row found`);
    return { created, skipped };
  }

  const headers = readHeaders(ws, headerRow);
  const get = (row: number, name: string) => {
    const col = headers.get(name);
    return col ? cellText(ws, col, row) : "";
  };

  let lastEngineer = "";
  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const customerName = get(r, "customer name");
    const location = get(r, "location");
    const contact = get(r, "contact number");
    const scope = get(r, "scope");
    const solution = mergeSolutions(
      get(r, "solution details-lochana") || get(r, "solution details"),
      get(r, "solution details-buddika")
    );
    const quotationRaw = get(r, "quotation status");
    const engineerRaw = get(r, "telecom location");

    if (engineerRaw) lastEngineer = normalizeEngineer(engineerRaw);

    const identifying = [customerName, location, contact, scope, solution];
    if (identifying.every((v) => !v)) {
      const leftover = [quotationRaw, get(r, "job status"), get(r, "po")].filter(Boolean);
      if (leftover.length) skipped.push(`row ${r}: only "${leftover.join(", ")}" — no customer details`);
      continue;
    }

    // Silshara's sheet has a second "Job Status" column holding the latest status
    const jobStatusRaw = get(r, "job status");
    const latestStatusRaw = get(r, "job status#2");
    const statusNote = [jobStatusRaw, latestStatusRaw].filter(Boolean).join(" → ");

    const quotationKnown = ["", "sent", "not sent"].includes(quotationRaw.toLowerCase());

    const site = await prisma.site.create({
      data: {
        engineer: lastEngineer || ws.name,
        microbusinessManager: "Unassigned",
        customerName: customerName || "(unnamed customer)",
        address: location,
        contactNumber: formatPhone(contact),
        scope: scope || null,
        jobStatus: guessJobStatus(latestStatusRaw || jobStatusRaw),
        jobStatusNote: statusNote || null,
        quotationStatus: guessQuotationStatus(quotationRaw),
        quotationNote: quotationKnown ? null : quotationRaw,
        solutionDetails: solution || null,
        poNumber: get(r, "po") || null,
        invoiceNumber: get(r, "invoice") || null,
        uatStatus: get(r, "uat") || null,
        emailToMb: get(r, "email to mb") || null,
        createdById: adminUserId,
        branchId,
      },
    });

    created.push({
      id: site.id,
      customerName: site.customerName,
      text: [scope, solution].join(" "),
    });
  }

  return { created, skipped };
}

// ---------------------------------------------------------------------------
// BOM sheet — side-by-side blocks, one per site, titled by a merged row 1
// ---------------------------------------------------------------------------

interface RawBomRow {
  section: string | null;
  category: string;
  item: string;
  quantity: string;
}

interface BomBlock {
  title: string;
  cols: number[];
}

/** Each run of adjacent row-1 cells with the same text is one block. */
function findBomBlocks(ws: ExcelJS.Worksheet): BomBlock[] {
  const blocks: BomBlock[] = [];
  for (let c = 1; c <= ws.columnCount; c++) {
    const title = cellText(ws, c, 1);
    if (!title) continue;
    const last = blocks[blocks.length - 1];
    if (last && last.title === title && last.cols[last.cols.length - 1] === c - 1) {
      last.cols.push(c);
    } else {
      blocks.push({ title, cols: [c] });
    }
  }
  return blocks;
}

function parseBomBlock(ws: ExcelJS.Worksheet, block: BomBlock): RawBomRow[] {
  const rows: RawBomRow[] = [];
  let headings: string[] = [];
  let layout: string[] = [];
  let section: string | null = null;
  let lastCategory = "General";

  for (let r = 2; r <= ws.rowCount; r++) {
    const vals = block.cols.map((c) => cellText(ws, c, r));
    if (vals.every((v) => !v)) continue;

    // A merged row spanning the whole block reads the same in every column:
    // either a section heading (e.g. "PEO TV") or a free-text note.
    if (vals.length > 1 && vals.every((v) => v && v === vals[0])) {
      if (vals[0].startsWith("*")) {
        rows.push({
          section,
          category: "Note",
          item: vals[0].replace(/^\*+\s*(Note:\s*)?/i, "").replace(/\*+$/, "").trim(),
          quantity: "-",
        });
      } else {
        section = vals[0];
      }
      continue;
    }

    const first = vals[0].toLowerCase();
    if (first === "category" || first === "item") {
      headings = vals;
      layout = vals.map((v) => v.toLowerCase());
      continue;
    }

    const catIdx = layout.indexOf("category");
    const itemIdx = layout.indexOf("item");
    const qtyIdx = layout.indexOf("quantity");
    const item = vals[itemIdx >= 0 ? itemIdx : 0];

    if (catIdx >= 0 && vals[catIdx]) lastCategory = vals[catIdx];
    if (!item) continue;

    if (qtyIdx >= 0 || layout.length === 0) {
      rows.push({
        section,
        category: catIdx >= 0 ? lastCategory : "General",
        item,
        quantity: vals[qtyIdx >= 0 ? qtyIdx : vals.length - 1] || "-",
      });
    } else {
      // Option-comparison layout: Item | Wired PABX | Wireless IP PABX.
      // "Not Required" is kept — it records that an option doesn't need the item.
      headings.forEach((option, i) => {
        if (i === itemIdx || !vals[i]) return;
        rows.push({ section: option, category: "General", item, quantity: vals[i] });
      });
    }
  }
  return rows;
}

const words = (s: string) =>
  new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2));

/** Matches a block title to a site; ties are broken by overlap with the site's scope/solution. */
function findSite(sites: ImportedSite[], title: string, rows: RawBomRow[]) {
  const needle = title.toLowerCase();
  const matches = sites.filter((s) => {
    const name = s.customerName.toLowerCase();
    return name.includes(needle) || needle.includes(name);
  });
  if (matches.length <= 1) return matches[0];

  const bomWords = words(rows.map((r) => r.item).join(" "));
  const score = (s: ImportedSite) => [...words(s.text)].filter((w) => bomWords.has(w)).length;
  return matches.reduce((best, s) => (score(s) > score(best) ? s : best));
}

async function importBomSheet(ws: ExcelJS.Worksheet, sites: ImportedSite[]) {
  let itemsCreated = 0;
  const unmatched: string[] = [];

  for (const block of findBomBlocks(ws)) {
    const rows = parseBomBlock(ws, block);
    const site = findSite(sites, block.title, rows);
    if (!site) {
      unmatched.push(block.title);
      continue;
    }
    // Sequential so createdAt preserves the sheet's row order
    for (const row of rows) {
      await prisma.bomItem.create({
        data: { siteId: site.id, ...row },
      });
      itemsCreated++;
    }
    console.log(`  BOM "${block.title}" → ${site.customerName}: ${rows.length} items`);
  }

  return { itemsCreated, unmatched };
}

// ---------------------------------------------------------------------------
// Traveling Expenses — side-by-side PickMe / Public transport / Food tables
// ---------------------------------------------------------------------------

function parseDate(raw: ExcelJS.CellValue): Date | null {
  if (raw instanceof Date) return raw;
  const text = valueText(raw);
  const d = new Date(text);
  return text && !Number.isNaN(d.getTime()) ? d : null;
}

async function importExpenseSheet(ws: ExcelJS.Worksheet, branchId: string) {
  let created = 0;
  const skipped: string[] = [];

  for (const block of findBomBlocks(ws)) {
    const type = block.title;
    const col = new Map<string, number>();
    for (const c of block.cols) col.set(cellText(ws, c, 2).toLowerCase(), c);
    const get = (r: number, name: string) => (col.has(name) ? cellText(ws, col.get(name)!, r) : "");

    for (let r = 3; r <= ws.rowCount; r++) {
      const dateCol = col.get("date");
      const amountRaw = get(r, "paid amount (lkr)");
      const rawDate = dateCol ? ws.getRow(r).getCell(dateCol).value : null;
      if (!amountRaw && !rawDate) continue;

      const date = parseDate(rawDate);
      const amount = Number(amountRaw);
      if (!date || !Number.isFinite(amount)) {
        skipped.push(`${type} row ${r}: date "${valueText(rawDate)}", amount "${amountRaw}"`);
        continue;
      }

      const from = get(r, "pickup location") || get(r, "in location");
      const to = get(r, "drop-off location") || get(r, "out location");
      const mode = get(r, "mode");
      const route = from || to ? `${from} → ${to}` : "";

      await prisma.travelExpense.create({
        data: {
          type,
          date,
          amount,
          branchId,
          tripId: get(r, "trip id") || null,
          transportMode: mode || null,
          fromLocation: from || null,
          toLocation: to || null,
          purpose: [mode || type, route].filter(Boolean).join(": "),
        },
      });
      created++;
    }
  }

  return { created, skipped };
}

// ---------------------------------------------------------------------------

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@skybell.lk").toLowerCase().trim();
  const admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!admin) {
    console.error(
      `No admin user found for ${adminEmail}. Run "npm run seed:admin" first.`
    );
    process.exit(1);
  }

  const [existingSiteCount, existingExpenseCount] = await Promise.all([
    // Data is imported into the admin's branch
    prisma.site.count({ where: { branchId: admin.branchId } }),
    prisma.travelExpense.count({ where: { branchId: admin.branchId } }),
  ]);
  if (existingSiteCount > 0 || existingExpenseCount > 0) {
    console.log(
      `Database already has ${existingSiteCount} site(s) and ${existingExpenseCount} expense(s). Skipping import to avoid duplicates.`
    );
    console.log("If you want to re-import, clear the Site and TravelExpense tables first.");
    return;
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(SOURCE_FILE);

  const allSites: ImportedSite[] = [];
  const warnings: string[] = [];

  // Every tab other than the BOM and expenses tabs is a site list
  for (const ws of workbook.worksheets) {
    if (ws.name === BOM_SHEET || ws.name === EXPENSE_SHEET) continue;
    const { created, skipped } = await importSiteSheet(ws, admin.id, admin.branchId);
    console.log(`Imported ${created.length} sites from "${ws.name}"`);
    allSites.push(...created);
    warnings.push(...skipped.map((s) => `"${ws.name}" ${s}`));
  }

  const bomSheet = workbook.getWorksheet(BOM_SHEET);
  let bomSummary = { itemsCreated: 0, unmatched: [] as string[] };
  if (bomSheet) bomSummary = await importBomSheet(bomSheet, allSites);

  const expenseSheet = workbook.getWorksheet(EXPENSE_SHEET);
  let expenseSummary = { created: 0, skipped: [] as string[] };
  if (expenseSheet) expenseSummary = await importExpenseSheet(expenseSheet, admin.branchId);
  warnings.push(...expenseSummary.skipped.map((s) => `"${EXPENSE_SHEET}" ${s}`));

  console.log("\n--- Import summary ---");
  console.log(`Sites created: ${allSites.length}`);
  console.log(`BOM line items created: ${bomSummary.itemsCreated}`);
  console.log(`Travel expenses created: ${expenseSummary.created}`);
  if (bomSummary.unmatched.length) {
    console.log(
      `BOM blocks that could not be matched to a site (add manually via the UI): ${bomSummary.unmatched.join(", ")}`
    );
  }
  if (warnings.length) {
    console.log("\nRows not imported:");
    for (const w of warnings) console.log(`  - ${w}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
