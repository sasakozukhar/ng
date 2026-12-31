# Telegram-бот для новогодней открытки

Бот отправляет сообщение и кнопку Web App при команде `/start`. Кнопка открывает открытку на GitHub Pages.

## 1. Файлы бота

Файлы бота находятся в папке `bot` репозитория `sasakozukhar/ng`. Папка `bot` не меняет настройки GitHub Pages: страница продолжает публиковаться из корня репозитория.

Если прежний токен отозван, создай новый в личном чате с `@BotFather`: `/mybots` → `@NE_KAWA_bot` → **API Token**. Не отправляй токен в чат и не публикуй его.

## 2. Разверни сервис

Можно оставить Render или использовать Cloudflare Workers. Бесплатный Render засыпает после простоя; Worker подходит, если нужна обработка webhook без постоянно работающего сервера.

### Вариант A: Cloudflare Workers

1. Войди в [Cloudflare](https://dash.cloudflare.com/) и открой **Workers & Pages** → **Create application** → **From Git repository**.
2. Подключи репозиторий `sasakozukhar/ng` и укажи корневую папку `bot`. Команда сборки — `npm install`, команда деплоя — `npm run deploy`.
3. В настройках Worker открой **Settings** → **Variables and Secrets** и добавь:
   - `BOT_TOKEN` — токен от `@BotFather`, именно как **Secret**;
   - `WEBHOOK_SECRET` — случайная строка из латинских букв, цифр, `_` или `-` (1–256 символов), тоже как **Secret**. Для генерации в PowerShell: `[guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")`;
   - `WEB_APP_URL` — `https://sasakozukhar.github.io/ng/` как обычную переменную.
4. Дождись деплоя и скопируй HTTPS-адрес Worker вида `https://имя.аккаунт.workers.dev`.
5. Проверь в браузере адрес `https://имя.аккаунт.workers.dev/healthz`: должен появиться ответ `{"status":"ok"}`.

Worker ещё не получает сообщения бота, пока Telegram webhook не переключён на его адрес. Для переключения используй раздел 3 ниже. Старый Render-сервис пока не удаляй.

### Вариант B: Render

1. Войди или зарегистрируйся на [render.com](https://render.com/).
2. Создай **New → Web Service** и подключи репозиторий `sasakozukhar/ng`.
3. Укажи **Root Directory** `bot`, **Build Command** `npm install`, **Start Command** `npm start`.
4. В настройках сервиса добавь переменные окружения:
   - `BOT_TOKEN` — новый токен, полученный у `@BotFather`;
   - `WEB_APP_URL` — `https://sasakozukhar.github.io/ng/`;
   - `WEBHOOK_SECRET` — случайная строка из латинских букв, цифр, `_` или `-` (1–256 символов). Её можно создать в PowerShell командой `[guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")`.
5. Нажми **Deploy** и дождись, пока сервис станет доступен. Скопируй его HTTPS-адрес вида `https://имя-сервиса.onrender.com`.

Не публикуй `BOT_TOKEN` и не добавляй его в файлы репозитория.

## 3. Подключи webhook к Telegram

Открой PowerShell на своём компьютере и выполни команды ниже. В `$serviceUrl` вставь адрес выбранного сервиса: Render или Cloudflare Worker. Введи то же значение `WEBHOOK_SECRET`, которое сохранил в настройках сервиса. Токен вводится скрыто; не отправляй его в чат и не публикуй.

```powershell
$tokenSecure = Read-Host "Вставь токен из BotFather" -AsSecureString
$tokenPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($tokenSecure)
try {
  $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($tokenPointer)
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($tokenPointer)
}
$serviceUrl = Read-Host "Вставь HTTPS-адрес сервиса Render"
$webhookSecret = Read-Host "Вставь WEBHOOK_SECRET из Render"
$body = @{
  url = "$($serviceUrl.TrimEnd('/'))/telegram-webhook"
  secret_token = $webhookSecret
  allowed_updates = @("message")
} | ConvertTo-Json
Invoke-RestMethod -Method Post `
  -Uri "https://api.telegram.org/bot$token/setWebhook" `
  -ContentType "application/json" `
  -Body $body
Remove-Variable token, tokenSecure, webhookSecret
```

В успешном ответе Telegram будет `ok: true`. После этого открой чат с ботом и отправь `/start`.


### Текущая конфигурация Cloudflare Builds

Для подключённого Worker выбери репозиторий `sasakozukhar/ng`, ветку `main` и root directory `/bot`. Build command оставь пустым, Deploy command — `npx wrangler deploy`. Cloudflare запускает первый билд при следующем коммите.
