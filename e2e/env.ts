/** Shared, test-only values for the e2e suite. These are synthetic credentials for a throwaway local database. */
export const E2E_PORT = 3100;
export const E2E_DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgres://jj:jj_local_dev@localhost:5433/jayjordans_e2e";
export const E2E_ADMIN = { email: "e2e-admin@example.test", password: "E2E-admin-password-2026" };
export const E2E_CONTENT = { email: "e2e-content@example.test", password: "E2E-content-password-2026" };
export const E2E_CRON_SECRET = "e2e-cron-secret-0123456789";
