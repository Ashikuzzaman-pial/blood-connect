// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "npm:@supabase/server";

console.log("Hello from Functions!");

// This endpoint uses 'publishable' | 'secret' access, apiKey is required.
// Use publishable for Client-facing, key-validated endpoints
// Use secret for Server-to-server, internal calls
export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    const { data: { user }, error: userError } =
  await ctx.supabase.auth.getUser();

if (userError || !user) {
  return Response.json(
    { error: "Unauthorized" },
    { status: 401 },
  );
}

const { data: profile, error: profileError } = await ctx.supabase
  .from("profiles")
  .select("role, account_status")
  .eq("id", user.id)
  .single();

if (
  profileError ||
  profile?.role !== "system_administrator" ||
  profile?.account_status !== "active"
) {
  return Response.json(
    { error: "Forbidden: Active System Administrator access required." },
    { status: 403 },
  );
}
if (req.method !== "POST") {
  return Response.json(
    { error: "Method not allowed" },
    { status: 405 },
  );
}

let body: {
  name?: string;
  email?: string;
  role?: string;
};

try {
  body = await req.json();
} catch {
  return Response.json(
    { error: "Invalid request body" },
    { status: 400 },
  );
}

const name = body.name?.trim();
const email = body.email?.trim().toLowerCase();
const allowedRoles = [
  "blood_bank_officer",
  "laboratory_staff",
  "inventory_officer",
  "system_administrator",
];

if (!name || !email || !body.role) {
  return Response.json(
    { error: "Name, email, and role are required." },
    { status: 400 },
  );
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  return Response.json(
    { error: "Please provide a valid email address." },
    { status: 400 },
  );
}

if (!allowedRoles.includes(body.role)) {
  return Response.json(
    { error: "Invalid staff role." },
    { status: 400 },
  );
}
const { error: expiryError } = await ctx.supabaseAdmin
  .from("staff_invitations")
  .update({ status: "expired" })
  .eq("email", email)
  .eq("status", "pending")
  .lte("expires_at", new Date().toISOString());

if (expiryError) {
  console.error("Expired invitation update failed:", expiryError);

  return Response.json(
    { error: "Unable to process existing invitations." },
    { status: 500 },
  );
}
const { data: invitation, error: invitationError } =
  await ctx.supabaseAdmin
    .from("staff_invitations")
    .insert({
      invited_full_name: name,
      email,
      role: body.role,
      invited_by: user.id,
    })
    .select("id, email, role, status, expires_at")
    .single();

if (invitationError) {
  if (invitationError.code === "23505") {
    return Response.json(
      { error: "A pending invitation already exists for this email." },
      { status: 409 },
    );
  }

  console.error("Staff invitation creation failed:", invitationError);

  return Response.json(
    { error: "Unable to create staff invitation." },
    { status: 500 },
  );
}

return Response.json(
  {
    message: "Staff invitation created successfully.",
    invitation,
  },
  { status: 201 },
);
    // Called by another service with a secret key
    // ctx.supabaseAdmin bypasses RLS — use for privileged operations
    /*
    if (ctx.authMode === "secret") {
      const { user_id } = await req.json();
      const { data } = await ctx.supabaseAdmin.auth.admin.getUserById(user_id);

      return Response.json({
        email: data?.user?.email,
      });
    }
    */

  }),
};

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/provision-staff' \
    --header 'apiKey: sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH' \
    --data '{"name":"Functions"}'

*/
