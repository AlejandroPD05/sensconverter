import "server-only";

import { cookies } from "next/headers";
import { createNeonAuth } from "@neon/auth/next/server";
import { NeonPostgrestClient, fetchWithToken } from "@neon/postgrest-js";
import {
  isBackendConfigured,
  neonAuthBaseUrl,
  neonAuthCookieSecret,
  neonDataApiUrl,
} from "./config";

export type CurrentUser = { id: string; email: string | null; created_at: string | null };

// The server SDK exposes the JWT endpoint without a typed signature.
type TokenEndpoint = () => Promise<{ data: { token?: string } | null }>;

type NeonAuthInstance = ReturnType<typeof createNeonAuth>;

let instance: NeonAuthInstance | null = null;

/** The Neon Auth server instance, or null when the backend is not configured. */
export function getAuth(): NeonAuthInstance | null {
  if (!isBackendConfigured) return null;
  if (!instance) {
    instance = createNeonAuth({
      baseUrl: neonAuthBaseUrl,
      cookies: { secret: neonAuthCookieSecret },
    });
  }
  return instance;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const auth = getAuth();
  if (!auth) return null;

  // Lee las cookies fuera del try: así Next marca la ruta como dinámica y no
  // la prerenderiza como "sin sesión" al compilar.
  await cookies();

  try {
    const { data: session } = await auth.getSession();
    const user = session?.user;
    if (!user?.id) return null;
    const created = user.createdAt ? new Date(user.createdAt).toISOString() : null;
    return { id: user.id, email: user.email ?? null, created_at: created };
  } catch {
    return null;
  }
}

/**
 * The signed-in user and a Data API client that sends their Neon Auth JWT.
 * Row Level Security (auth.uid()) decides what each query can touch; the
 * user id is never taken from the client.
 */
export async function getServerBackend(): Promise<{
  db: NeonPostgrestClient;
  user: CurrentUser;
} | null> {
  const auth = getAuth();
  if (!auth) return null;

  const user = await getCurrentUser();
  if (!user) return null;

  const getToken = async (): Promise<string | null> => {
    const { data } = await (auth.token as TokenEndpoint)();
    return data?.token ?? null;
  };

  const db = new NeonPostgrestClient({
    dataApiUrl: neonDataApiUrl,
    options: { global: { fetch: fetchWithToken(getToken) } },
  });

  return { db, user };
}

/** Ends the session from a Server Action; ignores a session that is already gone. */
export async function signOutOnServer(): Promise<void> {
  const auth = getAuth();
  if (!auth) return;
  try {
    await auth.signOut();
  } catch {
    // The account may have been deleted with its sessions already.
  }
}
