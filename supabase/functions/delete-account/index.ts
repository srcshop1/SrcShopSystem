import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse, optionsResponse } from "../_shared/cors.ts";
import { admin, requireUser } from "../_shared/supabase.ts";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "UNKNOWN_ERROR";
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return optionsResponse();
  if (request.method !== "POST") {
    return jsonResponse({ error: "METHOD_NOT_ALLOWED" }, 405);
  }

  try {
    const user = await requireUser(request);
    const body = await request.json().catch(() => ({}));
    const password = typeof body.password === "string" ? body.password : "";
    const confirmUsername = typeof body.confirmUsername === "string"
      ? body.confirmUsername.trim().toLowerCase()
      : "";

    if (!password || password.length > 200 || !confirmUsername) {
      return jsonResponse({
        error: "CONFIRMATION_REQUIRED",
        message: "Kullanıcı adını ve mevcut şifreni girmen gerekiyor.",
      }, 400);
    }

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("username")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) throw profileError;
    if (!profile || profile.username.toLowerCase() !== confirmUsername) {
      return jsonResponse({
        error: "CONFIRMATION_MISMATCH",
        message: "Kullanıcı adı doğrulanamadı.",
      }, 400);
    }

    const email = user.email;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!email || !anonKey) {
      return jsonResponse({
        error: "PASSWORD_REAUTH_UNAVAILABLE",
        message: "Bu hesap için parola ile yeniden doğrulama kullanılamıyor.",
      }, 400);
    }

    // A valid access token alone is not enough: deletion also requires a fresh
    // password check through the public Auth endpoint.
    const authClient = createClient(Deno.env.get("SUPABASE_URL")!, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: passwordError } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (passwordError) {
      return jsonResponse({
        error: "PASSWORD_REAUTH_FAILED",
        message: "Şifre doğrulanamadı; hesap silinmedi.",
      }, 401);
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) throw deleteError;

    return new Response(JSON.stringify({ deleted: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
    });
  } catch (error) {
    if (errorMessage(error) === "AUTHENTICATION_REQUIRED") {
      return jsonResponse({ error: "AUTHENTICATION_REQUIRED" }, 401);
    }
    console.error("delete-account failed", error);
    return jsonResponse({ error: "ACCOUNT_DELETE_FAILED" }, 500);
  }
});
