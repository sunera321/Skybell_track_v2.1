// One-off: copies everything in the local uploads folder to Supabase Storage,
// keeping the same paths, so files uploaded before moving to Supabase still open.
// Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run storage:push
import "dotenv/config";
import path from "node:path";
import { readdir, readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { mimeTypeFor } from "../src/lib/storage";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "uploads";
const root = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "./uploads");

async function* walk(dir: string): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

async function main() {
  if (!url || !key) {
    console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
    process.exit(1);
  }
  const client = createClient(url, key, { auth: { persistSession: false } });
  let uploaded = 0;
  let failed = 0;
  for await (const file of walk(root)) {
    const objectKey = path.relative(root, file).split(path.sep).join("/");
    const { error } = await client.storage
      .from(bucket)
      .upload(objectKey, await readFile(file), { contentType: mimeTypeFor(file), upsert: true });
    if (error) {
      failed++;
      console.error(`  ✗ ${objectKey}: ${error.message}`);
    } else {
      uploaded++;
      console.log(`  ✓ ${objectKey}`);
    }
  }
  console.log(`\nUploaded ${uploaded} file(s) to bucket "${bucket}"${failed ? `, ${failed} failed` : ""}.`);
  if (failed) process.exit(1);
}

main();
