"use strict";

function createSpinningCat(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const glyphs = ".,:;-~=+!*ox%#@";
  const colors = Object.fromEntries(Array.from(glyphs, (glyph, index) => {
    const light = (index / (glyphs.length - 1)) ** .8;
    const channel = (dark, bright) => Math.round(dark + (bright - dark) * light);
    return [glyph, "rgb(" + [channel(110, 255), channel(96, 226), channel(79, 186)].join(",") + ")"];
  }));

  let cellWidth, cellHeight, left, top;
  let previousFrame = -1;
  let lastTime = 0;
  function draw(time) {
    lastTime = time;
    // The reference GIF displays each frame for 100 ms, including the opening hold.
    const frame = Math.floor(time * 10) % catFrames.length;
    if (frame === previousFrame) return;
    previousFrame = frame;
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    catFrames[frame].forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const glyph = row[x];
        if (glyph === " ") continue;
        ctx.fillStyle = colors[glyph];
        ctx.fillText(glyph, left + x * cellWidth, top + (y + .5) * cellHeight);
      }
    });
  }
  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Keep the proportions of the 174 × 181 pixel crop used for all poses.
    const scale = Math.min(width / 174, height / 181);
    cellWidth = scale * 174 / 86;
    cellHeight = scale * 181 / 54;
    left = (width - scale * 174) / 2;
    top = (height - scale * 181) / 2;
    ctx.font = "bold " + (cellWidth * 1.64) + "px monospace";
    ctx.textBaseline = "middle";
    previousFrame = -1;
    draw(lastTime);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  return draw;
}
