import { getAuth } from "@/lib/backend/server";

type Handler = (request: Request, context: { params: Promise<{ path: string[] }> }) => Promise<Response>;

function notConfigured(): Response {
  return Response.json(
    { error: "Las cuentas no están configuradas en este entorno." },
    { status: 503 },
  );
}

const auth = getAuth();
const handlers = auth?.handler() as Record<"GET" | "POST" | "PUT" | "DELETE" | "PATCH", Handler> | undefined;

export const GET: Handler = (request, context) => handlers?.GET(request, context) ?? Promise.resolve(notConfigured());
export const POST: Handler = (request, context) => handlers?.POST(request, context) ?? Promise.resolve(notConfigured());
export const PUT: Handler = (request, context) => handlers?.PUT(request, context) ?? Promise.resolve(notConfigured());
export const DELETE: Handler = (request, context) => handlers?.DELETE(request, context) ?? Promise.resolve(notConfigured());
export const PATCH: Handler = (request, context) => handlers?.PATCH(request, context) ?? Promise.resolve(notConfigured());
