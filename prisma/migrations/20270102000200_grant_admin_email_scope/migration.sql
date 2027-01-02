-- Ensure existing ADMIN users have the users:email scope

UPDATE "User"
SET "adminScopes" = array_append("adminScopes", 'users:email')
WHERE "role" = 'ADMIN'
  AND NOT ('users:email' = ANY("adminScopes"));
