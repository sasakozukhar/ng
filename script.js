const snowContainer = document.querySelector(".snow");
const openButton = document.querySelector("#open-letter");
const cover = document.querySelector("#cover");
const letter = document.querySelector("#letter");
const openingEffect = document.querySelector("#opening-effect");
const envelope = document.querySelector("#envelope");
const toast = document.querySelector("#toast");
const copyButton = document.querySelector("#copy-greeting");
const telegram = window.Telegram?.WebApp;

telegram?.ready();
telegram?.expand();
const supportsTelegramNavigation = telegram?.isVersionAtLeast("6.1") ?? false;
if (supportsTelegramNavigation) {
    telegram.setHeaderColor("#101b26");
    telegram.setBackgroundColor("#101b26");
}

for (let index = 0; index < 36; index += 1) {
    const snowflake = document.createElement("span");
    snowflake.className = "snowflake";
    snowflake.style.left = Math.random() * 100 + "%";
    snowflake.style.setProperty("--size", 2 + Math.random() * 4 + "px");
    snowflake.style.setProperty("--duration", 8 + Math.random() * 12 + "s");
    snowflake.style.setProperty("--delay", Math.random() * -18 + "s");
    snowContainer.append(snowflake);
}

openButton.addEventListener("click", () => {
    openButton.disabled = true;
    openingEffect.classList.add("is-active");
    openingEffect.setAttribute("aria-hidden", "false");
});

envelope.addEventListener("animationend", (event) => {
    if (event.animationName !== "envelope-open") return;
    cover.classList.add("hidden");
    letter.classList.remove("hidden");
    letter.setAttribute("aria-hidden", "false");
    openingEffect.classList.remove("is-active");
    openingEffect.setAttribute("aria-hidden", "true");
    if (supportsTelegramNavigation) telegram.BackButton.show();
    window.scrollTo({ top: 0, behavior: "smooth" });
});

if (supportsTelegramNavigation) {
    telegram.BackButton.onClick(() => {
          if (letter.classList.contains("hidden")) return;
          letter.classList.add("hidden");
          letter.setAttribute("aria-hidden", "true");
          cover.classList.remove("hidden");
          openButton.disabled = false;
          telegram.BackButton.hide();
          window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

document.querySelectorAll(".wish-card").forEach((card) => {
    card.addEventListener("click", () => {
          card.setAttribute("aria-expanded", String(card.getAttribute("aria-expanded") !== "true"));
    });
});

copyButton.addEventListener("click", async () => {
    const greeting = "С Новым годом, моя хорошая! Пусть в новом году будет побольше радости, " +
          "тёплых людей рядом и мечт, которые сбываются. Спасибо, что ты есть в моей жизни. " +
          "Очень тебя ценю и крепко обнимаю! ♡";
    try {
          await navigator.clipboard.writeText(greeting);
          toast.textContent = "Поздравление скопировано — можно отправлять ♡";
    } catch (error) {
          toast.textContent = "Не удалось скопировать автоматически — выдели и скопируй текст вручную.";
          console.error("Не удалось скопировать поздравление:", error);
    }
});
