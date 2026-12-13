"use strict";

const profile = window.profile;
const el = id => document.getElementById(id);
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
let paused = motionPreference.matches;
let elapsed = 0;
let phase = 0;
let lastTick = null;
let frameRequest = 0;
let interestRows = [];

const domainSuffix = profile.domain.lastIndexOf(".");
el("brand-name").textContent = profile.domain.slice(0, domainSuffix);
el("suffix").textContent = profile.domain.slice(domainSuffix);
el("name").textContent = el("signature").textContent = profile.name;
el("github").href = profile.github;
el("hackerone").href = profile.hackerone;
document.title = profile.name + " · " + profile.domain;

const themes = document.querySelector(".themes");
const root = document.documentElement;
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.dataset.theme = theme.value;
  theme.checked = true;
  themeColor.content = getComputedStyle(root).getPropertyValue("--bg").trim();
}

const savedTheme = Array.from(themes.querySelectorAll("input")).find(
  input => input.value === root.dataset.theme
);
applyTheme(savedTheme || themes.querySelector('[value="dark"]'));

themes.addEventListener("change", event => {
  applyTheme(event.target);
  try {
    localStorage.setItem("theme", event.target.value);
  } catch {
    // The selected theme still applies for this page view.
  }
});

console.log(
  "%c  /\\_/\\\n ( o.o )   Hello, developer!\n  > ^ <    Welcome to " + profile.domain +
  "\n\nTry 'help' in the terminal on the page.",
  "color: " + getComputedStyle(root).getPropertyValue("--accent") + "; font: bold 14px monospace"
);

const nameElement = el("name");
let scrambleFrame;

function stopScramble() {
  cancelAnimationFrame(scrambleFrame);
  scrambleFrame = null;
  nameElement.textContent = profile.name;
}

function scrambleName() {
  if (paused || motionPreference.matches || scrambleFrame) return;
  const symbols = "abcdef0123456789#%*+?";
  const letters = Array.from(profile.name, letter => {
    const span = document.createElement("span");
    span.textContent = letter;
    return span;
  });
  nameElement.replaceChildren(...letters);
  const start = performance.now();
  let lastFrame = -1;
  function shuffle(now) {
    const frame = Math.floor((now - start) / 38);
    const resolved = Math.floor(frame / 2);
    if (resolved >= letters.length) {
      stopScramble();
      return;
    }
    if (frame !== lastFrame) {
      letters.forEach((letter, index) => {
        if (index < resolved) delete letter.dataset.glyph;
        else letter.dataset.glyph = symbols[Math.floor(Math.random() * symbols.length)];
      });
      lastFrame = frame;
    }
    scrambleFrame = requestAnimationFrame(shuffle);
  }
  shuffle(start);
}

nameElement.addEventListener("pointerenter", scrambleName);
nameElement.addEventListener("click", scrambleName);

function updateMotionButton() {
  const label = paused ? "Resume animation" : "Pause animation";
  el("motion").title = label;
  el("motion").setAttribute("aria-label", label);
  el("motion").firstElementChild.textContent = paused ? "▷" : "Ⅱ";
  if (paused && scrambleFrame) stopScramble();
}

function showInterests() {
  let start = 180;
  for (const { text, row, output } of interestRows) {
    const visible = Math.max(0, Math.min(text.length, Math.floor((elapsed - start) / 21)));
    row.style.visibility = visible ? "visible" : "hidden";
    const fragment = text.slice(0, visible);
    if (output.textContent !== fragment) output.textContent = fragment;
    start += text.length * 21 + 140;
  }
}

function renderProfile() {
  el("role").textContent = profile.role;
  el("bio").textContent = profile.bio;
  document.querySelector('meta[name="description"]').content = profile.bio;
  interestRows = profile.interests.map(text => {
    const row = document.createElement("li");
    const output = document.createElement("span");
    row.setAttribute("aria-label", text);
    output.setAttribute("aria-hidden", "true");
    row.append(output);
    return { text, row, output };
  });
  el("interests").replaceChildren(...interestRows.map(item => item.row));
  elapsed = paused ? Infinity : 0;
  showInterests();
  updateMotionButton();
}

const drawCat = createSpinningCat(el("art"));
const transcript = el("transcript");
const commandInput = el("command");
const commandHistory = [];
let historyIndex = 0;
let draft = "";

let effectTimer;
let falling = [];
let effectMessage;

function stopEffect() {
  if (!root.dataset.effect) return;
  clearTimeout(effectTimer);
  for (const animation of falling) animation.cancel();
  falling = [];
  if (effectMessage) effectMessage.textContent = "Effect ended.";
  delete root.dataset.effect;
  delete root.dataset.staticEffect;
}

function dropPage() {
  const pieces = document.querySelectorAll(
    ".brand, .themes input, .eyebrow, h1, .role, .bio, nav a, .terminal, footer > span"
  );
  const bodies = Array.from(pieces, element => ({
    element, box: element.getBoundingClientRect()
  })).sort((a, b) => b.box.bottom - a.box.bottom);

  // Stack each piece on the closest surface underneath its horizontal span.
  const surfaces = [];
  for (const { element, box } of bodies) {
    let floor = window.innerHeight - 6;
    for (const surface of surfaces) {
      if (box.left < surface.right && box.right > surface.left) {
        floor = Math.min(floor, surface.top - 4);
      }
    }
    const drop = Math.max(0, floor - box.bottom);
    surfaces.push({ left: box.left, right: box.right, top: box.top + drop });
    if (!drop) continue;

    const landing = { translate: "0 " + drop + "px" };
    if (paused || motionPreference.matches) {
      falling.push(element.animate([landing, landing], { duration: 3500, fill: "both" }));
      continue;
    }

    // Each bounce loses velocity. The time to impact increases with drop height.
    const frames = [];
    const gravity = 2.6 * window.innerHeight;
    const delay = Math.random() * 140;
    let y = 0;
    let speed = 0;
    for (let tick = 0; tick < 120; tick++) {
      frames.push({ translate: "0 " + y + "px", offset: (delay + tick * 1000 / 60) / 3500 });
      speed += gravity / 60;
      y += speed / 60;
      if (y >= drop) {
        y = drop;
        speed *= -.4;
        if (Math.abs(speed) < 22) break;
      }
    }
    frames.push({ ...landing, offset: .8, easing: "cubic-bezier(.7,0,.2,1)" });
    frames.push({ translate: "0 0", offset: 1 });
    falling.push(element.animate(frames, { duration: 3500, fill: "both" }));
  }
}

function runEffect(mode, message) {
  effectMessage = message;
  root.dataset.effect = mode;
  if (paused || motionPreference.matches) root.dataset.staticEffect = "";
  if (mode === "gravity") dropPage();
  effectTimer = setTimeout(stopEffect, mode === "gravity" ? 3500 : 2400);
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape") stopEffect();
});
window.addEventListener("resize", stopEffect);

function commandResult(command) {
  switch (command) {
    case "help":
      return [
        "whoami      About me",
        "interests   My interests",
        "github      GitHub profile",
        "hackerone   HackerOne profile",
        "glitch      RGB distortion",
        "gravity     Drop the page",
        "clear       Clear terminal",
        "profile     Replay intro"
      ].join("\n");
    case "gravity":
    case "glitch":
      return "Effect active. Press Esc to stop.";
    case "whoami":
      return profile.name + " — " + profile.role + "\n" + profile.bio;
    case "interests":
    case "cat interests.txt":
      return profile.interests.join("\n");
    case "github":
    case "hackerone": {
      const link = document.createElement("a");
      link.href = profile[command];
      link.textContent = link.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      return link;
    }
    default:
      return "Unknown command. Type help for commands.";
  }
}

el("prompt").addEventListener("submit", event => {
  event.preventDefault();
  const entry = commandInput.value.trim();
  if (!entry) return;
  stopEffect();
  commandInput.value = "";
  commandHistory.push(entry);
  if (commandHistory.length > 50) commandHistory.shift();
  historyIndex = commandHistory.length;
  const command = entry.toLowerCase().replace(/\s+/g, " ");
  const isEffect = command === "glitch" || command === "gravity";
  if (isEffect && matchMedia("(pointer: coarse)").matches) commandInput.blur();
  else commandInput.focus();
  if (command === "profile" || command === "./profile --interests") {
    replayProfile();
    return;
  }

  el("profile-output").inert = true;
  transcript.hidden = false;
  if (command === "clear") {
    transcript.replaceChildren();
    return;
  }
  const line = document.createElement("div");
  line.className = "command";
  line.textContent = "❯ " + entry;
  const result = document.createElement("div");
  result.append(commandResult(command));
  transcript.append(line, result);
  while (transcript.childElementCount > 100) {
    transcript.firstElementChild.remove();
  }
  transcript.scrollTop = transcript.scrollHeight;
  if (isEffect) runEffect(command, result);
});

commandInput.addEventListener("keydown", event => {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  if (historyIndex === commandHistory.length) draft = commandInput.value;
  const step = event.key === "ArrowUp" ? -1 : 1;
  historyIndex = Math.max(0, Math.min(historyIndex + step, commandHistory.length));
  commandInput.value = commandHistory[historyIndex] ?? draft;
});

function animate(now) {
  if (lastTick === null || now - lastTick >= 70) {
    const delta = lastTick === null ? 0 : now - lastTick;
    lastTick = now;
    elapsed += delta;
    phase += delta / 1000;
    if (transcript.hidden) {
      showInterests();
      drawCat(phase);
    }
  }
  frameRequest = requestAnimationFrame(animate);
}
function syncAnimation() {
  cancelAnimationFrame(frameRequest);
  lastTick = null;
  if (!paused && !document.hidden) frameRequest = requestAnimationFrame(animate);
  updateMotionButton();
}

el("motion").onclick = () => {
  stopEffect();
  paused = !paused;
  if (paused) { elapsed = Infinity; showInterests(); }
  syncAnimation();
};
function replayProfile() {
  stopEffect();
  transcript.hidden = true;
  transcript.replaceChildren();
  el("profile-output").inert = false;
  commandInput.value = "";
  historyIndex = commandHistory.length;
  elapsed = paused ? Infinity : 0;
  phase = 0;
  showInterests();
  drawCat(phase);
}
el("replay").onclick = replayProfile;
motionPreference.addEventListener("change", event => {
  stopEffect();
  paused = event.matches;
  if (paused) { elapsed = Infinity; showInterests(); }
  syncAnimation();
});
document.addEventListener("visibilitychange", syncAnimation);
el("year").textContent = new Date().getFullYear();
renderProfile();
syncAnimation();
if (!motionPreference.matches) runEffect("glitch");
