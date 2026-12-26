(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  const nav = header?.querySelector(".nav-shell");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!nav || !ctx) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const contrast = matchMedia("(forced-colors: active)");
  const preference = "forverse.aurora.paused";
  function initialPause() {
    if (reduce.matches) return true;
    try {
      return localStorage.getItem(preference) === "1";
    } catch {
      return false;
    }
  }
  let paused = initialPause();

  canvas.className = "aurora";
  canvas.setAttribute("aria-hidden", "true");
  header.before(canvas);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "aurora-toggle";
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path/></svg><span>极光</span>';
  const icon = button.querySelector("path");
  nav.append(button);

  // Stretch these soft vertical light profiles along the folds of each curtain.
  function profile(stops) {
    const strip = document.createElement("canvas");
    strip.width = 1;
    strip.height = 384;
    const brush = strip.getContext("2d");
    const gradient = brush.createLinearGradient(0, 0, 0, strip.height);
    for (const [at, color] of stops) gradient.addColorStop(at, color);
    brush.fillStyle = gradient;
    brush.fillRect(0, 0, 1, strip.height);
    return strip;
  }

  const ice = profile([
    [0, "#428bff00"], [0.28, "#428bff16"], [0.55, "#0799ea5d"],
    [0.65, "#12dcdb83"], [0.713, "#5cfbd8bb"], [0.74, "#c0fff2e3"],
    [0.752, "#f2fffffd"], [0.775, "#d3fbff95"], [0.81, "#91e3ff53"], [1, "#6ccaff00"],
  ]);
  const iris = profile([
    [0, "#8e82ff00"], [0.37, "#8675ff26"], [0.6, "#8374ff69"],
    [0.706, "#80a2ff9c"], [0.746, "#a7deffc3"], [0.77, "#fffffff5"],
    [0.82, "#ebf3ff80"], [1, "#9aafff00"],
  ]);

  const pointer = { x: 0.7, y: 0.4, strength: 0 };
  const target = { ...pointer };
  let time = 0;
  let previous = 0;
  let frame = 0;
  let lastMove = -Infinity;
  const overscan = 0.18;

  function paint() {
    const { width, height } = canvas;
    const { sin, cos } = Math;
    ctx.clearRect(0, 0, width, height);
    const t = time * 0.23;
    const drift = sin(t) * 0.058;
    const reach = Math.min(0.32, height / width * 0.28);
    for (let i = 0; i < width; i++) {
      const u = (i / width - 0.5) * (1 + overscan) + 0.5;
      const distance = (u - pointer.x) / reach;
      const pull = pointer.strength * Math.exp(-distance * distance);
      const x = u + drift + 0.028 * sin(11 * u - t) + 0.047 * distance * pull;
      const folds = 0.04 * sin(12 * x + t) + 0.016 * cos(23 * x - t * 1.4);
      const rays = 0.074 * sin(101 * x + t) + 0.04 * sin(219 * x - 3 * t) + 0.028 * cos(398 * x);
      const violet = 0.58 + 0.123 * cos(6.1 * u - t * 0.8) - folds + 0.03 * sin(9 * u - t);
      const green = 0.41 - 0.14 * u + 0.132 * sin(5.7 * x - 0.4 + t * 0.7) + folds;
      const back = (violet + (pointer.y - violet) * pull * 0.28) * height;
      const front = (green + (pointer.y - green) * pull * 0.55) * height;
      const veil = height * (0.65 + 0.15 * cos(9 * x - t) + rays * 0.68);
      ctx.globalAlpha = 0.47 + 0.16 * sin(8 * x - t + 1) + rays * 0.6 + pull * 0.15;
      ctx.drawImage(iris, i, back - veil * 0.76, 1, veil);
      ctx.globalAlpha = 0.58 + 0.1 * cos(13 * x + t) + rays + pull * 0.14;
      ctx.drawImage(ice, i, front - veil * 0.75, 1, veil);
    }
  }

  function resize() {
    const scale = Math.min(1, 960 / innerWidth, 820 / innerHeight);
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    // Skew the completed ribbon once, keeping adjacent strips seam-free.
    const tilt = overscan * Math.min(1, innerWidth / innerHeight);
    canvas.style.transform = `matrix(${1 + overscan}, 0, ${-tilt}, 1, 0, 0)`;
    paint();
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const elapsed = now - previous;
    const active = now - lastMove < 520;
    if (header.inert || elapsed < (active ? 22 : 48)) return;
    previous = now;
    const seconds = Math.min(elapsed, 80) / 1000;
    time += seconds;
    if (!active) target.strength = 0;
    for (const key of ["x", "y", "strength"]) {
      const speed = key === "strength" && !target.strength ? 1.6 : 10;
      pointer[key] += (target[key] - pointer[key]) * (1 - Math.exp(-speed * seconds));
    }
    paint();
  }

  function update() {
    button.setAttribute("aria-label", paused ? "播放极光" : "暂停极光");
    button.toggleAttribute("data-paused", paused);
    icon.setAttribute("d", paused
      ? "M6 5Q6 1 10 3L21 10Q24 12 21 14L10 21Q6 23 6 19Z"
      : "M5 5a2.5 2.5 0 0 1 5 0v14a2.5 2.5 0 0 1-5 0ZM14 5a2.5 2.5 0 0 1 5 0v14a2.5 2.5 0 0 1-5 0Z");
    cancelAnimationFrame(frame);
    target.strength = 0;
    if (paused || contrast.matches || document.hidden) return;
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function follow(event) {
    if (paused || header.inert || !event.isPrimary) return;
    lastMove = performance.now();
    target.x = event.clientX / innerWidth;
    target.y = event.clientY / innerHeight;
    if (pointer.strength < 0.05) {
      pointer.x = target.x;
      pointer.y = target.y;
    }
    target.strength = 1;
  }

  function release() {
    target.strength = 0;
  }

  button.addEventListener("click", () => {
    paused = !paused;
    try {
      if (paused) localStorage.setItem(preference, "1");
      else localStorage.removeItem(preference);
    } catch { /* Keep the choice for this visit only. */ }
    update();
  });
  reduce.addEventListener("change", () => {
    paused = initialPause();
    update();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      paused = initialPause();
      update();
    }
  });
  contrast.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  document.addEventListener("pointermove", follow, { passive: true });
  document.addEventListener("pointerdown", follow, { passive: true });
  document.documentElement.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") release();
  });
  document.addEventListener("pointercancel", release);

  window.addEventListener("resize", resize);
  resize();
  update();
})();
