// Neon (Lakebase Postgres + Managed Better Auth + Data API).
// Server-only values: the browser talks to the same-origin /api/auth proxy.
const authBaseUrl = process.env.NEON_AUTH_BASE_URL?.trim() ?? "";
const dataApiUrl = process.env.NEON_DATA_API_URL?.trim() ?? "";
const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET?.trim() ?? "";

export const neonAuthBaseUrl = authBaseUrl;
export const neonDataApiUrl = dataApiUrl;
export const neonAuthCookieSecret = cookieSecret;

/** True when accounts and cloud saving can work in this environment. */
export const isBackendConfigured =
  /^https:\/\//.test(authBaseUrl) &&
  /^https:\/\//.test(dataApiUrl) &&
  cookieSecret.length >= 32;
