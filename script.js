import {syncScrollWeb} from "./scroll-web.js?v=armor";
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

applyTheme(root.dataset.theme);
const soundButton = header.querySelector(".sound-toggle");
const powerDown = new Audio("assets/suit-down.wav");
powerDown.volume = .62;
const powerUp = new Audio("assets/suit-charge.wav");
powerUp.volume = .62;
const webShot = new Audio("assets/web-shot.wav");
webShot.volume = .56;
function setSound(enabled) {
  soundButton.setAttribute("aria-pressed", String(enabled));
  soundButton.textContent = enabled ? "Sound on" : "Sound off";
  if (!enabled) { webShot.pause(); powerUp.pause(); powerDown.pause(); }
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
let returnGlow;
const chargeDuration = 480;
function animateSparks(inward) {
  const sparks = document.createElement("span");
  sparks.className = "core-sparks";
  sparks.setAttribute("aria-hidden", "true");
  reactor.before(sparks);
  const reach = reactor.offsetWidth * 4;
  for (let i = 0; i < 32; i++) {
    const dot = document.createElement("span");
    dot.style.width = dot.style.height = (2 + Math.random() * 2.5) + "px";
    sparks.append(dot);
    const angle = (i + Math.random()) * 2 * Math.PI / 32;
    const distance = reach * (.42 + Math.random() * .58);
    const path = t => `rotate(${angle}rad) translateX(${distance*t}px)`;
    dot.animate([
      {transform:path(0), opacity:0},
      {transform:path(.25), opacity:1, offset:.2},
      {transform:path(.78), opacity:.85, offset:.68},
      {transform:path(1) + " scale(.2)", opacity:0}
    ], {duration:inward ? chargeDuration - 115 + Math.random()*60 : 650 + Math.random()*390,
        delay:Math.random() * (inward ? 35 : 65),
        direction:inward ? "reverse" : "normal",
        easing:"cubic-bezier(.2,.55,.35,1)", fill:"both"});
  }
  return sparks;
}
function emitReactorRipple() {
  const ring = document.createElement("span");
  ring.className = "reactor-ripple";
  ring.setAttribute("aria-hidden", "true");
  reactor.before(ring);
  const sparks = animateSparks(false);
  const pulse = ring.animate([
    {transform:"scale(.09)", opacity:0},
    {transform:"scale(.22)", opacity:1, offset:.12},
    {transform:"scale(.68)", opacity:.6, offset:.55},
    {transform:"scale(1)", opacity:0}
  ], {duration:1150, easing:"cubic-bezier(.2,.55,.35,1)", fill:"forwards"});
  pulse.onfinish = () => {
    ring.remove();
    sparks.remove();
  };
}
let chargeTimer;
function resetCharge(stopAudio = true) {
  if (chargeTimer) hero.querySelector(".core-sparks")?.remove();
  clearTimeout(chargeTimer);
  chargeTimer = null;
  if (stopAudio) powerUp.pause();
  reactor.classList.remove("charging");
  reactor.removeAttribute("aria-busy");
}
reactor.addEventListener("click", () => {
  if (chargeTimer || root.dataset.theme !== "professional") return;
  if (!motion.matches) return openMarvel();
  returnGlow?.cancel();
  hero.querySelectorAll(".reactor-ripple, .core-sparks").forEach(el => el.remove());
  animateSparks(true);
  reactor.classList.add("charging");
  reactor.setAttribute("aria-busy", "true");
  if (soundButton.getAttribute("aria-pressed") === "true") {
    powerUp.playbackRate = 1;
    powerUp.currentTime = 0;
    powerUp.play().catch(() => {});
  }
  chargeTimer = setTimeout(openMarvel, chargeDuration);
});
window.addEventListener("pagehide", resetCharge);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) resetCharge();
});
picker.addEventListener("change", async () => {
  const fromReactor = Boolean(chargeTimer);
  hero.querySelectorAll(".reactor-ripple, .core-sparks").forEach(el => el.remove());
  returnGlow?.cancel();
  const reverse = picker.value === "professional";
  const theme = picker.value;
  if (theme === root.dataset.theme) return;
  const section = [...document.querySelectorAll("main section")].reverse()
    .find(el => el.getBoundingClientRect().top <= header.offsetHeight + 10);
  const offset = section?.getBoundingClientRect().top;

  function switchTheme() {
    if (fromReactor) resetCharge(false);
    ++generation;
    stop?.();
    stop = null;
    applyTheme(theme);

    if (!motion.matches && section && section !== hero) {
      scrollBy({top:section.getBoundingClientRect().top-offset,behavior:"instant"});
    }
  }

  clearTrail();
  document.querySelectorAll(".click-web").forEach(el => el.remove());
  transition?.remove();
  transition = null;
  if (!motion.matches) {
    switchTheme();
    enhance();
    return;
  }

  const armor = document.querySelector("#armor-template").content.firstElementChild.cloneNode(true);
  transition = armor;
  document.body.append(armor);
  if (!fromReactor && soundButton.getAttribute("aria-pressed") === "true") {
    const sound = reverse ? powerDown : powerUp;
    (reverse ? powerUp : powerDown).pause();
    sound.currentTime = 0;
    sound.playbackRate = reverse ? 1 : 1.55;
    sound.play().catch(() => {});
  }
  if (reverse) {
    // Cover the layout swap before locating the incoming portrait.
    armor.classList.add("returning");
    await armor.animate([{opacity:0},{opacity:1}], {duration:230,easing:"ease-in-out"}).finished;
    if (transition !== armor) return;
    switchTheme();
  }
  const target = reactor.getBoundingClientRect();
  if (target.top < header.offsetHeight || target.bottom > innerHeight) {
    window.scrollTo({top:0,behavior:"instant"});
    const bottom = reactor.getBoundingClientRect().bottom;
    if (bottom > innerHeight) scrollBy({top:bottom-innerHeight+32,behavior:"instant"});
    if (location.hash) history.replaceState(history.state,"","#home");
  }
  // Both directions use the same point on the Professional portrait.
  const box = reactor.getBoundingClientRect();
  const w = armor.clientWidth, h = armor.clientHeight;
  const onScreen = box.width && box.top >= 0 && box.bottom <= h + 2;
  const x = onScreen ? box.left + box.width / 2 : w / 2;
  const y = onScreen ? box.top + box.height * .48 : h / 2;
  const radius = Math.ceil(Math.hypot(Math.max(x,w-x), Math.max(y,h-y))) + 3;
  const duration = reverse ? 1090 : fromReactor ? 870 : 730;
  const hud = armor.querySelector(".armor-hud");
  const size = hud.offsetWidth;
  const startScale = onScreen ? box.width / size * 1.45 : .16;
  const origin = "translate(" + (x-w/2) + "px," + (y-h/2) + "px)";
  const timing = {
    duration, easing:"cubic-bezier(.42,0,.22,1)", fill:"forwards",
    direction:reverse ? "reverse" : "normal"
  };
  const iris = r => "circle(" + r + "px at " + x + "px " + y + "px)";
  armor.style.setProperty("--lock-time", duration + "ms");
  armor.classList.add("active");
  hud.animate([
    {transform:origin+" scale("+startScale+")"},
    {transform:"translate(0,0) scale(1)"}
  ], timing);
  // A luminous wave follows the iris to the farthest viewport corner.
  const wave = document.createElement("div");
  wave.className = "charge-wave";
  wave.style.left = x + "px";
  wave.style.top = y + "px";
  wave.style.width = 2 * radius + "px";
  armor.append(wave);
  wave.animate([{transform:"scale(0)"},{transform:"scale(1)"}],timing);
  try {
    if (reverse) {
      // Peak as the iris closes, then ease back to the current hover or idle style.
      const rise = 260, fade = 1900;
      returnGlow = reactor.animate([
        {offset:0, easing:"ease-in"},
        {offset:rise / (rise + fade), easing:"cubic-bezier(.22,0,.28,1)",
          filter:"brightness(1.85) drop-shadow(0 0 7px #bfffff) drop-shadow(0 0 19px #00caff)"},
        {offset:1}
      ], {delay:duration - rise, duration:rise + fade});
      armor.animate([{opacity:1},{opacity:.92,offset:.35},{opacity:.55,offset:.75},{opacity:0}],
        {duration, easing:"ease-in-out", fill:"forwards"});
    }
    await armor.animate([{clipPath:iris(0)},{clipPath:iris(radius)}],timing).finished;
    if (transition !== armor) return;
    if (reverse) {
      if (motion.matches) emitReactorRipple();
      return;
    }
    switchTheme();
    hud.animate([{transform:"scale(1)"},{transform:"scale(2.1)"}],
      {duration:520,easing:"cubic-bezier(.5,0,.7,1)",fill:"forwards"});
    await armor.animate([{opacity:1},{opacity:0}], {
      delay:65,duration:455,easing:"ease-in-out",fill:"forwards"
    }).finished;
  } finally {
    armor.remove();
    if (transition === armor) {
      transition = null;
      await enhance();
      if (motion.matches) hero.querySelector("canvas")?.animate([{opacity:0},{opacity:1}], {duration:220});
    }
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
