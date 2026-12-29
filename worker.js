// Cloudflare Worker for video.byap.dev (Workers + Static Assets).
// Only `/`, `/index.html`, `/ingest/*`, and `/api/*` hit this Worker via `assets.run_worker_first`;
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

// "Get notified" requests for the coming-soon themes, and custom-work briefs (theme = "custom-inquiry"), saved in the private D1 database bound as REQUESTS:
//   CREATE TABLE requests (id INTEGER PRIMARY KEY, theme TEXT NOT NULL, email TEXT NOT NULL,
//     note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE (email, theme));
// Each new request also emails the address in the ALERT_TO secret, which is never kept in this public repo.
const ALERT_FROM = "alerts@notify.byap.dev";
const CUSTOM = "custom-inquiry";

async function sendAlert(env, theme, email, note) {
  if (!env.ALERTS || !env.ALERT_TO) return console.warn("access alert not sent: ALERTS or ALERT_TO is not set");
  const slug = theme.replace("theme-style-", ""), custom = theme === CUSTOM;
  try {
    await env.ALERTS.send({
      from: { email: ALERT_FROM, name: "AI Video Library" },
      to: env.ALERT_TO,
      replyTo: email,
      subject: custom ? `Custom inquiry: ${email}` : `Notify request: ${slug}`,
      text: custom
        ? `Custom launch film / theme inquiry\n\nEmail: ${email}\n\n${note}\n\nReply to this email to answer them.`
        : `Theme: ${slug}\nEmail: ${email}\nMessage: ${note || "(none)"}\n\nReply to this email to answer them.`,
    });
  } catch (e) {
    console.error("access alert not sent:", e.code, e.message);
  }
}

async function handleAccess(request, url, env, ctx) {
  const reply = (status, error) =>
    Response.json(error ? { ok: false, error } : { ok: true }, { status, headers: { "cache-control": "no-store" } });

  if (request.method !== "POST") return reply(405, "Method not allowed.");
  if (request.headers.get("origin") !== url.origin) return reply(403, "Please send this from the library page.");
  if (!env.REQUESTS) return reply(503, "Requests are not set up on this copy of the site.");
  if (Number(request.headers.get("content-length") || 0) > 8000) return reply(413, "That note is too long.");
  if (env.REQUEST_LIMIT) {
    const { success } = await env.REQUEST_LIMIT.limit({ key: request.headers.get("cf-connecting-ip") || "unknown" });
    if (!success) return reply(429, "Too many tries. Wait a minute and send it again.");
  }

  let body;
  try { body = await request.json(); } catch { body = null; }
  if (!body || typeof body !== "object") return reply(400, "Something was missing. Please try again.");
  const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  if (text(body.website, 200)) return reply(200); // a field people never see, so only bots fill it in

  const theme = text(body.theme, 80), custom = theme === CUSTOM;
  let note = text(body.note, 1000);
  const email = text(body.email, 200).toLowerCase();
  if (!custom && !/^theme-style-[a-z0-9-]+$/.test(theme)) return reply(400, "Unknown theme.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(400, "Please check the email address.");
  if (custom) {
    if (!note) return reply(400, "Please add a short note about what you want to make.");
    // The film or theme the brief was opened from, if any.
    const about = text(body.about, 80);
    if (/^[a-z0-9-]+$/.test(about)) note = `Opened from: ${about}\n${note}`;
  }

  let saved;
  try {
    // Asking again for the same theme never changes or reveals the first request. A second brief is a new
    // message, so it is added below the first one; sending the same brief twice changes nothing.
    const again = custom
      ? "DO UPDATE SET note = requests.note || char(10, 10) || excluded.note WHERE instr(requests.note, excluded.note) = 0"
      : "DO NOTHING";
    saved = await env.REQUESTS.prepare(`INSERT INTO requests (theme, email, note) VALUES (?, ?, ?) ON CONFLICT (email, theme) ${again}`)
      .bind(theme, email, note).run();
  } catch (e) {
    console.error("access request not saved:", e.message);
    return reply(500, "That didn't save. Please try again in a minute.");
  }
  // The request is already saved, so a failed email never shows the visitor an error.
  if (saved.meta.changes) ctx.waitUntil(sendAlert(env, theme, email, note));
  return reply(200);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/ingest" || url.pathname.startsWith("/ingest/")) {
      return handleIngest(request, url, env);
    }
    if (url.pathname === "/api/access") return handleAccess(request, url, env, ctx);
    if (url.pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });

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
