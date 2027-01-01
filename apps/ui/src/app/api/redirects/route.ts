import { getEnvVar } from "@/lib/env-vars"
import { fetchRedirects } from "@/lib/strapi-api/content/server"
import { hasValidBearerToken } from "@/lib/verify-bearer-token"

// Run on request, so a build does not need Strapi. The list itself comes from
// the CMS cache, which every redirect publish clears.
export const dynamic = "force-dynamic"

/**
 * The published redirects, for the proxy (see `@/lib/redirects`).
 *
 * The proxy cannot use Next's Data Cache, so reading Strapi from there costs
 * a database query on every refresh of every instance, which kept the
 * database from ever going idle. A route handler can use it.
 *
 * Not public: the list can name pages nothing links to yet. The proxy sends
 * the secret the site already shares with Strapi.
 */
export async function GET(request: Request) {
  const secret = getEnvVar("STRAPI_REVALIDATE_SECRET")
  if (!secret || !hasValidBearerToken(request, secret)) {
    return Response.json(
      { message: "Invalid token." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    )
  }

  try {
    const redirects = await fetchRedirects()

    return Response.json(
      redirects.map(({ source, destination }) => ({ source, destination })),
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch {
    // fetchRedirects has logged it. Not an empty list: the proxy would take
    // that for "there are no redirects" and drop the ones it knows.
    return Response.json(
      { message: "Redirects could not be read." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    )
  }
}
