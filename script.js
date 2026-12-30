const snowContainer = document.querySelector(".snow");
const openButton = document.querySelector("#open-letter");
const cover = document.querySelector("#cover");
const letter = document.querySelector("#letter");
const openingEffect = document.querySelector("#opening-effect");
const envelope = document.querySelector("#envelope");
const toast = document.querySelector("#toast");
const copyButton = document.querySelector("#copy-greeting");
const soundToggle = document.querySelector("#sound-toggle");
const telegram = window.Telegram?.WebApp;

let audioContext;
let ambientGain;
let ambientNodes = [];
let melodyGain;
let melodyOscillator;
let melodyTimer;
let melodyIndex = 0;
const melodyNotes = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 440];

function createAmbientSound() {
  if (audioContext) {
    return;
  }

  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) {
    soundToggle.hidden = true;
    return;
  }

  audioContext = new AudioContext();
  ambientGain = audioContext.createGain();
  ambientGain.gain.value = 0;
  ambientGain.connect(audioContext.destination);

  melodyOscillator = audioContext.createOscillator();
  melodyGain = audioContext.createGain();
  melodyOscillator.type = "triangle";
  melodyOscillator.frequency.value = melodyNotes[0];
  melodyGain.gain.value = 0;
  melodyOscillator.connect(melodyGain);
  melodyGain.connect(ambientGain);
  melodyOscillator.start();

  const chordFilter = audioContext.createBiquadFilter();
  chordFilter.type = "lowpass";
  chordFilter.frequency.value = 620;
  chordFilter.Q.value = 0.7;
  chordFilter.connect(ambientGain);

  [146.83, 220, 293.66].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const oscillatorGain = audioContext.createGain();
    oscillator.type = index === 1 ? "triangle" : "sine";
    oscillator.frequency.value = frequency;
    oscillator.detune.value = index * 3 - 3;
    oscillatorGain.gain.value = 0.03 / (index + 1);
    oscillator.connect(oscillatorGain);
    oscillatorGain.connect(chordFilter);
    oscillator.start();
    ambientNodes.push(oscillator);
  });

  const lfo = audioContext.createOscillator();
  const lfoGain = audioContext.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 55;
  lfo.connect(lfoGain);
  lfoGain.connect(chordFilter.frequency);
  lfo.start();
  ambientNodes.push(lfo);

  const noiseBuffer = audioContext.createBuffer(
    1,
    audioContext.sampleRate * 4,
    audioContext.sampleRate,
  );
  const noiseData = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noiseData.length; index += 1) {
    noiseData[index] = (Math.random() * 2 - 1) * 0.18;
  }

  const noise = audioContext.createBufferSource();
  const noiseFilter = audioContext.createBiquadFilter();
  const noiseGain = audioContext.createGain();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  noiseFilter.type = "lowpass";
  noiseFilter.frequency.value = 240;
  noiseGain.gain.value = 0.004;
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(ambientGain);
  noise.start();
  ambientNodes.push(noise);

}

function playMelodyNote() {
  const now = audioContext.currentTime;
  melodyOscillator.frequency.setTargetAtTime(
    melodyNotes[melodyIndex],
    now,
    0.025,
  );
  melodyGain.gain.cancelScheduledValues(now);
  melodyGain.gain.setValueAtTime(0.0001, now);
  melodyGain.gain.exponentialRampToValueAtTime(0.2, now + 0.04);
  melodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
  melodyIndex = (melodyIndex + 1) % melodyNotes.length;
}

async function startAmbientSound() {
  createAmbientSound();
  if (!audioContext || !ambientGain) {
    return;
  }

  await audioContext.resume();
  const now = audioContext.currentTime;
  ambientGain.gain.cancelScheduledValues(audioContext.currentTime);
  ambientGain.gain.setValueAtTime(ambientGain.gain.value, now);
  ambientGain.gain.linearRampToValueAtTime(0.72, now + 1);
  if (!melodyTimer) {
    playMelodyNote();
    melodyTimer = window.setInterval(playMelodyNote, 760);
  }
  soundToggle.setAttribute("aria-pressed", "true");
  soundToggle.setAttribute("aria-label", "Выключить музыку");
}

async function stopAmbientSound() {
  if (!audioContext || !ambientGain) {
    return;
  }

  ambientGain.gain.cancelScheduledValues(audioContext.currentTime);
  ambientGain.gain.setValueAtTime(
    ambientGain.gain.value,
    audioContext.currentTime,
  );
  ambientGain.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.7);
  window.clearInterval(melodyTimer);
  melodyTimer = undefined;
  soundToggle.setAttribute("aria-pressed", "false");
  soundToggle.setAttribute("aria-label", "Включить музыку");
}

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
  snowflake.style.left = `${Math.random() * 100}%`;
  snowflake.style.setProperty("--size", `${2 + Math.random() * 4}px`);
  snowflake.style.setProperty("--duration", `${8 + Math.random() * 12}s`);
  snowflake.style.setProperty("--delay", `${Math.random() * -18}s`);
  snowContainer.append(snowflake);
}

openButton.addEventListener("click", async () => {
  openButton.disabled = true;
  try {
    await startAmbientSound();
  } catch (error) {
    console.error("Не удалось включить музыку:", error);
    soundToggle.setAttribute("aria-pressed", "false");
    soundToggle.setAttribute("aria-label", "Включить музыку");
    toast.textContent = "Если музыка не слышна, нажми на значок звука внизу.";
  }
  openingEffect.classList.add("is-active");
  openingEffect.setAttribute("aria-hidden", "false");
});

soundToggle.addEventListener("click", async () => {
  try {
    if (soundToggle.getAttribute("aria-pressed") === "true") {
      await stopAmbientSound();
    } else {
      await startAmbientSound();
    }
  } catch (error) {
    console.error("Не удалось переключить музыку:", error);
    soundToggle.setAttribute("aria-pressed", "false");
    soundToggle.setAttribute("aria-label", "Включить музыку");
    toast.textContent = "Не удалось включить музыку. Попробуй нажать ещё раз.";
  }
});

envelope.addEventListener("animationend", (event) => {
  if (event.animationName !== "envelope-open") {
    return;
  }

  cover.classList.add("hidden");
  letter.classList.remove("hidden");
  letter.setAttribute("aria-hidden", "false");
  openingEffect.classList.remove("is-active");
  openingEffect.setAttribute("aria-hidden", "true");
  if (supportsTelegramNavigation) {
    telegram.BackButton.show();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
});

if (supportsTelegramNavigation) {
  telegram.BackButton.onClick(() => {
    if (letter.classList.contains("hidden")) {
      return;
    }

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
    const isExpanded = card.getAttribute("aria-expanded") === "true";
    card.setAttribute("aria-expanded", String(!isExpanded));
  });
});

copyButton.addEventListener("click", async () => {
  const greeting =
    "С Новым годом, моя хорошая! Пусть в новом году будет побольше радости, " +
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
