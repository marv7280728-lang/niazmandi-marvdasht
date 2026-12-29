import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

const cors = {
  "Access-Control-Allow-Origin": "https://marv7280728-lang.github.io",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Vary": "Origin",
};
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

function b64urlBytes(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const raw = atob(base64);
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
function bytesB64url(value: Uint8Array): string {
  let raw = "";
  for (const byte of value) raw += String.fromCharCode(byte);
  return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function vapidJwk(publicKey: string, privateKey: string) {
  const point = b64urlBytes(publicKey);
  const scalar = b64urlBytes(privateKey);
  if (point.length !== 65 || point[0] !== 4 || scalar.length !== 32) throw new Error("VAPID key material is invalid");
  const x = bytesB64url(point.slice(1, 33));
  const y = bytesB64url(point.slice(33, 65));
  return {
    publicKey: { kty: "EC", crv: "P-256", alg: "ES256", x, y, key_ops: ["verify"], ext: true },
    privateKey: { kty: "EC", crv: "P-256", alg: "ES256", x, y, d: bytesB64url(scalar), key_ops: ["sign"], ext: true },
  };
}
function equalSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function allowedEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase();
    return u.protocol === "https:" && (
      host === "fcm.googleapis.com" ||
      host === "web.push.apple.com" ||
      host === "push.services.mozilla.com" ||
      host.endsWith(".push.services.mozilla.com") ||
      host.endsWith(".notify.windows.com")
    );
  } catch { return false; }
}
async function getConfig() {
  const { data, error } = await admin.rpc("get_webpush_config");
  if (error || !data || typeof data !== "object") {
    console.error("Web Push config RPC failed:", error?.message || "empty config response");
    throw new Error("Push configuration is unavailable");
  }
  return data as { vapid_public: string; vapid_private: string; webhook_secret: string; subject: string; site_url: string };
}
async function userFromRequest(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error ? null : data.user;
}
async function sendToRecipient(config: Awaited<ReturnType<typeof getConfig>>, messageId: string, recipientId: string) {
  const { data: message, error: messageError } = await admin.from("ad_messages")
    .select("id,conversation_id,sender_id").eq("id", messageId).maybeSingle();
  if (messageError || !message) return { sent: 0, removed: 0, skipped: true };
  const { data: conversation, error: conversationError } = await admin.from("ad_conversations")
    .select("id,buyer_id,seller_id,ads(title)").eq("id", message.conversation_id).maybeSingle();
  if (conversationError || !conversation) return { sent: 0, removed: 0, skipped: true };
  const expectedRecipient = message.sender_id === conversation.buyer_id
    ? conversation.seller_id
    : message.sender_id === conversation.seller_id ? conversation.buyer_id : null;
  if (!expectedRecipient || expectedRecipient !== recipientId) return { sent: 0, removed: 0, skipped: true };

  const { data: subscriptions, error: subscriptionError } = await admin.from("webpush_subscriptions")
    .select("id,endpoint,keys").eq("user_id", recipientId).limit(20);
  if (subscriptionError) throw new Error("Unable to read push subscriptions");
  if (!subscriptions?.length) return { sent: 0, removed: 0, skipped: false };

  const keys = await webpush.importVapidKeys(vapidJwk(config.vapid_public, config.vapid_private), { extractable: false });
  const appServer = await webpush.ApplicationServer.new({ contactInformation: config.subject, vapidKeys: keys });
  const ad = Array.isArray(conversation.ads) ? conversation.ads[0] : conversation.ads;
  const adTitle = ad?.title ? String(ad.title).slice(0, 70) : "";
  const payload = JSON.stringify({
    title: "پیام جدید در نیازمندی مرودشت",
    body: adTitle ? "درباره آگهی «" + adTitle + "» پیام جدید دارید." : "یک پیام جدید دریافت کردید. برای مشاهده وارد برنامه شوید.",
    icon: new URL("./icons/icon.svg", config.site_url).href,
    badge: new URL("./icons/icon.svg", config.site_url).href,
    tag: "conversation-" + conversation.id,
    conversationId: conversation.id,
    url: "./?openMessages=1&conversation=" + encodeURIComponent(conversation.id),
  });
  let sent = 0, removed = 0;
  for (const sub of subscriptions) {
    try {
      const subscriber = appServer.subscribe({
        endpoint: sub.endpoint,
        keys: { p256dh: String(sub.keys?.p256dh || ""), auth: String(sub.keys?.auth || "") },
      });
      await subscriber.pushTextMessage(payload, { ttl: 60 });
      sent++;
    } catch (error) {
      const gone = Boolean(error && typeof error === "object" &&
        "isGone" in error && typeof (error as { isGone?: unknown }).isGone === "function" &&
        (error as { isGone: () => boolean }).isGone());
      if (gone) {
        await admin.from("webpush_subscriptions").delete().eq("id", sub.id);
        removed++;
      } else {
        console.error("Web Push delivery failed; subscription retained.");
      }
    }
  }
  return { sent, removed, skipped: false };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
  try {
    const body = await req.json();
    const config = await getConfig();

    if (body?.action === "subscribe" || body?.action === "unsubscribe") {
      const user = await userFromRequest(req);
      if (!user) return Response.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401, headers: cors });
      if (body.action === "subscribe") {
        const sub = body.subscription;
        if (!allowedEndpoint(sub?.endpoint) || !sub?.keys?.p256dh || !sub?.keys?.auth) {
          return Response.json({ error: "اشتراک اعلان معتبر نیست." }, { status: 400, headers: cors });
        }
        const { error } = await admin.from("webpush_subscriptions").upsert({
          user_id: user.id,
          endpoint: sub.endpoint,
          keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) },
          expiration_time: Number.isFinite(sub.expirationTime) ? sub.expirationTime : null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "endpoint" });
        if (error) throw new Error("ذخیره اشتراک اعلان ناموفق بود.");
        return Response.json({ success: true, subscribed: true }, { headers: cors });
      }
      const endpoint = body.endpoint;
      if (!allowedEndpoint(endpoint)) return Response.json({ error: "نشانی اشتراک معتبر نیست." }, { status: 400, headers: cors });
      const { error } = await admin.from("webpush_subscriptions").delete().eq("user_id", user.id).eq("endpoint", endpoint);
      if (error) throw new Error("غیرفعال‌سازی اعلان ناموفق بود.");
      return Response.json({ success: true, subscribed: false }, { headers: cors });
    }

    if (body?.action === "health") {
      const supplied = req.headers.get("x-webhook-secret") || "";
      if (!equalSecret(supplied, config.webhook_secret)) {
        return Response.json({ error: "Unauthorized" }, { status: 401, headers: cors });
      }
      const keys = await webpush.importVapidKeys(vapidJwk(config.vapid_public, config.vapid_private), { extractable: false });
      await webpush.ApplicationServer.new({ contactInformation: config.subject, vapidKeys: keys });
      return Response.json({ success: true, vapid_ready: true }, { headers: cors });
    }

    if (body?.action === "deliver") {
      const supplied = req.headers.get("x-webhook-secret") || "";
      if (!equalSecret(supplied, config.webhook_secret)) {
        return Response.json({ error: "Unauthorized" }, { status: 401, headers: cors });
      }
      if (typeof body.message_id !== "string" || typeof body.recipient_id !== "string") {
        return Response.json({ error: "Invalid delivery payload" }, { status: 400, headers: cors });
      }
      const result = await sendToRecipient(config, body.message_id, body.recipient_id);
      return Response.json({ success: true, ...result }, { headers: cors });
    }
    return Response.json({ error: "Unknown action" }, { status: 400, headers: cors });
  } catch (error) {
    console.error("Web Push request failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ error: "عملیات اعلان انجام نشد." }, { status: 500, headers: cors });
  }
});
