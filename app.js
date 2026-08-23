"use strict";

const TOTAL_STRINGS = 21;
const PENTATONIC_STEPS = [0, 2, 4, 7, 9];
const NOTE_CN = ["宫", "商", "角", "徵", "羽"];
const NOTE_EN = ["D", "E", "F♯", "A", "B"];
const SOLFEGE = ["Do", "Re", "Mi", "Sol", "La"];
const KEY_MAP = {
  q: 1, w: 2, e: 3, r: 4, t: 5, y: 6, u: 7,
  a: 8, s: 9, d: 10, f: 11, g: 12, h: 13, j: 14, k: 15,
  z: 16, x: 17, c: 18, v: 19, b: 20, n: 21
};

let audioContext;
let masterGain;
let wetGain;
let volume = 0.72;
let octaveShift = 0;
let demoPlaying = false;
let demoTimer;
let activeExercise = 0;
let tempo = 96;

const midiToFrequency = midi => 440 * 2 ** ((midi - 69) / 12);

function noteToMidi(noteName) {
  const match = /^([A-G])(#|b)?(-?\d)$/.exec(noteName);
  if (!match) throw new Error(`Invalid note: ${noteName}`);
  const pitchClasses = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const accidental = match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0;
  return (Number(match[3]) + 1) * 12 + pitchClasses[match[1]] + accidental;
}

function songNote(name, duration = 1, lyric = "") {
  return { frequency: midiToFrequency(noteToMidi(name)), duration, label: name.replace("#", "♯"), lyric };
}

function rest(duration = 1) {
  return { rest: true, duration, label: "Rest", lyric: "" };
}

// Traditional melody in C major, following the score linked in the project brief.
// Durations are measured in quarter-note beats.
const JASMINE_FLOWER = [
  songNote("E4", 1, "好"), songNote("E4", .5, "一"), songNote("G4", .5, "朵"),
  songNote("A4", .5, "美"), songNote("C5", .5, "丽"), songNote("C5", .5, "的"), songNote("A4", .5, ""),
  songNote("G4", 1, "茉"), songNote("G4", .5, "莉"), songNote("A4", .5, ""), songNote("G4", 1, "花"), rest(1),
  songNote("E4", 1, "好"), songNote("E4", .5, "一"), songNote("G4", .5, "朵"),
  songNote("A4", .5, "美"), songNote("C5", .5, "丽"), songNote("C5", .5, "的"), songNote("A4", .5, ""),
  songNote("G4", 1, "茉"), songNote("G4", .5, "莉"), songNote("A4", .5, ""), songNote("G4", 1, "花"), rest(1),
  songNote("G4", 1, "芬"), songNote("G4", 1, "芳"), songNote("G4", 1, "美"), songNote("E4", .5, "丽"), songNote("G4", .5, ""),
  songNote("A4", 1, "满"), songNote("A4", 1, "枝"), songNote("G4", 2, "桠"),
  songNote("E4", 1, "又"), songNote("D4", .5, "香"), songNote("E4", .5, ""), songNote("G4", 1, "又"), songNote("E4", .5, "白"), songNote("D4", .5, ""),
  songNote("C4", 1, "人"), songNote("C4", .5, "人"), songNote("D4", .5, ""), songNote("C4", 2, "夸"),
  songNote("E4", .5, "让"), songNote("D4", .5, "我"), songNote("C4", .5, "来"), songNote("E4", .5, ""), songNote("D4", 1.5, "将"), songNote("E4", .5, ""),
  songNote("G4", 1, "你"), songNote("A4", .5, "摘"), songNote("C5", .5, ""), songNote("G4", 2, "下"),
  songNote("D4", 1, "送"), songNote("E4", .5, "给"), songNote("G4", .5, ""), songNote("D4", .5, "别"), songNote("E4", .5, "人"), songNote("C4", .5, "家"), songNote("A3", .5, ""),
  songNote("G3", 2, "茉"), songNote("A3", 1, "莉"), songNote("C4", 1, "花"),
  songNote("D4", 1.5, "茉"), songNote("E4", .5, "莉"), songNote("C4", .5, "花"), songNote("D4", .5, "呀"), songNote("C4", .5, "茉"), songNote("A3", .5, "莉"),
  songNote("G3", 2, "花"), rest(1)
];

const DORAEMON = [
  songNote("D5", 1, "An"), songNote("D5", 1, "an"), songNote("D5", 1, "an"), songNote("D5", 1, "an"),
  songNote("E5", 1), songNote("G5", 2),
  songNote("E5", 1, "To-"), songNote("E5", 1, "te-"), songNote("E5", 1, "mo"), songNote("E5", 1, "dai-"),
  songNote("F#5", 1, "su-"), songNote("A5", 2, "ki"),
  songNote("G5", 1, "Do-"), songNote("E5", 1, "ra-"), songNote("G5", 1, "e-"),
  songNote("B5", 1, "mon"), songNote("A5", 1), songNote("G5", 2)
];

const EXERCISES = [
  { title: "Scale Walk", tag: "Warm-up", description: "One pentatonic octave up and back down.", strings: [11, 12, 13, 14, 15, 16, 15, 14, 13, 12, 11] },
  { title: "Skip Thirds", tag: "Technique", description: "Open-sounding jumps for finger accuracy.", strings: [11, 13, 15, 13, 11, 12, 14, 16, 14, 12] },
  { title: "Folk Phrase", tag: "Beginner", description: "A short phrase to learn by ear.", strings: [13, 13, 12, 11, 13, 14, 15, 15, 15, 14, 13, 12, 11] },
  { title: "Vibrato Rhythm", tag: "Expression", description: "Leave space after each note for left-hand vibrato.", strings: [11, 13, 15, 13, 11] },
  { title: "Doraemon no Uta", tag: "Song", description: "A familiar chorus with a few notes outside the pentatonic scale.", song: DORAEMON },
  { title: "茉莉花 · Jasmine Flower", tag: "Traditional song", description: "The complete C-major melody of the Chinese folk song Mo Li Hua.", song: JASMINE_FLOWER }
];

function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === "suspended") audioContext.resume();
    return;
  }

  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioContext.createGain();
  masterGain.gain.value = volume;

  const dryGain = audioContext.createGain();
  wetGain = audioContext.createGain();
  dryGain.gain.value = 0.72;
  wetGain.gain.value = document.querySelector("#reverb-toggle").checked ? 0.28 : 0;

  const convolver = audioContext.createConvolver();
  const impulseLength = Math.floor(audioContext.sampleRate * 2.1);
  const impulse = audioContext.createBuffer(2, impulseLength, audioContext.sampleRate);
  for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
    const samples = impulse.getChannelData(channel);
    for (let i = 0; i < impulseLength; i += 1) {
      samples[i] = (Math.random() * 2 - 1) * (1 - i / impulseLength) ** 2.5;
    }
  }
  convolver.buffer = impulse;

  masterGain.connect(dryGain).connect(audioContext.destination);
  masterGain.connect(convolver).connect(wetGain).connect(audioContext.destination);

  const startButton = document.querySelector("#sound-start");
  startButton.textContent = "Sound ready";
  startButton.classList.add("ready");
}

function pluck(frequency, sustainHint = 12) {
  ensureAudio();
  const now = audioContext.currentTime;
  const filter = audioContext.createBiquadFilter();
  const body = audioContext.createOscillator();
  const shimmer = audioContext.createOscillator();
  const attack = audioContext.createOscillator();
  const bodyEnvelope = audioContext.createGain();
  const shimmerEnvelope = audioContext.createGain();
  const attackEnvelope = audioContext.createGain();
  const sustain = 1.8 + Math.max(0, 21 - sustainHint) * 0.025;

  body.type = "sine";
  body.frequency.value = frequency;
  shimmer.type = "triangle";
  shimmer.frequency.value = frequency * 2.003;
  attack.type = "sawtooth";
  attack.frequency.value = frequency;

  bodyEnvelope.gain.setValueAtTime(0.0001, now);
  bodyEnvelope.gain.exponentialRampToValueAtTime(0.56, now + 0.006);
  bodyEnvelope.gain.exponentialRampToValueAtTime(0.0001, now + sustain);
  shimmerEnvelope.gain.setValueAtTime(0.0001, now);
  shimmerEnvelope.gain.exponentialRampToValueAtTime(0.14, now + 0.005);
  shimmerEnvelope.gain.exponentialRampToValueAtTime(0.0001, now + sustain * .68);
  attackEnvelope.gain.setValueAtTime(0.13, now);
  attackEnvelope.gain.exponentialRampToValueAtTime(0.0001, now + .065);

  filter.type = "lowpass";
  filter.frequency.value = Math.min(12000, frequency * 7);
  filter.Q.value = .65;

  body.connect(bodyEnvelope).connect(filter);
  shimmer.connect(shimmerEnvelope).connect(filter);
  attack.connect(attackEnvelope).connect(filter);
  filter.connect(masterGain);

  [body, shimmer, attack].forEach(oscillator => oscillator.start(now));
  body.stop(now + sustain + .05);
  shimmer.stop(now + sustain * .68 + .05);
  attack.stop(now + .08);
}

function stringInfo(stringNumber) {
  const index = stringNumber - 1;
  const scaleIndex = index % 5;
  const octave = Math.floor(index / 5);
  const midi = 38 + octave * 12 + PENTATONIC_STEPS[scaleIndex] + octaveShift * 12;
  return {
    cn: NOTE_CN[scaleIndex],
    en: NOTE_EN[scaleIndex],
    solfege: SOLFEGE[scaleIndex],
    frequency: midiToFrequency(midi)
  };
}

function flashString(stringNumber) {
  const row = document.querySelector(`#string-${stringNumber}`);
  if (!row) return;
  row.classList.remove("playing");
  void row.offsetWidth;
  row.classList.add("playing");
  window.setTimeout(() => row.classList.remove("playing"), 360);
}

function playString(stringNumber, announce = true) {
  const info = stringInfo(stringNumber);
  pluck(info.frequency, stringNumber);
  flashString(stringNumber);
  if (announce) {
    document.querySelector("#status").innerHTML = `String <strong>${stringNumber}</strong> · ${info.cn} · ${info.solfege} · ${info.en}`;
  }
}

function buildInstrument() {
  const container = document.querySelector("#strings");
  for (let stringNumber = 1; stringNumber <= TOTAL_STRINGS; stringNumber += 1) {
    const info = stringInfo(stringNumber);
    const row = document.createElement("div");
    row.className = "string-row";
    row.id = `string-${stringNumber}`;
    row.setAttribute("role", "button");
    row.setAttribute("tabindex", "0");
    row.setAttribute("aria-label", `Play string ${stringNumber}, ${info.en}`);
    row.innerHTML = `
      <span class="string-line"></span>
      <span class="bridge" style="left:${29 + (stringNumber / TOTAL_STRINGS) * 30}%"></span>
      <span class="note-label">${info.cn}</span>
      <span class="string-number">${stringNumber}</span>`;
    row.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch") event.preventDefault();
      playString(stringNumber);
    });
    row.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        playString(stringNumber);
      }
    });
    container.append(row);
  }
}

function buildExerciseCards() {
  const grid = document.querySelector("#exercise-grid");
  EXERCISES.forEach((exercise, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `exercise-card${index === 0 ? " active" : ""}`;
    button.dataset.exercise = index;
    button.setAttribute("aria-pressed", index === 0 ? "true" : "false");
    button.innerHTML = `<span class="tag">${exercise.tag}</span><h3>${exercise.title}</h3><p>${exercise.description}</p>`;
    button.addEventListener("click", () => selectExercise(index));
    grid.append(button);
  });
}

function sequenceFor(exercise) {
  if (exercise.song) return exercise.song;
  return exercise.strings.map(stringNumber => ({ stringNumber, duration: 1, label: String(stringNumber), lyric: stringInfo(stringNumber).cn }));
}

function renderSequence(highlightIndex = -1) {
  const exercise = EXERCISES[activeExercise];
  const sequence = sequenceFor(exercise);
  const container = document.querySelector("#sequence-notes");
  document.querySelector("#sequence-title").textContent = exercise.title;
  container.replaceChildren();

  sequence.forEach((item, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `sequence-note${index === highlightIndex ? " highlight" : ""}`;
    button.dataset.sequenceIndex = index;
    button.setAttribute("aria-label", item.rest ? "Rest" : `Play ${item.label}`);
    button.innerHTML = `<span class="pitch">${item.rest ? "—" : item.label}</span><span class="lyric">${item.lyric || " "}</span>`;
    button.addEventListener("click", () => playSequenceItem(item));
    container.append(button);
  });
}

function playSequenceItem(item) {
  if (item.rest) return;
  if (item.stringNumber) playString(item.stringNumber);
  else pluck(item.frequency);
}

function selectExercise(index) {
  stopDemo(false);
  activeExercise = index;
  document.querySelectorAll(".exercise-card").forEach((card, cardIndex) => {
    const active = cardIndex === index;
    card.classList.toggle("active", active);
    card.setAttribute("aria-pressed", active ? "true" : "false");
  });
  renderSequence();
  document.querySelector("#practice-status").textContent = "Tap any note to hear it on its own.";
}

function stopDemo(resetSequence = true) {
  demoPlaying = false;
  window.clearTimeout(demoTimer);
  document.querySelector("#demo-button").textContent = "▶ Hear it";
  if (resetSequence) renderSequence();
}

function toggleDemo() {
  if (demoPlaying) {
    stopDemo();
    document.querySelector("#practice-status").textContent = "Playback stopped.";
    return;
  }

  ensureAudio();
  demoPlaying = true;
  document.querySelector("#demo-button").textContent = "■ Stop";
  document.querySelector("#practice-status").textContent = "Playing…";
  const sequence = sequenceFor(EXERCISES[activeExercise]);
  const beatMilliseconds = 60000 / tempo;
  let index = 0;

  function step() {
    if (!demoPlaying) return;
    if (index >= sequence.length) {
      stopDemo();
      document.querySelector("#practice-status").textContent = "Finished — now try it yourself.";
      return;
    }

    renderSequence(index);
    const item = sequence[index];
    const activeNote = document.querySelector(`[data-sequence-index="${index}"]`);
    activeNote?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    playSequenceItem(item);
    index += 1;
    demoTimer = window.setTimeout(step, item.duration * beatMilliseconds);
  }

  step();
}

function switchPanel(panelName) {
  stopDemo(false);
  document.querySelectorAll(".tab").forEach(tab => {
    const active = tab.dataset.panel === panelName;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", active ? "true" : "false");
    tab.tabIndex = active ? 0 : -1;
  });
  document.querySelectorAll(".panel").forEach(panel => {
    panel.hidden = panel.id !== `panel-${panelName}`;
  });
}

function buildScaleDemo() {
  const container = document.querySelector("#scale-demo");
  [11, 12, 13, 14, 15, 16].forEach(stringNumber => {
    const info = stringInfo(stringNumber);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "scale-note";
    button.innerHTML = `${info.cn}<small>${info.en}</small>`;
    button.setAttribute("aria-label", `Play ${info.solfege}, ${info.en}`);
    button.addEventListener("click", () => playString(stringNumber));
    container.append(button);
  });
}

document.querySelector("#sound-start").addEventListener("click", ensureAudio);
document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => switchPanel(tab.dataset.panel)));
document.querySelector("#demo-button").addEventListener("click", toggleDemo);

document.querySelector("#tempo-slider").addEventListener("input", event => {
  tempo = Number(event.target.value);
  document.querySelector("#tempo-value").textContent = `${tempo} bpm`;
});

document.querySelector("#vol-slider").addEventListener("input", event => {
  volume = Number(event.target.value) / 100;
  if (masterGain) masterGain.gain.value = volume;
});

document.querySelector("#reverb-toggle").addEventListener("change", event => {
  if (wetGain) wetGain.gain.setTargetAtTime(event.target.checked ? .28 : 0, audioContext.currentTime, .025);
});

document.querySelector("#octave-controls").addEventListener("click", event => {
  const button = event.target.closest("button[data-octave]");
  if (!button) return;
  octaveShift = Number(button.dataset.octave);
  document.querySelectorAll("#octave-controls button").forEach(control => control.classList.toggle("active", control === button));
  const labels = { "-1": "Low", 0: "Mid", 1: "High" };
  document.querySelector("#status").innerHTML = `Octave set to <strong>${labels[octaveShift]}</strong>`;
});

document.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const stringNumber = KEY_MAP[event.key.toLowerCase()];
  if (stringNumber) playString(stringNumber);
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && demoPlaying) stopDemo();
});

buildInstrument();
buildExerciseCards();
renderSequence();
buildScaleDemo();
