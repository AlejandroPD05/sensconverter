"use client";

import { createAuthClient } from "@neon/auth/next";

// Talks to the same-origin proxy at /api/auth, so no Neon URL or secret
// reaches the browser.
export const authClient = createAuthClient();
