const motion = matchMedia("(prefers-reduced-motion: no-preference)");
let dispose;

// A quarter web anchored to each corner, with curved threads between the rays.
function corner() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 200 200");
  const point = (radius, index) => {
    const angle = index * Math.PI / 14;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  };
  function thread(d, start, duration) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d);
    path.setAttribute("pathLength", "1");
    path.style.setProperty("--start", start);
    path.style.setProperty("--speed", 1 / duration);
    svg.append(path);
  }
  for (let i = 1; i < 7; i++) {
    thread("M0 0L" + point(198, i), 0, .94);
  }
  for (const r of [24, 44, 69, 100, 139, 186]) {
    let d = "M" + point(r, 0);
    for (let i = 0; i < 7; i++) {
      d += "Q" + point(r * .84, i + .5) + " " + point(r, i + 1);
    }
    thread(d, r / 250, .24);
  }
  return svg;
}

export function syncScrollWeb() {
  dispose?.();
  dispose = null;
  if (!motion.matches || document.documentElement.dataset.theme !== "marvel") return;
  const layer = document.createElement("div");
  layer.className = "scroll-web";
  layer.setAttribute("aria-hidden", "true");
  const top = corner();
  layer.append(top, top.cloneNode(true));
  document.body.append(layer);
  let frame = 0, timer;
  function draw() {
    frame = 0;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const fraction = Math.min(1, Math.max(0, scrollY / max));
    // Weave and unwind twice along the way, then finish at the contact section.
    const progress = .5 - .5 * Math.cos(5 * Math.PI * fraction);
    layer.style.setProperty("--weave", (.26 + .74 * progress).toFixed(4));
    layer.hidden = scrollY < 3;
  }
  const shot = new Audio("assets/web-shot.wav");
  shot.volume = .23;
  const sound = document.querySelector(".sound-toggle");
  const silence = () => shot.pause();
  let lastShot = -Infinity;

  function scroll(event) {
    const now = performance.now();
    if (event.type === "scroll" && scrollY >= 3 && !document.hidden &&
        !layer.classList.contains("moving") && now - lastShot >= 1200 &&
        sound.getAttribute("aria-pressed") === "true" &&
        !document.querySelector("#comic-intro, .armor-wipe, .click-web, #web-top.swinging")) {
      lastShot = now;
      shot.currentTime = 0;
      shot.play().catch(() => {});
    }
    if (!frame) frame = requestAnimationFrame(draw);
    layer.classList.add("moving");
    clearTimeout(timer);
    timer = setTimeout(() => {
      layer.classList.remove("moving");
      if (shot.paused || !shot.currentTime) silence();
    }, 360);
  }
  draw();
  sound.addEventListener("click", silence);
  document.addEventListener("visibilitychange", silence);
  window.addEventListener("scroll", scroll, {passive:true});
  window.addEventListener("resize", scroll);
  dispose = () => {
    silence();
    sound.removeEventListener("click", silence);
    document.removeEventListener("visibilitychange", silence);
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    window.removeEventListener("scroll", scroll);
    window.removeEventListener("resize", scroll);
    layer.remove();
  };
}
motion.addEventListener("change", syncScrollWeb);
