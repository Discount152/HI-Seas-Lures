/**
 * Returns the API token for the current session.
 * Used by the storefront to add Authorization header when calling the Hono API.
 */
import { auth } from "@/auth";

export async function GET() {
  const session = await auth();
  const token = session?.apiToken;
  if (!token) {
    return new Response(JSON.stringify({ token: null }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }
  return Response.json({ token });
}
