import { createClient } from "https://esm.sh/@supabase/supabase-js@2.118.0";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Content-Type": "application/json" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET" && req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const match = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i);
  if (!match) return reply({ error: "Authentication required" }, 401);
  const url = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; } catch { return ""; } })();
  if (!url || !serviceKey) return reply({ error: "Server configuration unavailable" }, 500);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: authError } = await admin.auth.getUser(match[1]);
  const user = userData?.user;
  if (authError || !user || user.app_metadata?.role !== "admin") return reply({ error: "Admin access required" }, 403);
  if (req.method === "GET") {
    const { data, error } = await admin.rpc("list_admin_security_events", { p_limit: 100 });
    if (error) return reply({ error: "Could not load security events" }, 500);
    return reply({ events: data || [] });
  }
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON" }, 400); }
  const eventType = body.event_type, authMethod = body.auth_method ?? null, reason = body.reason ?? null;
  if (!["login_success", "session_restored", "logout"].includes(String(eventType))) return reply({ error: "Invalid event type" }, 400);
  if (authMethod !== null && !["password", "passkey"].includes(String(authMethod))) return reply({ error: "Invalid authentication method" }, 400);
  if (reason !== null && !["manual", "idle", "remote"].includes(String(reason))) return reply({ error: "Invalid logout reason" }, 400);
  const { error } = await admin.rpc("record_admin_security_event", { p_actor_id: user.id, p_event_type: eventType, p_auth_method: authMethod, p_reason: reason });
  if (error) return reply({ error: "Could not record security event" }, 500);
  return reply({ ok: true });
});
