// First-party reverse proxy for PostHog (/ingest/*), active only when POSTHOG_KEY is set
// in Cloudflare Pages environment variables. Routes static assets to *-assets.i.posthog.com
// and event ingestion to *.i.posthog.com without forwarding cookies.

export async function onRequest({ request, env }) {
  const key = (env.POSTHOG_KEY || "").trim();
  if (!key) return new Response("Not found", { status: 404 });

  const url = new URL(request.url);
  const subpath = url.pathname.replace(/^\/ingest\/?/, "");
  if (!subpath) return new Response("Not found", { status: 404 });

  const apiHost = (env.POSTHOG_HOST || "https://us.i.posthog.com").trim().replace(/\/+$/, "");
  const isStatic = subpath.startsWith("static/");
  const targetOrigin = isStatic
    ? apiHost.replace(".i.posthog.com", "-assets.i.posthog.com")
    : apiHost;

  const targetUrl = new URL("/" + subpath + url.search, targetOrigin);
  const headers = new Headers(request.headers);
  headers.set("host", targetUrl.host);
  headers.delete("cookie");

  const init = {
    method: request.method,
    headers,
    redirect: "follow",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  return fetch(targetUrl.toString(), init);
}
