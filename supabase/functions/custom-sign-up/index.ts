import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  findAuthUserByEmail,
  generateCryptographicPassword,
  hashPassword,
} from "../_shared/passwords.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface SignUpRequest {
  email: string;
  password: string;
  fullName: string;
  phone: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, password, fullName, phone }: SignUpRequest = await req.json();

    if (!email || !password || password.length < 4) {
      return new Response(
        JSON.stringify({ error: "Valid email and password (minimum 4 characters) are required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    const targetEmail = email.trim().toLowerCase();

    const { data: existingPw } = await supabaseAdmin
      .from("user_passwords")
      .select("id")
      .eq("email", targetEmail)
      .maybeSingle();

    if (existingPw) {
      return new Response(
        JSON.stringify({ error: "An account with this email already exists" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const { user: existingUser } = await findAuthUserByEmail(supabaseAdmin, targetEmail);
    if (existingUser) {
      return new Response(
        JSON.stringify({ error: "An account with this email already exists" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const randomPassword = generateCryptographicPassword(32);

    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: targetEmail,
      password: randomPassword,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone: phone,
      },
    });

    if (createError || !newUser.user) {
      const msg = createError?.message?.toLowerCase() ?? "";
      const isExisting = msg.includes("already") || msg.includes("exists") || msg.includes("registered");
      return new Response(
        JSON.stringify({ error: isExisting ? "An account with this email already exists" : (createError?.message || "Failed to create account") }),
        { status: isExisting ? 400 : 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const passwordHash = await hashPassword(password);

    const { error: passwordError } = await supabaseAdmin
      .from("user_passwords")
      .insert({
        user_id: newUser.user.id,
        password_hash: passwordHash,
        email: targetEmail,
      });

    if (passwordError) {
      console.error("Error storing password:", passwordError);
      await supabaseAdmin.auth.admin.deleteUser(newUser.user.id);
      return new Response(
        JSON.stringify({ error: "Failed to create account" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: targetEmail,
    });

    if (linkError || !linkData) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "Account created successfully. Please sign in.",
          requiresSignIn: true,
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
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  } catch (error) {
    console.error("Custom sign-up error:", error);
    return new Response(
      JSON.stringify({ error: "An unexpected error occurred" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  }
});
