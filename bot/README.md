# Telegram-бот для новогодней открытки

Бот отправляет сообщение и кнопку Web App при команде `/start`. Кнопка открывает открытку на GitHub Pages.

## 1. Добавь файлы бота в GitHub

Добавь папку `bot` вместе с `server.mjs` и `package.json` в репозиторий `sasakozukhar/ng`. Папка `bot` не меняет настройки GitHub Pages: страница продолжает публиковаться из корня репозитория.

Если прежний токен отозван, создай новый в личном чате с `@BotFather`: `/mybots` → `@NE_KAWA_bot` → **API Token**. Не отправляй токен в чат и не публикуй его.

## 2. Разверни сервис на Render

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

Открой PowerShell на своём компьютере и выполни команды ниже. Вставь адрес Render и то же значение `WEBHOOK_SECRET`, которое указано в настройках сервиса. Токен вводится скрыто и не отправляется другим людям.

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
