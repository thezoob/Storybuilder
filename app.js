const baseStories = [
  {
    id: "moonboat",
    title: "The Moonboat Parade",
    opening: "On a calm night, a tiny moonboat drifted across the sky. ",
    settings: ["silver river", "star garden", "cloud harbor", "glowing lagoon"],
    characters: ["Mila the fox", "Juno the cat", "Tavi the turtle", "Roo the rabbit"],
    treasures: ["a jar of giggles", "a map made of starlight", "a song that sparkles"],
    actions: [
      "tied a ribbon to the moonboat",
      "whispered a kind wish",
      "shared a warm cookie",
      "tapped a rhythm on the deck"
    ],
    outcomes: [
      "the sky answered with extra stars",
      "the waves hummed a lullaby",
      "the moonboat glowed even brighter",
      "everyone felt brave and cozy"
    ]
  },
  {
    id: "garden",
    title: "The Secret Garden Parade",
    opening: "In the tiniest corner of the garden, a secret parade began. ",
    settings: ["sunny path", "apple tree", "wiggly hedge", "rainbow bed"],
    characters: ["Nia the ladybug", "Pip the puppy", "Zuzu the zebra", "Ollie the otter"],
    treasures: ["a sprinkle of rainbow dust", "a leaf drum", "a basket of strawberries"],
    actions: [
      "danced in a circle",
      "planted a tiny seed",
      "balanced a flower crown",
      "laughed like a bell"
    ],
    outcomes: [
      "the flowers clapped",
      "the bees wrote a thank-you note",
      "the path shimmered with color",
      "everyone felt extra sunny"
    ]
  },
  {
    id: "library",
    title: "The Library of Hugs",
    opening: "At the cozy library, a new shelf opened with a gentle creak. ",
    settings: ["pillow nook", "paper castle", "whispering hallway", "storybook hill"],
    characters: ["Bram the bear", "Ivy the iguana", "Kiki the koala", "Sam the seal"],
    treasures: ["a bookmark of bravery", "a lantern of kindness", "a hug in a teacup"],
    actions: [
      "stacked the tallest book tower",
      "whispered a helpful idea",
      "wrapped a blanket like a cape",
      "traded a gentle smile"
    ],
    outcomes: [
      "the books sighed happily",
      "the room felt extra warm",
      "the story grew kinder",
      "everyone felt understood"
    ]
  },
  {
    id: "tiger",
    title: "The Helpful Tiger Train",
    opening: "A friendly tiger conductor waved as the tiny train puffed along. ",
    settings: ["candy station", "pumpkin tunnel", "meadow bridge", "marble hill"],
    characters: ["Tara the tiger", "Bea the bird", "Milo the mouse", "Sora the squirrel"],
    treasures: ["a golden whistle", "a cloud-shaped pillow", "a pocket of peanuts"],
    actions: [
      "polished the train bell",
      "shared a snack",
      "built a cozy fort",
      "checked every ticket with care"
    ],
    outcomes: [
      "the train glided smoothly",
      "everyone cheered together",
      "the track sparkled with kindness",
      "friends felt safe and happy"
    ]
  },
  {
    id: "ocean",
    title: "The Bubble Orchestra",
    opening: "Deep in the ocean, a bubble orchestra warmed up with tiny pops. ",
    settings: ["coral stage", "seaweed curtain", "pearl bench", "sandy ballroom"],
    characters: ["Luna the dolphin", "Finn the fish", "Mara the mermaid", "Bo the crab"],
    treasures: ["a shell trumpet", "a bubble harp", "a drum made of coral"],
    actions: [
      "practiced a splashy tune",
      "decorated the stage",
      "invited shy friends",
      "counted the beat with claps"
    ],
    outcomes: [
      "the ocean swayed to the music",
      "the bubbles danced like stars",
      "everyone sang the chorus",
      "the sea felt full of joy"
    ]
  }
];

const outputText = document.getElementById("outputText");
const terminal = document.getElementById("terminal");
const monitor = document.getElementById("monitor");
const ttsToggle = document.getElementById("ttsToggle");
const modeToggle = document.getElementById("modeToggle");
const modeLabel = document.getElementById("modeLabel");
const powerButton = document.getElementById("powerButton");
const resetButton = document.getElementById("resetButton");
const saveButton = document.getElementById("saveButton");
const brightnessDial = document.getElementById("brightnessDial");
const contrastDial = document.getElementById("contrastDial");
const hint = document.getElementById("hint");

const MAX_OUTPUT_CHARS = 8000;
const BUFFER_TRIM_THRESHOLD = 6000;
const SAVE_LIMIT_CHARS = 4000;
const STORAGE_KEY = "storybuilder.savedStories";

let storyState = {
  seed: 1,
  story: null,
  buffer: "",
  spokenBuffer: "",
  readAloud: false,
  charIndex: 0
};

let isPoweredOn = true;
let ttsVoice = null;
let audioCtx = null;
let inputMode = "story";

const baseStoryById = new Map(baseStories.map((story) => [story.id, story]));
let savedStoryRecords = loadSavedStories();
let savedStories = savedStoryRecords.map(hydrateSavedStory);

const controls = {
  brightness: {
    dial: brightnessDial,
    cssVar: "--crt-brightness",
    value: 1,
    min: 0.85,
    max: 1.15,
    angleMin: -120,
    angleMax: 120
  },
  contrast: {
    dial: contrastDial,
    cssVar: "--crt-contrast",
    value: 1,
    min: 0.85,
    max: 1.25,
    angleMin: -120,
    angleMax: 120
  }
};

function loadSavedStories() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function persistSavedStories() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(savedStoryRecords));
}

function hydrateSavedStory(saved) {
  const template = baseStoryById.get(saved.templateId) || baseStories[0];
  return {
    id: saved.id,
    title: saved.title,
    opening: saved.opening,
    settings: template.settings,
    characters: template.characters,
    treasures: template.treasures,
    actions: template.actions,
    outcomes: template.outcomes,
    isSaved: true
  };
}

function getAllStories() {
  return baseStories.concat(savedStories);
}

function seededRandom() {
  storyState.seed = (storyState.seed * 16807) % 2147483647;
  return (storyState.seed - 1) / 2147483646;
}

function pick(arr) {
  return arr[Math.floor(seededRandom() * arr.length)];
}

function buildSentence(story) {
  const character = pick(story.characters);
  const setting = pick(story.settings);
  const treasure = pick(story.treasures);
  const action = pick(story.actions);
  const outcome = pick(story.outcomes);

  const patterns = [
    `${character} skipped into the ${setting} and ${action}. `,
    `In the ${setting}, ${character} found ${treasure} and ${outcome}. `,
    `${character} remembered the ${treasure} and ${action}, so ${outcome}. `,
    `${character} invited a friend to the ${setting}, and together they ${action}. `,
    `With a gentle giggle, ${character} held ${treasure} while ${outcome}. `
  ];

  return pick(patterns);
}

function ensureBuffer() {
  if (!storyState.story) {
    const allStories = getAllStories();
    storyState.story = allStories[Math.floor(Math.random() * allStories.length)];
    storyState.buffer += `> ${storyState.story.title}\n\n`;
    storyState.buffer += storyState.story.opening;
  }

  if (storyState.buffer.length - storyState.charIndex < 240) {
    const nextChunk = buildSentence(storyState.story);
    const needsBreak = storyState.buffer.slice(-1) === " " && seededRandom() > 0.7;
    storyState.buffer += needsBreak ? `\n\n${nextChunk}` : nextChunk;
  }
}

function appendText(text) {
  if (!text) return;
  outputText.textContent += text;
  if (outputText.textContent.length > MAX_OUTPUT_CHARS) {
    outputText.textContent = outputText.textContent.slice(-MAX_OUTPUT_CHARS);
  }
  if (text.trim().length > 0) {
    storyState.spokenBuffer += text;
  }
  terminal.scrollTop = terminal.scrollHeight;

  if (storyState.readAloud) {
    flushSpeech();
  }
}

function appendChars(count) {
  ensureBuffer();
  const slice = storyState.buffer.slice(storyState.charIndex, storyState.charIndex + count);
  storyState.charIndex += slice.length;
  appendText(slice);

  if (storyState.charIndex > BUFFER_TRIM_THRESHOLD) {
    storyState.buffer = storyState.buffer.slice(storyState.charIndex);
    storyState.charIndex = 0;
  }
}

function flushSpeech() {
  if (!("speechSynthesis" in window)) return;
  if (storyState.spokenBuffer.length < 40) return;
  const text = storyState.spokenBuffer;
  storyState.spokenBuffer = "";
  const utterance = new SpeechSynthesisUtterance(text);
  if (ttsVoice) {
    utterance.voice = ttsVoice;
  }
  utterance.rate = 0.9;
  utterance.pitch = 1.05;
  window.speechSynthesis.speak(utterance);
}

function chooseVoice() {
  if (!("speechSynthesis" in window)) return;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return;
  const preferred =
    voices.find((voice) => /Siri|Natural|Neural|Google|Enhanced/i.test(voice.name)) ||
    voices.find((voice) => /en-US/i.test(voice.lang)) ||
    voices[0];
  ttsVoice = preferred || null;
}

function updateTtsToggle() {
  const pressed = storyState.readAloud ? "true" : "false";
  ttsToggle.setAttribute("aria-pressed", pressed);
  ttsToggle.title = storyState.readAloud ? "Read aloud on (Ctrl+R)" : "Read aloud off (Ctrl+R)";
}

function toggleReadAloud() {
  playUiClick("toggle");
  storyState.readAloud = !storyState.readAloud;
  if (!storyState.readAloud && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  updateTtsToggle();
  appendText(`\n\n> READ ALOUD ${storyState.readAloud ? "ON" : "OFF"}\n`);
}

function updateModeUi() {
  const isEcho = inputMode === "echo";
  modeToggle.setAttribute("aria-pressed", isEcho ? "true" : "false");
  modeLabel.textContent = isEcho ? "Echo" : "Story";
  modeToggle.title = isEcho ? "Echo mode (shows your typing)" : "Story mode (auto story)";
}

function toggleMode() {
  playUiClick("toggle");
  inputMode = inputMode === "story" ? "echo" : "story";
  updateModeUi();
  appendText(`\n\n> MODE ${inputMode.toUpperCase()}\n`);
}

function setPower(state) {
  playUiClick(state ? "power-on" : "power-off");
  isPoweredOn = state;
  monitor.classList.toggle("power-off", !state);
  if (!state) {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }
}

function resetStory() {
  playUiClick("reset");
  storyState = {
    ...storyState,
    story: null,
    buffer: "",
    spokenBuffer: "",
    charIndex: 0
  };
  storyState.seed = Math.floor(Math.random() * 2147483646) + 1;
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  outputText.textContent = "> STORYBUILDER TERMINAL\n> TYPE ANY KEY TO BEGIN\n> CTRL+R TO TOGGLE READ ALOUD\n\n";
  hint.classList.remove("hidden");
  terminal.scrollTop = terminal.scrollHeight;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function setControl(name, value) {
  const control = controls[name];
  if (!control) return;
  control.value = clamp(value, control.min, control.max);
  const normalized = (control.value - control.min) / (control.max - control.min);
  const angle = control.angleMin + normalized * (control.angleMax - control.angleMin);
  control.dial.style.setProperty("--angle", `${angle}deg`);
  terminal.style.setProperty(control.cssVar, control.value.toFixed(2));
  const ariaValue = Math.round(control.value * 100);
  control.dial.setAttribute("aria-valuenow", String(ariaValue));
}

function attachDial(name) {
  const control = controls[name];
  let startY = 0;
  let startValue = control.value;
  let dragging = false;

  const onPointerDown = (event) => {
    event.preventDefault();
    playUiClick("dial");
    dragging = true;
    startY = event.clientY;
    startValue = control.value;
    control.dial.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event) => {
    if (!dragging) return;
    const delta = (startY - event.clientY) / 120;
    const nextValue = startValue + delta * (control.max - control.min);
    setControl(name, nextValue);
  };

  const onPointerUp = () => {
    dragging = false;
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault();
      playUiClick("dial");
      setControl(name, control.value + 0.02);
    }
    if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      playUiClick("dial");
      setControl(name, control.value - 0.02);
    }
    if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      playUiClick("dial");
      setControl(name, 1);
    }
  };

  control.dial.addEventListener("pointerdown", onPointerDown);
  control.dial.addEventListener("pointermove", onPointerMove);
  control.dial.addEventListener("pointerup", onPointerUp);
  control.dial.addEventListener("pointerleave", onPointerUp);
  control.dial.addEventListener("keydown", onKeyDown);
  control.dial.addEventListener("dblclick", () => setControl(name, 1));
}

function initAudio() {
  if (audioCtx) return;
  if (!("AudioContext" in window) && !("webkitAudioContext" in window)) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  audioCtx = new Ctx();
}

function playUiClick(type) {
  initAudio();
  if (!audioCtx) return;
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "square";

  let freq = 520;
  let duration = 0.05;
  let volume = 0.06;

  if (type === "power-on") {
    freq = 680;
    duration = 0.08;
    volume = 0.08;
  } else if (type === "power-off") {
    freq = 220;
    duration = 0.1;
    volume = 0.07;
  } else if (type === "reset") {
    freq = 420;
    duration = 0.07;
    volume = 0.07;
  } else if (type === "dial") {
    freq = 300;
    duration = 0.04;
    volume = 0.04;
  } else if (type === "toggle") {
    freq = 560;
    duration = 0.05;
    volume = 0.06;
  } else if (type === "save") {
    freq = 480;
    duration = 0.06;
    volume = 0.07;
  }

  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

function cleanOutputForSave(text) {
  const lines = text.split("\n");
  const filtered = lines.filter((line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith(">")) return true;
    return !/^> (STORYBUILDER TERMINAL|TYPE ANY KEY|CTRL\+R|READ ALOUD|MODE|SAVED STORY|NOTHING TO SAVE)/i.test(
      trimmed
    );
  });
  return filtered.join("\n").trim();
}

function saveCurrentStory() {
  playUiClick("save");
  const cleaned = cleanOutputForSave(outputText.textContent);
  if (cleaned.length < 20) {
    appendText("\n\n> NOTHING TO SAVE YET\n");
    return;
  }

  const defaultTitle = `Saved Story ${savedStoryRecords.length + 1}`;
  const title = window.prompt("Name this story:", defaultTitle);
  if (!title) return;

  const templateId =
    storyState.story && baseStoryById.has(storyState.story.id)
      ? storyState.story.id
      : baseStories[Math.floor(Math.random() * baseStories.length)].id;
  const opening =
    cleaned.length > SAVE_LIMIT_CHARS ? `${cleaned.slice(0, SAVE_LIMIT_CHARS)} ` : `${cleaned} `;
  const record = {
    id: `saved-${Date.now()}`,
    title: title.trim() || defaultTitle,
    opening,
    templateId
  };

  savedStoryRecords = [record, ...savedStoryRecords];
  savedStories = savedStoryRecords.map(hydrateSavedStory);
  persistSavedStories();
  appendText(`\n\n> SAVED STORY: ${record.title}\n`);
}

function handleKeyPress(event) {
  if (!isPoweredOn) return;
  if (["Shift", "Alt", "Control", "Meta"].includes(event.key)) return;

  if (event.key === "Tab") {
    event.preventDefault();
    if (inputMode === "echo") {
      hint.classList.add("hidden");
      appendText("  ");
    }
    return;
  }

  if (event.ctrlKey && event.key.toLowerCase() === "r") {
    event.preventDefault();
    toggleReadAloud();
    return;
  }

  if (event.key === "Backspace") {
    event.preventDefault();
    if (inputMode === "echo") {
      outputText.textContent = outputText.textContent.slice(0, -1);
    }
    return;
  }

  event.preventDefault();
  hint.classList.add("hidden");

  if (inputMode === "echo") {
    if (event.key === "Enter") {
      appendText("\n");
      return;
    }
    if (event.key.length === 1) {
      appendText(event.key);
    }
    return;
  }

  const count = Math.floor(Math.random() * 3) + 1;
  appendChars(count);
}

function focusInput() {
  terminal.focus();
}

terminal.addEventListener("click", focusInput);
window.addEventListener("keydown", handleKeyPress);
ttsToggle.addEventListener("click", toggleReadAloud);
modeToggle.addEventListener("click", toggleMode);
powerButton.addEventListener("click", () => setPower(!isPoweredOn));
resetButton.addEventListener("click", resetStory);
saveButton.addEventListener("click", saveCurrentStory);

window.addEventListener("load", () => {
  storyState.seed = Math.floor(Math.random() * 2147483646) + 1;
  setControl("brightness", controls.brightness.value);
  setControl("contrast", controls.contrast.value);
  attachDial("brightness");
  attachDial("contrast");
  chooseVoice();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = chooseVoice;
  }
  outputText.textContent = "> STORYBUILDER TERMINAL\n> TYPE ANY KEY TO BEGIN\n> CTRL+R TO TOGGLE READ ALOUD\n\n";
  updateTtsToggle();
  updateModeUi();
  focusInput();
});
