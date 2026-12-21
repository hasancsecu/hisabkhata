import { spawnSync } from "node:child_process";
import path from "node:path";

const BASELINE_MIGRATION = "20261221000000_baseline_and_new_features";
const BASELINE_SQL = path.join(
  "prisma",
  "migrations",
  BASELINE_MIGRATION,
  "migration.sql"
);

function run(cmd, args, { capture = false } = {}) {
  return spawnSync(cmd, args, {
    stdio: capture ? "pipe" : "inherit",
    encoding: "utf8",
    shell: process.platform === "win32",
  });
}

// 1. Always enforce zero-data-loss static safety checks first.
const check = run("node", ["scripts/check-migrations.mjs"]);
if (check.status !== 0) {
  process.exit(check.status ?? 1);
}

// 2. Attempt standard versioned migration deploy.
const deploy = run("npx", ["prisma", "migrate", "deploy"], { capture: true });
if (deploy.stdout) process.stdout.write(deploy.stdout);
if (deploy.stderr) process.stderr.write(deploy.stderr);

if (deploy.status === 0) {
  console.log("[deploy-migrations] Migrations applied successfully.");
  process.exit(0);
}

const combinedOutput = `${deploy.stdout ?? ""}\n${deploy.stderr ?? ""}`;

// 3. One-time safe baseline transition for an existing DB previously synced via `db push` (P3005).
if (combinedOutput.includes("P3005")) {
  console.log(
    `[deploy-migrations] Existing non-empty database without migration history detected (P3005).`
  );
  console.log(
    `[deploy-migrations] Applying idempotent additive baseline ${BASELINE_MIGRATION} with zero data loss...`
  );

  const execRes = run("npx", [
    "prisma",
    "db",
    "execute",
    "--file",
    BASELINE_SQL,
    "--schema",
    "prisma/schema.prisma",
  ]);
  if (execRes.status !== 0) {
    console.error("[deploy-migrations] Failed to execute idempotent baseline SQL.");
    process.exit(execRes.status ?? 1);
  }

  console.log(
    `[deploy-migrations] Marking baseline migration ${BASELINE_MIGRATION} as applied...`
  );
  const resolveRes = run("npx", [
    "prisma",
    "migrate",
    "resolve",
    "--applied",
    BASELINE_MIGRATION,
  ]);
  if (resolveRes.status !== 0) {
    console.error("[deploy-migrations] Failed to mark baseline migration as applied.");
    process.exit(resolveRes.status ?? 1);
  }

  console.log("[deploy-migrations] Running prisma migrate deploy for any subsequent migrations...");
  const finalDeploy = run("npx", ["prisma", "migrate", "deploy"]);
  process.exit(finalDeploy.status ?? 1);
}

process.exit(deploy.status ?? 1);
