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

function updateMotionButton() {
  const label = paused ? "Resume animation" : "Pause animation";
  el("motion").title = label;
  el("motion").setAttribute("aria-label", label);
  el("motion").firstElementChild.textContent = paused ? "▷" : "Ⅱ";
  document.body.classList.toggle("paused", paused);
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
  document.querySelector(".ready").style.visibility = elapsed >= start - 140 ? "visible" : "hidden";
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

function animate(now) {
  if (lastTick === null || now - lastTick >= 70) {
    const delta = lastTick === null ? 0 : now - lastTick;
    lastTick = now;
    elapsed += delta;
    phase += delta / 1000;
    showInterests();
    drawCat(phase);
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
  paused = !paused;
  if (paused) { elapsed = Infinity; showInterests(); }
  syncAnimation();
};
el("replay").onclick = () => {
  elapsed = paused ? Infinity : 0;
  phase = 0;
  showInterests();
  drawCat(phase);
};
motionPreference.addEventListener("change", event => {
  paused = event.matches;
  if (paused) { elapsed = Infinity; showInterests(); }
  syncAnimation();
});
document.addEventListener("visibilitychange", syncAnimation);
el("year").textContent = new Date().getFullYear();
renderProfile();
syncAnimation();
