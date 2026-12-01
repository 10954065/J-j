// Integration tests run against an isolated database, never the development one.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://jj:jj_local_dev@localhost:5433/jayjordans_test";
process.env.SESSION_SECRET ??= "test-session-secret-that-is-long-enough-0123456789";
process.env.SITE_URL ??= "http://localhost:3000";
