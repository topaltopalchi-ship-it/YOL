import { Svix } from "svix";

const SVIX_API_KEY = String(process.env.SVIX_API_KEY || "").trim();
const SVIX_APP_ID = String(process.env.SVIX_APP_ID || "yol-api").trim();
const svix = SVIX_API_KEY ? new Svix(SVIX_API_KEY) : null;

export function webhooksEnabled() {
  return Boolean(svix);
}

// Sends a Standard Webhooks-compliant event through Svix. Retries and delivery
// logs are handled by Svix; failures are logged and never block the API response.
export async function sendWebhook(eventType, payload, eventId) {
  if (!svix) return { sent: false, skipped: true };
  try {
    const message = await svix.message.create(SVIX_APP_ID, {
      eventType,
      payload,
      ...(eventId ? { eventId } : {})
    });
    return { sent: true, id: message.id };
  } catch (error) {
    console.error(`Svix webhook delivery failed for ${eventType}:`, error?.message || error);
    return { sent: false };
  }
}
