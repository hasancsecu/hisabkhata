# Zero-Data-Loss Database Migration Policy

This project enforces **strict zero-data-loss** deployments on PostgreSQL.

## Rules
1. **Never use `prisma db push` in production.** Production deploys run:
   ```
   prisma generate && node scripts/check-migrations.mjs && prisma migrate deploy && next build
   ```
2. **Use additive (Expand-and-Contract) migrations:**
   - Adding a table → `CREATE TABLE IF NOT EXISTS`
   - Adding a column to an existing table → MUST be nullable (`String?`) or have a `DEFAULT` value, using `ADD COLUMN IF NOT EXISTS`
   - Renaming/removing columns → Deploy code reading both old & new first; only remove legacy columns after a verified backup and explicit approval.
3. **Safety gate:** `scripts/check-migrations.mjs` runs automatically during `vercel-build` and blocks any migration SQL containing `DROP TABLE`, `DROP COLUMN`, `DROP SCHEMA`, `DROP TYPE`, `TRUNCATE`, or `DELETE FROM`.
4. **Financial ledger protection:**
   - `Transaction.category` uses `onDelete: SetNull` (deleting a category never deletes transactions).
   - `Investment.category` uses `onDelete: SetNull` (deleting a category never deletes investments).
   - `Budget.category` uses `onDelete: Restrict` (cannot silently wipe historical budgets).
