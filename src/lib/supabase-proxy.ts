/**
 * Fetch interceptor for ISP bypass & backend resilience.
 * Routes Supabase requests through the configured Cloudflare proxy (api.zomical.com)
 * with a clean timeout and direct-URL fallback on network/proxy failures.
 */
import {
  BACKEND_CONNECTIVITY_FAILED_EVENT,
  BACKEND_CONNECTIVITY_RECOVERED_EVENT,
  isBackendNetworkError,
} from "@/lib/backend-connectivity";

const FETCH_TIMEOUT_MS = 15000;
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 500;

const BACKEND_PATH_PREFIXES = ["/auth/v1/", "/rest/v1/", "/storage/v1/", "/functions/v1/"];
const NON_CRITICAL_TELEMETRY_PREFIXES = [
  "/rest/v1/page_visits",
  "/rest/v1/product_views",
  "/rest/v1/user_activity_logs",
  "/rest/v1/error_logs",
];
const RETRY_SAFE_FUNCTION_PATHS = new Set(["/functions/v1/custom-sign-in", "/functions/v1/custom-sign-up"]);
const DEFAULT_PROXY_BASE_URL = "https://api.zomical.com";

const originalFetch = window.fetch.bind(window);

const normalizeBaseUrl = (value?: string): string | null => {
  if (!value) return null;
  try {
    const parsed = new URL(value.trim());
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
};

const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID?.trim();
const supabaseUrl = normalizeBaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).host : null;
const projectHost = projectId ? `${projectId}.supabase.co` : null;

const configuredProxyUrl = normalizeBaseUrl(
  (import.meta.env as Record<string, string | undefined>).VITE_SUPABASE_PROXY_URL ?? DEFAULT_PROXY_BASE_URL,
);
const proxyUrlObject = configuredProxyUrl ? new URL(configuredProxyUrl) : null;
const proxyHost = proxyUrlObject?.host ?? null;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isBackendPath = (pathname: string) =>
  BACKEND_PATH_PREFIXES.some((prefix) => pathname === prefix.slice(0, -1) || pathname.startsWith(prefix));

const isSupabaseRequest = (host: string) =>
  host.endsWith(".supabase.co") ||
  (supabaseHost !== null && host === supabaseHost) ||
  (projectHost !== null && host === projectHost) ||
  (proxyHost !== null && host === proxyHost);

const getRequestMethod = (input: RequestInfo | URL, init?: RequestInit) => {
  if (init?.method) return init.method.toUpperCase();
  if (input instanceof Request) return input.method.toUpperCase();
  return "GET";
};

const canRetry = (method: string, pathname: string) => {
  if (["GET", "HEAD", "OPTIONS"].includes(method)) return true;
  if (method === "POST" && (pathname.startsWith("/auth/v1/token") || pathname.startsWith("/auth/v1/verify"))) return true;
  return method === "POST" && RETRY_SAFE_FUNCTION_PATHS.has(pathname);
};

const resolveBackendRequest = (rawUrl: string) => {
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    const backendRequest = isSupabaseRequest(parsed.host) && isBackendPath(parsed.pathname);
    const originalDirectUrl = parsed.toString();

    if (backendRequest && proxyUrlObject && parsed.host !== proxyHost) {
      parsed.protocol = proxyUrlObject.protocol;
      parsed.host = proxyUrlObject.host;
      if (proxyUrlObject.port) parsed.port = proxyUrlObject.port;
    }

    return {
      inputUrl: parsed.toString(),
      originalDirectUrl,
      pathname: parsed.pathname,
      backendRequest,
    };
  } catch {
    return {
      inputUrl: rawUrl,
      originalDirectUrl: rawUrl,
      pathname: "",
      backendRequest: false,
    };
  }
};

const createAttemptInput = (input: RequestInfo | URL, targetUrl: string): RequestInfo | URL => {
  if (input instanceof Request) {
    return input.url === targetUrl ? input : new Request(targetUrl, input);
  }
  if (input instanceof URL) {
    return new URL(targetUrl);
  }
  return targetUrl;
};

window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const originalUrl = input instanceof Request ? input.url : input instanceof URL ? input.toString() : input;
  const { inputUrl, originalDirectUrl, pathname, backendRequest } = resolveBackendRequest(originalUrl);
  const requestMethod = getRequestMethod(input, init);

  let lastError: unknown = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const controller = new AbortController();
    let timedOut = false;

    // Attempt 1 uses the Cloudflare proxy (when configured); Attempt 2 falls back to direct URL if different.
    const useDirectFallback =
      attempt === MAX_ATTEMPTS && backendRequest && inputUrl !== originalDirectUrl;
    const attemptUrl = useDirectFallback ? originalDirectUrl : inputUrl;

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort(new Error(`Request timed out after ${FETCH_TIMEOUT_MS}ms`));
    }, FETCH_TIMEOUT_MS);

    // Respect any caller-provided AbortSignal while enforcing our timeout
    const callerSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
    const onCallerAbort = () => controller.abort(callerSignal?.reason);
    if (callerSignal) {
      if (callerSignal.aborted) {
        controller.abort(callerSignal.reason);
      } else {
        callerSignal.addEventListener("abort", onCallerAbort, { once: true });
      }
    }

    try {
      const response = await originalFetch(createAttemptInput(input, attemptUrl), {
        ...init,
        signal: controller.signal,
      });

      // If proxy returned a gateway error without reaching Supabase (no sb-project-ref header),
      // try direct fallback once on idempotent reads
      if (
        backendRequest &&
        attempt < MAX_ATTEMPTS &&
        attemptUrl !== originalDirectUrl &&
        response.status >= 502 &&
        !response.headers.has("sb-project-ref") &&
        ["GET", "HEAD", "OPTIONS"].includes(requestMethod)
      ) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }

      if (backendRequest) {
        window.dispatchEvent(new CustomEvent(BACKEND_CONNECTIVITY_RECOVERED_EVENT));
      }

      return response;
    } catch (error) {
      const normalizedError =
        timedOut && !isBackendNetworkError(error)
          ? new Error(`Request timed out after ${FETCH_TIMEOUT_MS}ms`)
          : error;

      lastError = normalizedError;

      const shouldRetry =
        backendRequest &&
        !callerSignal?.aborted &&
        isBackendNetworkError(normalizedError) &&
        attempt < MAX_ATTEMPTS &&
        canRetry(requestMethod, pathname);

      if (!shouldRetry) {
        break;
      }

      await sleep(RETRY_DELAY_MS);
    } finally {
      window.clearTimeout(timeoutId);
      if (callerSignal) {
        callerSignal.removeEventListener("abort", onCallerAbort);
      }
    }
  }

  const isTelemetryPath = NON_CRITICAL_TELEMETRY_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (backendRequest && !isTelemetryPath) {
    const errorMessage =
      lastError instanceof Error ? lastError.message : typeof lastError === "string" ? lastError : "Network request failed";

    window.dispatchEvent(
      new CustomEvent(BACKEND_CONNECTIVITY_FAILED_EVENT, {
        detail: {
          url: originalUrl,
          attempt: MAX_ATTEMPTS,
          maxAttempts: MAX_ATTEMPTS,
          timeoutMs: FETCH_TIMEOUT_MS,
          error: errorMessage,
        },
      }),
    );
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed");
};

export {};
