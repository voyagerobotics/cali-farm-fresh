import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { findAuthUserByEmail, hashPassword, verifyPassword } from "../_shared/passwords.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface SignInRequest {
  email: string;
  password: string;
}

type UserRole = "admin" | "customer";

const resolveUserRole = async (
  supabaseAdmin: ReturnType<typeof createClient>,
  userId: string,
): Promise<UserRole> => {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Error resolving user role:", error);
    return "customer";
  }

  return data?.role === "admin" ? "admin" : "customer";
};

async function issueMagicLinkSession(
  supabaseAdmin: ReturnType<typeof createClient>,
  userId: string,
  targetEmail: string,
) {
  const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
    type: "magiclink",
    email: targetEmail,
  });

  if (linkError || !linkData) {
    console.error("Error generating magic link:", linkError);
    return new Response(
      JSON.stringify({ error: "Authentication failed" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  }

  const role = await resolveUserRole(supabaseAdmin, userId);

  const { data: verifiedData, error: verifyError } = await supabaseAdmin.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: "magiclink",
  });

  if (!verifyError && verifiedData?.session) {
    return new Response(
      JSON.stringify({
        success: true,
        session: verifiedData.session,
        user: verifiedData.user,
        role,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  }

  return new Response(
    JSON.stringify({
      success: true,
      token_hash: linkData.properties.hashed_token,
      type: "magiclink",
      email: targetEmail,
      role,
    }),
    { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } },
  );
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, password }: SignInRequest = await req.json();

    if (!email || !password) {
      return new Response(
        JSON.stringify({ error: "Email and password are required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server configuration error" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const supabaseAdmin = createClient(
      supabaseUrl,
      serviceRoleKey,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    const targetEmail = email.trim().toLowerCase();

    // O(1) lookup via indexed email column on user_passwords
    const { data: customPassword, error: cpError } = await supabaseAdmin
      .from("user_passwords")
      .select("user_id, password_hash, email")
      .eq("email", targetEmail)
      .maybeSingle();

    if (cpError && cpError.code !== "PGRST116") {
      console.error("Error checking custom password:", cpError);
    }

    if (customPassword) {
      const check = await verifyPassword(password, customPassword.password_hash);
      if (!check.valid) {
        return new Response(
          JSON.stringify({ error: "Invalid email or password" }),
          { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } },
        );
      }

      // Transparently upgrade legacy SHA-256 hashes to salted PBKDF2
      if (check.needsRehash) {
        const upgradedHash = await hashPassword(password);
        await supabaseAdmin
          .from("user_passwords")
          .update({ password_hash: upgradedHash })
          .eq("user_id", customPassword.user_id);
      }

      return await issueMagicLinkSession(supabaseAdmin, customPassword.user_id, targetEmail);
    }

    // Legacy user_passwords row without email column
    const { user: legacyUser } = await findAuthUserByEmail(supabaseAdmin, targetEmail);
    if (legacyUser) {
      const { data: legacyPw } = await supabaseAdmin
        .from("user_passwords")
        .select("password_hash")
        .eq("user_id", legacyUser.id)
        .is("email", null)
        .maybeSingle();

      if (legacyPw) {
        const check = await verifyPassword(password, legacyPw.password_hash);
        if (!check.valid) {
          return new Response(
            JSON.stringify({ error: "Invalid email or password" }),
            { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } },
          );
        }

        const nextHash = check.needsRehash ? await hashPassword(password) : legacyPw.password_hash;
        await supabaseAdmin
          .from("user_passwords")
          .update({ email: targetEmail, password_hash: nextHash })
          .eq("user_id", legacyUser.id);

        return await issueMagicLinkSession(supabaseAdmin, legacyUser.id, targetEmail);
      }
    }

    // Standard Supabase Auth fallback
    const { data: authData, error: authError } = await supabaseAdmin.auth.signInWithPassword({
      email: targetEmail,
      password,
    });

    if (authError) {
      return new Response(
        JSON.stringify({ error: "Invalid email or password" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const role = await resolveUserRole(supabaseAdmin, authData.user.id);

    return new Response(
      JSON.stringify({
        success: true,
        session: authData.session,
        user: authData.user,
        role,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  } catch (error) {
    console.error("Custom sign-in error:", error);
    return new Response(
      JSON.stringify({ error: "An unexpected error occurred" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  }
});
