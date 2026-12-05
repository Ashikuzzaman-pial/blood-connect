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

if (userError || !user || !user.email) {
  return Response.json(
    { error: "Unauthorized" },
    { status: 401 },
  );
}
const email = user.email.trim().toLowerCase();

const { data: invitation, error: invitationError } =
  await ctx.supabaseAdmin
    .from("staff_invitations")
    .select("id, email, role, invited_full_name, status, expires_at")
    .eq("email", email)
    .eq("status", "pending")
    .maybeSingle();

if (invitationError) {
  console.error("Invitation lookup failed:", invitationError);

  return Response.json(
    { error: "Unable to verify staff invitation." },
    { status: 500 },
  );
}

if (!invitation) {
  return Response.json(
    { error: "No pending staff invitation found for this Google account." },
    { status: 404 },
  );
}

if (new Date(invitation.expires_at).getTime() <= Date.now()) {
  await ctx.supabaseAdmin
    .from("staff_invitations")
    .update({ status: "expired" })
    .eq("id", invitation.id)
    .eq("status", "pending");

  return Response.json(
    { error: "This staff invitation has expired. Contact the administrator." },
    { status: 410 },
  );
}
const { data: result, error: acceptanceError } =
  await ctx.supabaseAdmin.rpc("accept_staff_invitation", {
    p_user_id: user.id,
    p_email: email,
  });

if (acceptanceError) {
  console.error("Staff invitation acceptance failed:", acceptanceError);

  return Response.json(
    { error: "Unable to accept staff invitation. Contact the administrator." },
    { status: 400 },
  );
}

return Response.json(
  {
    message: "Staff invitation accepted successfully.",
    result,
  },
  { status: 200 },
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

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/accept-staff-invitation' \
    --header 'apiKey: sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH' \
    --data '{"name":"Functions"}'

*/
