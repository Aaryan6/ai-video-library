// Cloudflare Pages Function for `/` only (never runs on static assets or preview iframes).
// Injects cookieless PostHog analytics only when POSTHOG_KEY is configured in Cloudflare Pages
// environment variables, keeping the public open-source repo free of keys and trackers.

function buildSnippet(key, uiHost) {
  return `<script>!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);posthog.init(${JSON.stringify(key)},{api_host:"/ingest",ui_host:${JSON.stringify(uiHost)},persistence:"memory",person_profiles:"identified_only",autocapture:false,capture_pageview:true,capture_pageleave:true,disable_session_recording:true});</script>`;
}

export async function onRequestGet({ env, next }) {
  const response = await next();
  const key = (env.POSTHOG_KEY || "").trim();
  if (!key || response.status !== 200) return response;

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return response;

  const apiHost = (env.POSTHOG_HOST || "https://us.i.posthog.com").trim().replace(/\/+$/, "");
  const uiHost = apiHost.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com";
  const snippet = buildSnippet(key, uiHost);

  return new HTMLRewriter()
    .on("head", {
      element(el) {
        el.append(snippet, { html: true });
      },
    })
    .transform(response);
}
