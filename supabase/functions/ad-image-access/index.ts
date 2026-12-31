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
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => {
      try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; } catch { return ""; }
    })();
    if (!url || !serviceKey) return reply(503, { error: "image_service_unavailable" });

    const payload = await req.json().catch(() => ({}));
    const batchRequest = Array.isArray(payload.paths);
    const requested = batchRequest
      ? payload.paths.filter((value: unknown): value is string => typeof value === "string")
      : typeof payload.path === "string" ? [payload.path] : [];
    if (!requested.length || requested.length > 50) return reply(400, { error: "invalid_image_paths" });

    const paths = [...new Set(requested)];
    const parsed = paths.map((path: string) => ({
      path,
      match: path.match(/^([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/([A-Za-z0-9_-]+\.(?:webp|jpe?g|png))$/i),
    })).filter((entry: {path:string;match:RegExpMatchArray|null}) => entry.match !== null);
    if (!parsed.length) return batchRequest
      ? reply(404, { error: "image_not_found" })
      : reply(400, { error: "invalid_image_path" });

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const adIds = [...new Set(parsed.map((entry: {path:string;match:RegExpMatchArray|null}) => entry.match![1]))];
    const { data: ads, error: adsError } = await admin.from("ads")
      .select("id, owner_id, status, image_paths").in("id", adIds);
    if (adsError || !ads) return reply(404, { error: "image_not_found" });

    let userId: string | null = null;
    let isAdmin = false;
    const bearer = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
    if (bearer && bearer !== serviceKey) {
      const { data } = await admin.auth.getUser(bearer);
      if (data?.user) {
        userId = data.user.id;
        isAdmin = data.user.app_metadata?.role === "admin";
      }
    }

    type AdImageAccessRow = {id:string;owner_id:string|null;status:string;image_paths:unknown};
    const adById = new Map<string,AdImageAccessRow>(ads.map((ad: AdImageAccessRow) => [ad.id, ad] as const));
    const authorizedPaths = parsed.filter((entry: {path:string;match:RegExpMatchArray|null}) => {
      const ad = adById.get(entry.match![1]) as {owner_id:string|null;status:string;image_paths:unknown}|undefined;
      return !!ad && Array.isArray(ad.image_paths) && ad.image_paths.includes(entry.path) &&
        (ad.status === "approved" || (!!userId && ad.owner_id === userId) || isAdmin);
    }).map((entry: {path:string}) => entry.path);
    if (!authorizedPaths.length) return reply(404, { error: "image_not_found" });

    const { data: signed, error: signError } = await admin.storage.from("ad-images").createSignedUrls(authorizedPaths, 3600);
    if (signError || !Array.isArray(signed)) return reply(404, { error: "image_not_found" });
    const signedUrls = signed.filter((item: {path?:string;signedUrl?:string}) =>
      typeof item.path === "string" && typeof item.signedUrl === "string"
    ).map((item: {path:string;signedUrl:string}) => ({ path: item.path, signedUrl: item.signedUrl }));
    if (!signedUrls.length) return reply(404, { error: "image_not_found" });

    if (!batchRequest) {
      const single = signedUrls.find((item: {path:string}) => item.path === paths[0]);
      if (!single) return reply(404, { error: "image_not_found" });
      return reply(200, { signedUrl: single.signedUrl, expiresIn: 3600 });
    }
    return reply(200, { signedUrls, expiresIn: 3600 });
  } catch {
    return reply(400, { error: "invalid_request" });
  }
});
