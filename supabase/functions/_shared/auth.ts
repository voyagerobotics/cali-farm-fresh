import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

export function escapeHtml(text: string | number | undefined | null): string {
  if (text === null || text === undefined) return "";
  if (typeof text === "number") return text.toString();
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function getAdminClient() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Server configuration missing");
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function isInternalAuthorized(req: Request): boolean {
  const authHeader = req.headers.get("Authorization") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (serviceRoleKey && authHeader === `Bearer ${serviceRoleKey}`) {
    return true;
  }

  const cronSecret = Deno.env.get("CRON_SECRET") ?? "";
  const providedSecret = req.headers.get("x-cron-secret") ?? "";
  return Boolean(cronSecret && providedSecret && providedSecret === cronSecret);
}

export async function requireUser(req: Request): Promise<
  | { ok: true; user: { id: string; email?: string }; adminClient: ReturnType<typeof createClient>; authHeader: string }
  | { ok: false; response: Response }
> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { ok: false, response: jsonResponse({ error: "Authentication required" }, 401) };
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return { ok: false, response: jsonResponse({ error: "Server configuration missing" }, 500) };
  }

  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return { ok: false, response: jsonResponse({ error: "Authentication required" }, 401) };
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error } = await authClient.auth.getUser(token);
  if (error || !user) {
    return { ok: false, response: jsonResponse({ error: "Invalid authentication" }, 401) };
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  return { ok: true, user, adminClient, authHeader };
}

export async function requireAdmin(req: Request): Promise<
  | { ok: true; user: { id: string; email?: string }; adminClient: ReturnType<typeof createClient>; authHeader: string }
  | { ok: false; response: Response }
> {
  const userResult = await requireUser(req);
  if (!userResult.ok) return userResult;

  const { data: adminRole, error } = await userResult.adminClient
    .from("user_roles")
    .select("role")
    .eq("user_id", userResult.user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (error || !adminRole) {
    return { ok: false, response: jsonResponse({ error: "Admin access required" }, 403) };
  }

  return userResult;
}

export async function requireAdminOrInternal(req: Request): Promise<
  | { ok: true; internal: boolean; adminClient: ReturnType<typeof createClient>; userId?: string }
  | { ok: false; response: Response }
> {
  if (isInternalAuthorized(req)) {
    return { ok: true, internal: true, adminClient: getAdminClient() };
  }

  const adminResult = await requireAdmin(req);
  if (!adminResult.ok) return adminResult;

  return {
    ok: true,
    internal: false,
    adminClient: adminResult.adminClient,
    userId: adminResult.user.id,
  };
}
