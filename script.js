const snowContainer = document.querySelector(".snow");
const openButton = document.querySelector("#open-letter");
const cover = document.querySelector("#cover");
const letter = document.querySelector("#letter");
const openingEffect = document.querySelector("#opening-effect");
const envelope = document.querySelector("#envelope");
const toast = document.querySelector("#toast");
const copyButton = document.querySelector("#copy-greeting");
const surpriseButton = document.querySelector("#reveal-surprise");
const surpriseLetter = document.querySelector("#surprise-letter");
const finalSurprise = document.querySelector(".final-surprise");
const soundToggle = document.querySelector("#sound-toggle");
const telegram = window.Telegram?.WebApp;

let audioContext;
let ambientGain;
let ambientNodes = [];
let melodyBus;
let melodyTimer;
let melodyIndex = 0;
const melodyNotes = [
  587.33, 659.25, 783.99, 659.25,
  587.33, 493.88, 440, 493.88,
  587.33, 783.99, 659.25, 587.33,
  493.88, 440, 392, 440,
];
const padChords = [
  [146.83, 220, 293.66, 369.99],
  [123.47, 185, 246.94, 293.66],
  [98, 146.83, 196, 246.94],
  [110, 164.81, 220, 293.66],
];
let padOscillators = [];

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

  melodyBus = audioContext.createGain();
  melodyBus.gain.value = 0.55;
  melodyBus.connect(ambientGain);

  const echo = audioContext.createDelay(1);
  const echoOutput = audioContext.createGain();
  const echoFeedback = audioContext.createGain();
  echo.delayTime.value = 0.48;
  echoOutput.gain.value = 0.34;
  echoFeedback.gain.value = 0.32;
  melodyBus.connect(echo);
  echo.connect(echoOutput);
  echoOutput.connect(ambientGain);
  echoOutput.connect(echoFeedback);
  echoFeedback.connect(echo);

  const padFilter = audioContext.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 900;
  padFilter.Q.value = 0.5;
  padFilter.connect(ambientGain);

  padChords[0].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const oscillatorGain = audioContext.createGain();
    oscillator.type = index === 3 ? "triangle" : "sine";
    oscillator.frequency.value = frequency;
    oscillator.detune.value = index * 2 - 3;
    oscillatorGain.gain.value = [0.025, 0.019, 0.015, 0.009][index];
    oscillator.connect(oscillatorGain);
    oscillatorGain.connect(padFilter);
    oscillator.start();
    ambientNodes.push(oscillator);
    padOscillators.push(oscillator);
  });

  const noiseBuffer = audioContext.createBuffer(
    1,
    audioContext.sampleRate * 4,
    audioContext.sampleRate,
  );
  const noiseData = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noiseData.length; index += 1) {
    noiseData[index] = (Math.random() * 2 - 1) * 0.12;
  }

  const noise = audioContext.createBufferSource();
  const noiseFilter = audioContext.createBiquadFilter();
  const noiseGain = audioContext.createGain();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  noiseFilter.type = "lowpass";
  noiseFilter.frequency.value = 300;
  noiseGain.gain.value = 0.01;
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(ambientGain);
  noise.start();
  ambientNodes.push(noise);

  const windLfo = audioContext.createOscillator();
  const windLfoGain = audioContext.createGain();
  windLfo.frequency.value = 0.06;
  windLfoGain.gain.value = 110;
  windLfo.connect(windLfoGain);
  windLfoGain.connect(noiseFilter.frequency);
  windLfo.start();
  ambientNodes.push(windLfo);
}

function playMelodyNote() {
  const now = audioContext.currentTime;
  const chord = padChords[Math.floor(melodyIndex / 4) % padChords.length];
  padOscillators.forEach((oscillator, index) => {
    oscillator.frequency.setTargetAtTime(chord[index], now, 0.45);
  });

  const noteGain = audioContext.createGain();
  const note = audioContext.createOscillator();
  const overtone = audioContext.createOscillator();
  const overtoneGain = audioContext.createGain();
  note.type = "sine";
  note.frequency.value = melodyNotes[melodyIndex];
  overtone.type = "sine";
  overtone.frequency.value = melodyNotes[melodyIndex] * 2;
  noteGain.gain.setValueAtTime(0.0001, now);
  noteGain.gain.exponentialRampToValueAtTime(0.18, now + 0.08);
  noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
  overtoneGain.gain.value = 0.18;
  note.connect(noteGain);
  overtone.connect(overtoneGain);
  overtoneGain.connect(noteGain);
  noteGain.connect(melodyBus);
  note.start(now);
  overtone.start(now);
  note.stop(now + 1.1);
  overtone.stop(now + 1.1);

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
    melodyTimer = window.setInterval(playMelodyNote, 1_100);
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

surpriseButton.addEventListener("click", () => {
  const isExpanded = surpriseButton.getAttribute("aria-expanded") === "true";
  surpriseButton.setAttribute("aria-expanded", String(!isExpanded));
  surpriseLetter.classList.toggle("hidden", isExpanded);
  surpriseLetter.setAttribute("aria-hidden", String(isExpanded));
  finalSurprise.classList.toggle("is-revealed", !isExpanded);
  surpriseButton.innerHTML = isExpanded
    ? 'Открыть последний сюрприз <span aria-hidden="true">♡</span>'
    : 'Спрятать письмо <span aria-hidden="true">↑</span>';

  if (!isExpanded) {
    window.setTimeout(() => {
      surpriseLetter.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  }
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
