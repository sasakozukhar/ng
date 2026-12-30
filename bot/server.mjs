import http from "node:http";

const { BOT_TOKEN, WEBHOOK_SECRET, WEB_APP_URL } = process.env;
const PORT = Number(process.env.PORT ?? 3000);
const WEBHOOK_PATH = "/telegram-webhook";
const MAX_BODY_SIZE = 1024 * 1024;

if (!BOT_TOKEN || !WEBHOOK_SECRET || !WEB_APP_URL) {
   throw new Error("Set BOT_TOKEN, WEBHOOK_SECRET, and WEB_APP_URL.");
}

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
   throw new Error("PORT must be a valid TCP port.");
}

if (!/^[A-Za-z0-9_-]{1,256}$/.test(WEBHOOK_SECRET)) {
   throw new Error("WEBHOOK_SECRET must be 1-256 letters, digits, underscores, or hyphens.");
}

const webAppUrl = new URL(WEB_APP_URL);
if (webAppUrl.protocol !== "https:") {
   throw new Error("WEB_APP_URL must use HTTPS.");
}

async function readJson(request) {
   const chunks = [];
   let size = 0;

   for await (const chunk of request) {
        size += chunk.length;
        if (size > MAX_BODY_SIZE) {
               throw new Error("Request body is too large.");
        }
        chunks.push(chunk);
   }

   return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function sendGreeting(chatId) {
   const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
               chat_id: chatId,
               text: "С Новым годом, дорогая! 🎄✨ Для тебя приготовлен маленький сюрприз — нажми на кнопку ниже 💌",
               reply_markup: {
                        inline_keyboard: [[{
                                   text: "Открыть подарок",
                                   web_app: { url: webAppUrl.href },
                        }]],
               },
        }),
        signal: AbortSignal.timeout(10_000),
   });

   const result = await response.json();
   if (!response.ok || !result.ok) {
        throw new Error(`Telegram sendMessage failed with HTTP ${response.status}.`);
   }
}

function sendJson(response, statusCode, body) {
   response.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
   response.end(JSON.stringify(body));
}

const server = http.createServer(async (request, response) => {
   if (request.method === "GET" && request.url === "/healthz") {
        sendJson(response, 200, { status: "ok" });
        return;
   }

   if (request.method !== "POST" || request.url !== WEBHOOK_PATH) {
        sendJson(response, 404, { error: "Not found" });
        return;
   }

   if (request.headers["x-telegram-bot-api-secret-token"] !== WEBHOOK_SECRET) {
        sendJson(response, 401, { error: "Unauthorized" });
        return;
   }

   try {
        const update = await readJson(request);
        const message = update.message;
        const isStartCommand =
               typeof message?.text === "string" &&
               /^\/start(?:@\w+)?(?:\s|$)/.test(message.text);

        if (message?.chat?.type === "private" && isStartCommand) {
               await sendGreeting(message.chat.id);
        }

        sendJson(response, 200, { ok: true });
   } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error("Telegram update processing failed:", message.replaceAll(BOT_TOKEN, "[redacted]"));
        sendJson(response, 500, { error: "Update processing failed" });
   }
});

server.listen(PORT, "0.0.0.0", () => {
   console.log(`Telegram bot webhook listening on port ${PORT}.`);
});
