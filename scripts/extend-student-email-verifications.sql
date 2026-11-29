UPDATE "student_email_verification"
SET "expiresAt" = "createdAt" + INTERVAL '7 days'
WHERE "verifiedAt" IS NULL
  AND "expiresAt" < "createdAt" + INTERVAL '7 days'
  AND "expiresAt" >= "createdAt" + INTERVAL '23 hours 55 minutes'
  AND "expiresAt" <= "createdAt" + INTERVAL '24 hours 5 minutes';
