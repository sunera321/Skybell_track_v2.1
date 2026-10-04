import path from "node:path";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink, rm, readFile } from "node:fs/promises";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { UploadKind } from "./file-url";

export type { UploadKind } from "./file-url";
export { fileUrl } from "./file-url";

// Uploads live in Supabase Storage when SUPABASE_URL is set (required on
// Netlify, whose functions have no persistent disk), otherwise on local disk.
// Both backends use the same keys: "<siteId>/<kind>/<file>" and
// "expenses/<expenseId>/<file>".

const SITE_KINDS: UploadKind[] = ["photos", "documents", "voice-notes"];

let supabase: SupabaseClient | null | undefined;

function supabaseClient(): SupabaseClient | null {
  if (supabase === undefined) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    supabase = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  }
  return supabase;
}

function bucket() {
  return process.env.SUPABASE_STORAGE_BUCKET ?? "uploads";
}

function uploadsRoot() {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "./uploads");
}

function newFilename(file: File) {
  return `${randomUUID()}${path.extname(file.name) || ""}`;
}

async function putObject(key: string, file: File) {
  const data = Buffer.from(await file.arrayBuffer());
  const client = supabaseClient();
  if (client) {
    const { error } = await client.storage
      .from(bucket())
      .upload(key, data, { contentType: mimeTypeFor(key), upsert: false });
    if (error) throw new Error(`Supabase upload failed for ${key}: ${error.message}`);
    return;
  }
  const filePath = path.join(uploadsRoot(), key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, data);
}

async function getObject(key: string): Promise<Buffer> {
  const client = supabaseClient();
  if (client) {
    const { data, error } = await client.storage.from(bucket()).download(key);
    if (error || !data) throw new Error(`Supabase download failed for ${key}: ${error?.message}`);
    return Buffer.from(await data.arrayBuffer());
  }
  return readFile(path.join(uploadsRoot(), key));
}

async function removeObjects(keys: string[]) {
  if (keys.length === 0) return;
  const client = supabaseClient();
  if (client) {
    await client.storage.from(bucket()).remove(keys);
    return;
  }
  await Promise.all(keys.map((k) => unlink(path.join(uploadsRoot(), k)).catch(() => null)));
}

/** Removes everything under a folder prefix (Supabase lists one level at a time). */
async function removeFolder(prefix: string, subfolders: string[] = []) {
  const client = supabaseClient();
  if (!client) {
    await rm(path.join(uploadsRoot(), prefix), { recursive: true, force: true }).catch(() => null);
    return;
  }
  for (const folder of [prefix, ...subfolders.map((s) => `${prefix}/${s}`)]) {
    const { data } = await client.storage.from(bucket()).list(folder, { limit: 1000 });
    await removeObjects((data ?? []).filter((f) => f.id).map((f) => `${folder}/${f.name}`));
  }
}

const siteKey = (siteId: string, kind: UploadKind, filename: string) =>
  `${siteId}/${kind}/${filename}`;
const expenseKey = (expenseId: string, filename: string) => `expenses/${expenseId}/${filename}`;

export async function saveUploadedFile(
  siteId: string,
  kind: UploadKind,
  file: File
): Promise<{ filename: string; originalName: string }> {
  const filename = newFilename(file);
  await putObject(siteKey(siteId, kind, filename), file);
  return { filename, originalName: file.name || filename };
}

export async function readUploadedFile(siteId: string, kind: UploadKind, filename: string) {
  return getObject(siteKey(siteId, kind, filename));
}

export async function deleteUploadedFile(siteId: string, kind: UploadKind, filename: string) {
  await removeObjects([siteKey(siteId, kind, filename)]).catch(() => null);
}

/** Removes every uploaded file for a site. Call when the site itself is deleted. */
export async function deleteSiteUploads(siteId: string) {
  await removeFolder(siteId, SITE_KINDS).catch(() => null);
}

export async function saveExpenseReceipt(
  expenseId: string,
  file: File
): Promise<{ filename: string; originalName: string }> {
  const filename = newFilename(file);
  await putObject(expenseKey(expenseId, filename), file);
  return { filename, originalName: file.name || filename };
}

export async function readExpenseReceipt(expenseId: string, filename: string) {
  return getObject(expenseKey(expenseId, filename));
}

/** Removes every uploaded file for an expense. Call when the expense itself is deleted. */
export async function deleteExpenseUploads(expenseId: string) {
  await removeFolder(`expenses/${expenseId}`).catch(() => null);
}

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".heic": "image/heic",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".txt": "text/plain",
  ".webm": "audio/webm",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
};

export function mimeTypeFor(filename: string) {
  return MIME_TYPES[path.extname(filename).toLowerCase()] ?? "application/octet-stream";
}
