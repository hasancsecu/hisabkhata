-- SAFE_MIGRATION_APPROVED: User explicitly requested removal of unused Account, AccountTransfer, AccountType, and unused accountId columns from live DB.

ALTER TABLE "Transaction" DROP COLUMN IF EXISTS "accountId";
ALTER TABLE "Investment" DROP COLUMN IF EXISTS "accountId";
ALTER TABLE "RecurringRule" DROP COLUMN IF EXISTS "accountId";

DROP TABLE IF EXISTS "AccountTransfer";
DROP TABLE IF EXISTS "Account";
DROP TYPE IF EXISTS "AccountType";
