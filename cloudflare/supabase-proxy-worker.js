/**
 * Cloudflare Worker: Supabase ISP-Bypass Proxy & Public Read Cache for zomical.com
 *
 * Attach to route: api.zomical.com/*
 * Proxies /rest/v1/*, /auth/v1/*, /storage/v1/*, and /functions/v1/*
 * to https://idfrgyltqhpfxvdyjlga.supabase.co
 */

const SUPABASE_ORIGIN = "https://idfrgyltqhpfxvdyjlga.supabase.co";

const ALLOWED_PREFIXES = [
  "/rest/v1/",
  "/auth/v1/",
  "/storage/v1/",
  "/functions/v1/",
];

const CACHEABLE_REST_PREFIXES = [
  "/rest/v1/products",
  "/rest/v1/product_variants",
  "/rest/v1/categories",
  "/rest/v1/subcategories",
  "/rest/v1/promotional_banners",
  "/rest/v1/site_settings",
  "/rest/v1/delivery_zones",
  "/rest/v1/nav_links",
  "/rest/v1/social_links",
];

const ALLOWED_ORIGINS = new Set([
  "https://zomical.com",
  "https://www.zomical.com",
  "http://localhost:8080",
  "http://localhost:5173",
]);

function corsHeadersFor(request) {
  const origin = request.headers.get("Origin");
  const allowOrigin = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://zomical.com";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      request.headers.get("Access-Control-Request-Headers") ||
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, range, prefer",
    "Access-Control-Expose-Headers": "content-range, x-cache-status",
    "Vary": "Origin",
  };
}

function isAllowedPath(pathname) {
  return ALLOWED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isCacheablePublicRead(request, pathname) {
  if (request.method !== "GET") return 0;

  if (pathname.startsWith("/storage/v1/object/public/")) {
    return 86400; // 24 hours for public storage images
  }

  const isPublicTable = CACHEABLE_REST_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "?"),
  );
  if (!isPublicTable) return 0;

  // Never cache authenticated user/admin requests
  const auth = request.headers.get("authorization");
  const apiKey = request.headers.get("apikey");
  const isAnonRequest = !auth || (apiKey && auth.trim() === `Bearer ${apiKey.trim()}`);
  return isAnonRequest ? 60 : 0; // 60 seconds edge cache for anonymous storefront reads
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cors = corsHeadersFor(request);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/health") {
      return new Response(JSON.stringify({ ok: true, upstream: SUPABASE_ORIGIN }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (!isAllowedPath(url.pathname)) {
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const ttl = isCacheablePublicRead(request, url.pathname);
    const cache = caches.default;
    const cacheKey = new Request(url.toString(), { method: "GET" });

    if (ttl > 0) {
      const cached = await cache.match(cacheKey);
      if (cached) {
        const hitHeaders = new Headers(cached.headers);
        Object.entries(cors).forEach(([k, v]) => hitHeaders.set(k, v));
        hitHeaders.set("x-cache-status", "HIT");
        return new Response(cached.body, {
          status: cached.status,
          statusText: cached.statusText,
          headers: hitHeaders,
        });
      }
    }

    const upstreamUrl = new URL(url.pathname + url.search, SUPABASE_ORIGIN);
    const forwardHeaders = new Headers(request.headers);
    forwardHeaders.delete("host");
    forwardHeaders.delete("cf-connecting-ip");
    forwardHeaders.delete("cf-ipcountry");
    forwardHeaders.delete("cf-ray");
    forwardHeaders.delete("cf-visitor");

    const upstreamResponse = await fetch(upstreamUrl.toString(), {
      method: request.method,
      headers: forwardHeaders,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      redirect: "follow",
    });

    const respHeaders = new Headers(upstreamResponse.headers);
    Object.entries(cors).forEach(([k, v]) => respHeaders.set(k, v));
    respHeaders.set("x-cache-status", ttl > 0 ? "MISS" : "BYPASS");

    if (ttl > 0 && upstreamResponse.ok) {
      const cacheControl = url.pathname.startsWith("/storage/v1/object/public/")
        ? `public, max-age=${ttl}, stale-while-revalidate=86400`
        : `public, max-age=${ttl}, stale-while-revalidate=120`;
      respHeaders.set("Cache-Control", cacheControl);
      const responseToCache = new Response(upstreamResponse.clone().body, {
        status: upstreamResponse.status,
        statusText: upstreamResponse.statusText,
        headers: new Headers(respHeaders),
      });
      ctx.waitUntil(cache.put(cacheKey, responseToCache));
    }

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: respHeaders,
    });
  },
};
