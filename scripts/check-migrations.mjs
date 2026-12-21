import fs from "node:fs";
import path from "node:path";

const migrationsDir = path.join(process.cwd(), "prisma", "migrations");

const DESTRUCTIVE_PATTERNS = [
  { name: "DROP TABLE", regex: /\bDROP\s+TABLE\b/i },
  { name: "DROP COLUMN", regex: /\bDROP\s+COLUMN\b/i },
  { name: "DROP SCHEMA", regex: /\bDROP\s+SCHEMA\b/i },
  { name: "DROP TYPE", regex: /\bDROP\s+TYPE\b/i },
  { name: "TRUNCATE", regex: /\bTRUNCATE\b/i },
  { name: "DELETE FROM", regex: /\bDELETE\s+FROM\b/i },
];

if (!fs.existsSync(migrationsDir)) {
  console.log("[check-migrations] No migrations directory found. Skipping.");
  process.exit(0);
}

const entries = fs.readdirSync(migrationsDir, { withFileTypes: true });
let hasFailure = false;

for (const entry of entries) {
  if (!entry.isDirectory()) continue;
  const sqlPath = path.join(migrationsDir, entry.name, "migration.sql");
  if (!fs.existsSync(sqlPath)) continue;

  const raw = fs.readFileSync(sqlPath, "utf8");
  if (/--\s*SAFE_MIGRATION_APPROVED:/i.test(raw)) {
    console.log(`[check-migrations] Approved override in ${entry.name}`);
    continue;
  }

  // Strip SQL comments so documentation comments don't trigger false positives.
  const sqlWithoutComments = raw
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/--.*$/gm, "");

  for (const rule of DESTRUCTIVE_PATTERNS) {
    if (rule.regex.test(sqlWithoutComments)) {
      console.error(
        `[check-migrations] BLOCKED: ${entry.name}/migration.sql contains potentially destructive statement "${rule.name}".`
      );
      console.error(
        "  Use additive Expand-and-Contract migrations to avoid data loss, or add '-- SAFE_MIGRATION_APPROVED: <reason>' after taking a verified backup."
      );
      hasFailure = true;
    }
  }
}

if (hasFailure) {
  process.exit(1);
}

console.log("[check-migrations] All migrations passed zero-data-loss safety checks.");
