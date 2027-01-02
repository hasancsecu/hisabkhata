-- Idempotent creation of default admin user (admin@hisabkhata.com) with temporary password

INSERT INTO "User" (
  "id",
  "email",
  "passwordHash",
  "name",
  "role",
  "isActive",
  "adminScopes",
  "mustChangePassword",
  "timezone",
  "currency",
  "useBengaliDigits",
  "createdAt",
  "updatedAt"
)
VALUES (
  'cm_admin_hisabkhata_default',
  'admin@hisabkhata.com',
  '$2b$10$yhhdHkeyyqsXRX.HLQYRMO5MnalJyskuZUBBLm7LJHqUmvMmwKTZO',
  'সিস্টেম অ্যাডমিন',
  'ADMIN',
  true,
  ARRAY['users:read','users:write','users:password','users:email','users:data','users:delete','system:read']::TEXT[],
  true,
  'Asia/Dhaka',
  'BDT',
  true,
  NOW(),
  NOW()
)
ON CONFLICT ("email") DO UPDATE SET
  "role" = 'ADMIN',
  "isActive" = true,
  "adminScopes" = ARRAY['users:read','users:write','users:password','users:email','users:data','users:delete','system:read']::TEXT[];
