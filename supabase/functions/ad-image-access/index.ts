import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return reply(503, { error: "image_service_unavailable" });

    const payload = await req.json().catch(() => ({}));
    const path = typeof payload.path === "string" ? payload.path : "";
    const match = path.match(/^([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/([A-Za-z0-9_-]+\.(?:webp|jpe?g|png))$/i);
    if (!match) return reply(400, { error: "invalid_image_path" });

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: ad, error: adError } = await admin.from("ads")
      .select("id, owner_id, status, image_paths").eq("id", match[1]).maybeSingle();
    if (adError || !ad || !Array.isArray(ad.image_paths) || !ad.image_paths.includes(path)) {\n      return reply(404, { error: "image_not_found" });\n    }

    let userId: string | null = null;
    let isAdmin = false;
    const bearer = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
    if (bearer && bearer !== anonKey && bearer !== serviceKey) {
      const caller = createClient(url, anonKey, {
        global: { headers: { Authorization: "Bearer " + bearer } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data } = await caller.auth.getUser(bearer);
      if (data?.user) {
        userId = data.user.id;
        isAdmin = data.user.app_metadata?.role === "admin";
      }
    }

    const allowed = ad.status === "approved" || (!!userId && ad.owner_id === userId) || isAdmin;
    if (!allowed) return reply(404, { error: "image_not_found" });

    const { data: signed, error: signError } = await admin.storage.from("ad-images").createSignedUrl(path, 3600);
    if (signError || !signed?.signedUrl) return reply(404, { error: "image_not_found" });
    return reply(200, { signedUrl: signed.signedUrl, expiresIn: 3600 });
  } catch {
    return reply(400, { error: "invalid_request" });
  }
});
