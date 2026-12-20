import {syncScrollWeb} from "./scroll-web.js?v=thread";
import {clearTrail, syncTrail} from "./trail.js";
const header = document.querySelector("header");
const nav = document.querySelector("nav");
const toggle = header.querySelector("[aria-controls=navigation]");
const mobile = matchMedia("(max-width:780px)");
const webTop = document.querySelector("#web-top");
const links = [...nav.querySelectorAll("a")];

function menu(open = false) {
  toggle.hidden = !mobile.matches;
  toggle.setAttribute("aria-expanded", String(open));
  nav.hidden = mobile.matches && !open;
  header.classList.toggle("solid", open || scrollY > 20);
}
menu();
mobile.addEventListener("change", () => menu());
toggle.onclick = () => menu(nav.hidden);
document.addEventListener("click", (event) => {
  if (!toggle.contains(event.target)) menu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobile.matches && !nav.hidden) {
    menu();
    toggle.focus();
  }
});

const progressBar = document.querySelector("#reading-progress");
let lastScroll = 0;
let dropTimer;
function retractSpider() {
  clearTimeout(dropTimer);
  progressBar.classList.remove("hanging");
}
function updateProgress() {
  const range = document.documentElement.scrollHeight - innerHeight;
  const fraction = range > 0 ? Math.min(1,Math.max(0,scrollY/range)) : 0;
  progressBar.hidden = document.documentElement.dataset.theme !== "marvel" || fraction === 0;
  if (progressBar.hidden) {
    retractSpider();
    lastScroll = 0;
    return;
  }
  if (scrollY !== lastScroll) {
    retractSpider();
    dropTimer = setTimeout(() => progressBar.classList.add("hanging"), 440);
    progressBar.style.setProperty("--facing", scrollY > lastScroll ? 1 : -1);
    // Alternating sets of four legs move only as the page moves.
    const phase = fraction * innerWidth * Math.PI / 15;
    progressBar.style.setProperty("--step", (Math.sin(phase) * 10).toFixed(2) + "deg");
    lastScroll = scrollY;
  }
  progressBar.style.setProperty("--read", fraction);
  progressBar.setAttribute("aria-valuenow", Math.round(fraction*100));
}
new ResizeObserver(updateProgress).observe(document.body);
window.addEventListener("resize", updateProgress);
function highlight() {
  updateProgress();
  webTop.hidden = document.documentElement.dataset.theme !== "marvel" || scrollY < innerHeight * .65;
  header.classList.toggle(
    "solid",
    scrollY > 20 || (mobile.matches && !nav.hidden),
  );
  let current = links
    .filter(
      (a) =>
        document.querySelector(a.hash).getBoundingClientRect().top <=
        innerHeight * 0.38,
    )
    .pop();
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
    current = links.at(-1);
  for (const a of links) {
    if (a === current) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  }
}
highlight();
addEventListener("scroll", highlight, { passive: true });

const hero = document.querySelector("#home");
const motion = matchMedia("(prefers-reduced-motion:no-preference)");
const picker = header.querySelector(".theme-picker select");
const root = document.documentElement;
let stop, generation = 0;

async function enhance() {
  const request = ++generation;
  stop?.();
  stop = null;
  if (!motion.matches || navigator.connection?.saveData) return;
  try {
    const {start, startProfessional} = await import("./assets/scene.js?v=thwip");
    if (generation !== request) return;
    stop = root.dataset.theme === "professional" ? startProfessional(hero) : start(hero);
  } catch (error) {
    console.warn(error);
  }
}

function applyTheme(theme) {
  const professional = theme === "professional";
  root.dataset.theme = theme;
  syncTrail();
  syncScrollWeb();
  picker.value = theme;
  document.getElementById("marvel-style").media = professional ? "not all" : "all";
  document.title = "Md Ehtesham — " + (professional ? "Full Stack Developer" : "Marvel Fan Edition");
  document.querySelector('meta[name="theme-color"]').content = professional ? "#09080e" : "#100f11";
  document.querySelector('link[rel="icon"]').href = professional ? "assets/professional.svg" : "assets/mark.svg";
  highlight();
}

// Build a radial web in screen pixels so the arcs stay round on tall displays.
function spinWeb() {
  const w = innerWidth, h = innerHeight;
  const radius = Math.hypot(w * .58, h * .58);
  const strands = 18;
  const point = (r, i) => {
    const angle = (i + .12 * Math.sin(i * 4)) * 2 * Math.PI / strands;
    return [Math.round(r * Math.cos(angle)), Math.round(r * Math.sin(angle))];
  };
  let spokes = "", arcs = "";
  for (let i = 0; i < strands; i++) {
    spokes += "M0 0L" + point(radius, i);
    for (let j = 1; j <= 10; j++) {
      const r = radius * Math.pow(j / 10, 1.45);
      arcs += "M" + point(r, i) + "Q" + point(r * .82, i + .5) + " " + point(r, i + 1);
    }
  }
  const web = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  web.classList.add("web-wipe");
  web.setAttribute("aria-hidden", "true");
  web.setAttribute("viewBox", "0 0 " + w + " " + h);
  const group = document.createElementNS(web.namespaceURI, "g");
  group.setAttribute("transform", "translate(" + w * .5 + " " + h * .5 + ")");
  for (const [d, width] of [[spokes, 3.2], [arcs, 1.8]]) {
    const path = document.createElementNS(web.namespaceURI, "path");
    path.setAttribute("d", d);
    path.setAttribute("stroke-width", width);
    group.append(path);
  }
  web.append(group);
  document.body.append(web);
  return web;
}

applyTheme(root.dataset.theme);
const soundButton = header.querySelector(".sound-toggle");
const powerUp = new Audio("assets/suit-charge.wav");
powerUp.volume = .62;
const webShot = new Audio("assets/web-shot.wav");
webShot.volume = .56;
function setSound(enabled) {
  soundButton.setAttribute("aria-pressed", String(enabled));
  soundButton.textContent = enabled ? "Sound on" : "Sound off";
  if (!enabled) { webShot.pause(); powerUp.pause(); }
}
try { setSound(localStorage.getItem("portfolio-marvel.sound") !== "off"); } catch {}
soundButton.addEventListener("click", () => {
  const enabled = soundButton.getAttribute("aria-pressed") !== "true";
  setSound(enabled);
  try { localStorage.setItem("portfolio-marvel.sound", enabled ? "on" : "off"); } catch {}
});
function shootWeb() {
  if (soundButton.getAttribute("aria-pressed") !== "true" || document.hidden) return;
  webShot.currentTime = 0;
  webShot.play().catch(() => {});
}

// A short strand hits the pointer, then expands into a small web.
function castAt(x, y) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.classList.add("click-web");
  svg.setAttribute("aria-hidden", "true");
  svg.style.left = x + "px";
  svg.style.top = y + "px";
  const radius = Math.min(70, innerWidth * .13);
  const side = x < innerWidth / 2 ? 1 : -1;
  const vertical = y > innerHeight * .72 ? -1 : 1;
  const strand = document.createElementNS(ns, "path");
  strand.setAttribute("d", "M" + [side * radius * 2.6, vertical * radius * 2.9] +
    " Q" + [side * radius * .85, vertical * radius * 1.85] + " 0 0");
  strand.setAttribute("pathLength", "1");
  strand.setAttribute("stroke-dasharray", "1 1");
  const burst = document.createElementNS(ns, "path");
  const point = (i, scale) => {
    const a = i * Math.PI / 5 + .23;
    return [Math.cos(a) * radius * scale, Math.sin(a) * radius * scale];
  };
  let d = "";
  for (let i = 0; i < 10; i++) {
    d += "M0 0L" + point(i, i % 2 ? .97 : 1.15);
    for (const r of [.26, .54, .88]) {
      d += "M" + point(i, r) + "Q" + point(i + .5, r * .64) + " " + point(i + 1, r);
    }
  }
  burst.setAttribute("d", d);
  svg.append(strand, burst);
  (document.querySelector("dialog[open]") || document.body).append(svg);
  svg.addEventListener("animationend", event => {
    if (event.animationName === "web-impact") svg.remove();
  });
  setTimeout(() => svg.remove(), 850);
}

let press;
document.addEventListener("pointerdown", event => {
  press = {x:event.clientX, y:event.clientY};
}, true);
document.addEventListener("click", event => {
  if (root.dataset.theme !== "marvel" || !motion.matches || event.detail === 0 ||
      event.target.closest(".theme-picker, #web-top")) return;
  const {clientX:x, clientY:y} = event;
  if (press && Math.hypot(x - press.x, y - press.y) > 9) return;
  castAt(x, y);
  shootWeb();
});

webTop.addEventListener("click", event => {
  event.preventDefault();
  if (webTop.classList.contains("swinging")) return;
  if (motion.matches) {
    webTop.classList.add("swinging");
    shootWeb();
    setTimeout(() => webTop.classList.remove("swinging"), 950);
  }
  if (location.hash) history.replaceState(history.state, "", "#home");
  header.querySelector(".brand").focus({preventScroll:true});
  window.scrollTo({top:0,behavior:motion.matches ? "smooth" : "instant"});
});

let transition;
function openMarvel() {
  picker.value = "marvel";
  picker.focus({preventScroll:true});
  picker.dispatchEvent(new Event("change"));
}
header.querySelector(".theme-hint").addEventListener("click", openMarvel);
const reactor = hero.querySelector(".chest-core");
let chargeTimer;
function resetCharge() {
  clearTimeout(chargeTimer);
  chargeTimer = null;
  powerUp.pause();
  reactor.classList.remove("charging");
  reactor.removeAttribute("aria-busy");
}
reactor.addEventListener("click", () => {
  if (chargeTimer || root.dataset.theme !== "professional") return;
  if (!motion.matches) return openMarvel();
  reactor.classList.add("charging");
  reactor.setAttribute("aria-busy", "true");
  if (soundButton.getAttribute("aria-pressed") === "true") {
    powerUp.currentTime = 0;
    powerUp.play().catch(() => {});
  }
  chargeTimer = setTimeout(openMarvel, 1550);
});
window.addEventListener("pagehide", resetCharge);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) resetCharge();
});
picker.addEventListener("change", () => {
  const fromReactor = Boolean(chargeTimer);
  const theme = picker.value;
  if (theme === root.dataset.theme) return;
  const section = [...document.querySelectorAll("main section")].reverse()
    .find(el => el.getBoundingClientRect().top <= header.offsetHeight + 10);
  const offset = section?.getBoundingClientRect().top;
  let web;
  function switchTheme() {
    resetCharge();
    ++generation;
    stop?.();
    stop = null;
    applyTheme(theme);
    if (motion.matches) web = spinWeb();
    if (section && section !== hero) {
      scrollBy({top:section.getBoundingClientRect().top-offset,behavior:"instant"});
    }
  }

  clearTrail();
  if (motion.matches && !fromReactor) shootWeb();
  document.querySelectorAll(".click-web").forEach(el => el.remove());
  transition?.skipTransition();
  if (!motion.matches) {
    switchTheme();
  } else if (document.startViewTransition) {
    transition = document.startViewTransition(switchTheme);
    const current = transition;
    current.ready.catch(() => {
      if (current === transition && motion.matches) web?.classList.add("fallback");
    });
    current.finished.then(async () => {
      if (!web?.classList.contains("fallback")) web?.remove();
      else setTimeout(() => web.remove(), 850);
      if (current !== transition) return;
      transition = null;
      await enhance();
      if (motion.matches) hero.querySelector("canvas")?.animate([{opacity:0},{opacity:1}], {duration:220});
    });
  } else {
    switchTheme();
    enhance();
    web?.classList.add("fallback");
    setTimeout(() => web?.remove(), 850);
  }
});
motion.addEventListener("change", enhance);
function startScene() {
  const intro = document.getElementById("comic-intro");
  if (!intro) return enhance();
  const initial = generation;
  const observer = new MutationObserver(() => {
    if (intro.isConnected) return;
    observer.disconnect();
    if (generation === initial) enhance();
  });
  observer.observe(document.body, {childList:true});
}
if (document.readyState === "complete") startScene();
else addEventListener("load", startScene, { once: true });

const resumes = header.querySelector("details.resume");
document.addEventListener("click", event => {
  if (!resumes.contains(event.target) || event.target.closest(".downloads a")) {
    resumes.open = false;
  }
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && resumes.open) {
    resumes.open = false;
    resumes.querySelector("summary").focus();
  }
});
resumes.addEventListener("focusout", event => {
  if (!resumes.contains(event.relatedTarget)) resumes.open = false;
});

const viewer = document.querySelector("#screenshot");
for (const button of document.querySelectorAll(".shot")) {
  button.addEventListener("click", () => {
    const image = button.querySelector("img");
    viewer.querySelector("#shot-title").textContent = button.nextElementSibling.textContent;
    viewer.querySelector("img").src = image.src;
    viewer.querySelector("img").alt = image.alt;
    viewer.showModal();
  });
}
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
