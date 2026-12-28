// Cloudflare Pages Function for `/` only (never runs on static assets or preview iframes).
// Injects cookieless PostHog analytics only when a valid public POSTHOG_KEY (`phc_...`) is set
// on the production branch in Cloudflare Pages, keeping clones, forks, and previews tracker-free.

const KEY_RE = /^phc_[A-Za-z0-9_-]+$/;

function resolveHosts(rawHost) {
  const h = (rawHost || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!h || h === "us.i.posthog.com" || h === "us.posthog.com" || h === "us") {
    return { ui: "https://us.posthog.com" };
  }
  if (h === "eu.i.posthog.com" || h === "eu.posthog.com" || h === "eu") {
    return { ui: "https://eu.posthog.com" };
  }
  return null;
}

function buildSnippet(key, uiHost) {
  const cfg = JSON.stringify({
    api_host: "/ingest",
    ui_host: uiHost,
    persistence: "memory",
    person_profiles: "identified_only",
    autocapture: false,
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

export async function onRequestGet({ env, next }) {
  const response = await next();
  if (env.CF_PAGES_BRANCH && env.CF_PAGES_BRANCH !== "main") return response;

  const key = (env.POSTHOG_KEY || "").trim();
  if (!KEY_RE.test(key) || response.status !== 200) return response;

  const hosts = resolveHosts(env.POSTHOG_HOST);
  if (!hosts) return response;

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
}
