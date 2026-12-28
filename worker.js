// Cloudflare Worker for video.byap.dev (Workers + Static Assets).
// Only `/`, `/index.html`, and `/ingest/*` hit this Worker via `assets.run_worker_first`;
// all 500+ static assets and preview iframes are served directly from Cloudflare Static Assets.
//
// Injects cookieless PostHog analytics and enables the `/ingest/*` first-party proxy ONLY on
// `video.byap.dev` when a valid public `POSTHOG_KEY` (`phc_...`) env var is set in Cloudflare,
// keeping local clones, forks, and preview URLs (`*.workers.dev`) completely tracker-free.

const PROD_HOST = "video.byap.dev";
const KEY_RE = /^phc_[A-Za-z0-9_-]+$/;
const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "OPTIONS"]);
const ALLOWED_PATH_RE = /^(static|array|e|i|s|flags|decide|batch|capture)(\/|$)/;

function resolveHosts(rawHost) {
  const h = (rawHost || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!h || h === "us.i.posthog.com" || h === "us.posthog.com" || h === "us") {
    return {
      api: "https://us.i.posthog.com",
      assets: "https://us-assets.i.posthog.com",
      ui: "https://us.posthog.com",
    };
  }
  if (h === "eu.i.posthog.com" || h === "eu.posthog.com" || h === "eu") {
    return {
      api: "https://eu.i.posthog.com",
      assets: "https://eu-assets.i.posthog.com",
      ui: "https://eu.posthog.com",
    };
  }
  return null;
}

function buildSnippet(key, uiHost) {
  const cfg = JSON.stringify({
    api_host: "/ingest",
    ui_host: uiHost,
    persistence: "localStorage",
    person_profiles: "identified_only",
    autocapture: {
      dom_event_allowlist: ["click"],
      element_allowlist: ["button", "a"],
    },
    capture_pageview: true,
    capture_pageleave: true,
    disable_session_recording: true,
    disable_surveys: true,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    capture_performance: false,
  });
  return `<script>!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);posthog.init(${JSON.stringify(key)},${cfg});</script>`;
}

async function handleIngest(request, url, env) {
  if (url.hostname !== PROD_HOST) return new Response("Not found", { status: 404 });

  const key = (env.POSTHOG_KEY || "").trim();
  const hosts = resolveHosts(env.POSTHOG_HOST);
  if (!KEY_RE.test(key) || !hosts) return new Response("Not found", { status: 404 });

  if (!ALLOWED_METHODS.has(request.method)) {
    return new Response("Method not allowed", { status: 405 });
  }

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/ingest" || url.pathname.startsWith("/ingest/")) {
      return handleIngest(request, url, env);
    }

    const response = await env.ASSETS.fetch(request);
    if (request.method !== "GET" || url.hostname !== PROD_HOST) return response;

    const key = (env.POSTHOG_KEY || "").trim();
    const hosts = resolveHosts(env.POSTHOG_HOST);
    if (!KEY_RE.test(key) || !hosts || response.status !== 200) return response;

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return response;

    const snippet = buildSnippet(key, hosts.ui);
    const transformed = new HTMLRewriter()
      .on("head", {
        element(el) {
          el.append(snippet, { html: true });
        },
      })
      .transform(response);

    const out = new Response(transformed.body, transformed);
    out.headers.delete("etag");
    return out;
  },
};
