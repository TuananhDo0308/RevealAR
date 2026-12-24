import pg from "pg";

const url = process.env.DATABASE_URL;

if (!url || url.includes("[SENSITIVE]")) {
  console.log("[ensure-schema] Skipping (no DATABASE_URL in build environment).");
  process.exit(0);
}

const pool = new pg.Pool({
  connectionString: url,
  connectionTimeoutMillis: 8000,
});

try {
  await pool.query(
    "ALTER TABLE IF EXISTS targets ADD COLUMN IF NOT EXISTS target_design jsonb;",
  );
  console.log("[ensure-schema] Verified targets.target_design column.");
} catch (err) {
  console.warn(
    "[ensure-schema] Non-fatal schema check warning:",
    err instanceof Error ? err.message : String(err),
  );
} finally {
  await pool.end().catch(() => undefined);
}
