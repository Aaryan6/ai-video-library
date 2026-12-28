// First-party reverse proxy for PostHog (/ingest/*), active only on production when a valid
// public POSTHOG_KEY (`phc_...`) is set in Cloudflare Pages environment variables.
// Restricts methods/paths, forwards real client IP for GeoIP, and strips cookies & auth headers.

const KEY_RE = /^phc_[A-Za-z0-9_-]+$/;
const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "OPTIONS"]);
const ALLOWED_PATH_RE = /^(static|array|e|i|s|flags|decide|batch|capture)(\/|$)/;

function resolveHosts(rawHost) {
  const h = (rawHost || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!h || h === "us.i.posthog.com" || h === "us.posthog.com" || h === "us") {
    return { api: "https://us.i.posthog.com", assets: "https://us-assets.i.posthog.com" };
  }
  if (h === "eu.i.posthog.com" || h === "eu.posthog.com" || h === "eu") {
    return { api: "https://eu.i.posthog.com", assets: "https://eu-assets.i.posthog.com" };
  }
  return null;
}

export async function onRequest({ request, env }) {
  if (env.CF_PAGES_BRANCH && env.CF_PAGES_BRANCH !== "main") {
    return new Response("Not found", { status: 404 });
  }

  const key = (env.POSTHOG_KEY || "").trim();
  const hosts = resolveHosts(env.POSTHOG_HOST);
  if (!KEY_RE.test(key) || !hosts) {
    return new Response("Not found", { status: 404 });
  }

  if (!ALLOWED_METHODS.has(request.method)) {
    return new Response("Method not allowed", { status: 405 });
  }

  const url = new URL(request.url);
  const subpath = url.pathname.replace(/^\/ingest\/+/, "");
  if (!subpath || !ALLOWED_PATH_RE.test(subpath)) {
    return new Response("Not found", { status: 404 });
  }

  const isAsset = subpath.startsWith("static/") || subpath.startsWith("array/");
  const targetOrigin = isAsset ? hosts.assets : hosts.api;
  const targetUrl = new URL("/" + subpath + url.search, targetOrigin);
  if (targetUrl.origin !== targetOrigin) {
    return new Response("Bad request", { status: 400 });
  }

  const headers = new Headers(request.headers);
  headers.set("host", targetUrl.host);
  headers.delete("cookie");
  headers.delete("authorization");
  headers.delete("x-forwarded-for");
  const clientIp = request.headers.get("cf-connecting-ip");
  if (clientIp) headers.set("x-forwarded-for", clientIp);

  const init = {
    method: request.method,
    headers,
    redirect: "follow",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  const upstream = await fetch(targetUrl.toString(), init);
  const res = new Response(upstream.body, upstream);
  res.headers.delete("set-cookie");
  return res;
}
