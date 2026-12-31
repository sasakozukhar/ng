const WEBHOOK_PATH = "/telegram-webhook";
const MAX_BODY_SIZE = 1024 * 1024;
const WEB_APP_VERSION = "20261230-ginger";

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/healthz") {
      return jsonResponse(200, { status: "ok" });
    }

    if (request.method !== "POST" || url.pathname !== WEBHOOK_PATH) {
      return jsonResponse(404, { error: "Not found" });
    }

    if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET || !env.WEB_APP_URL) {
      return jsonResponse(500, { error: "Worker configuration is incomplete" });
    }

    if (!/^[A-Za-z0-9_-]{1,256}$/.test(env.WEBHOOK_SECRET)) {
      return jsonResponse(500, { error: "WEBHOOK_SECRET is invalid" });
    }

    if (request.headers.get("x-telegram-bot-api-secret-token") !== env.WEBHOOK_SECRET) {
      return jsonResponse(401, { error: "Unauthorized" });
    }

    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_BODY_SIZE) {
      return jsonResponse(413, { error: "Request body is too large" });
    }

    let update;
    try {
      update = JSON.parse(body);
    } catch {
      return jsonResponse(400, { error: "Invalid JSON" });
    }

    const message = update.message;
    const isStartCommand =
      typeof message?.text === "string" &&
      /^\/start(?:@\w+)?(?:\s|$)/.test(message.text);

    if (message?.chat?.type !== "private" || !isStartCommand) {
      return jsonResponse(200, { ok: true });
    }

    let webAppUrl;
    try {
      webAppUrl = new URL(env.WEB_APP_URL);
    } catch {
      return jsonResponse(500, { error: "WEB_APP_URL is invalid" });
    }

    if (webAppUrl.protocol !== "https:") {
      return jsonResponse(500, { error: "WEB_APP_URL must use HTTPS" });
    }
    webAppUrl.searchParams.set("v", WEB_APP_VERSION);

    let telegramResponse;
    try {
      telegramResponse = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: message.chat.id,
          text: "С Новым годом, дорогая! 🎄✨ Для тебя приготовлен маленький сюрприз — нажми на кнопку ниже 💌",
          reply_markup: {
            inline_keyboard: [[{
              text: "Открыть подарок",
              web_app: { url: webAppUrl.href },
            }]],
          },
        }),
      });
    } catch {
      return jsonResponse(502, { error: "Telegram API request failed" });
    }

    let telegramResult;
    try {
      telegramResult = await telegramResponse.json();
    } catch {
      return jsonResponse(502, { error: "Telegram API returned an invalid response" });
    }

    if (!telegramResponse.ok || !telegramResult.ok) {
      return jsonResponse(502, { error: "Telegram sendMessage failed" });
    }

    return jsonResponse(200, { ok: true });
  },
};
