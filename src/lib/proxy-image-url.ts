/**
 * Rewrites Supabase Storage URLs through the configured Cloudflare proxy
 * (VITE_SUPABASE_PROXY_URL / https://api.zomical.com) so product images
 * also load on ISPs that block *.supabase.co.
 */

const DEFAULT_PROXY_BASE_URL = "https://api.zomical.com";

const normalizeBaseUrl = (value?: string): string | null => {
  if (!value) return null;
  try {
    return new URL(value.trim()).toString().replace(/\/$/, "");
  } catch {
    return null;
  }
};

const proxyBaseUrl = normalizeBaseUrl(
  (import.meta.env as Record<string, string | undefined>).VITE_SUPABASE_PROXY_URL ?? DEFAULT_PROXY_BASE_URL,
);
const supabaseUrl = normalizeBaseUrl(import.meta.env.VITE_SUPABASE_URL);
const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID?.trim();
const projectHost = projectId ? `${projectId}.supabase.co` : null;
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).host : null;

export const proxyImageUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;
  if (!proxyBaseUrl) return url;

  try {
    const parsed = new URL(url);
    const matchesProjectHost =
      (supabaseHost !== null && parsed.host === supabaseHost) ||
      (projectHost !== null && parsed.host === projectHost);

    if (matchesProjectHost && parsed.pathname.startsWith("/storage/v1/")) {
      const proxyParsed = new URL(proxyBaseUrl);
      parsed.protocol = proxyParsed.protocol;
      parsed.host = proxyParsed.host;
      parsed.port = proxyParsed.port;
      return parsed.toString();
    }
  } catch {
    // Relative or non-URL paths pass through unchanged
  }

  return url;
};

export const proxyImageUrls = (urls: string[] | null | undefined): string[] | null => {
  if (!urls || urls.length === 0) return null;
  return urls.map((url) => proxyImageUrl(url) ?? url);
};
