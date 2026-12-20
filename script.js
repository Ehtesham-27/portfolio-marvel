const header = document.querySelector("header");
const nav = document.querySelector("nav");
const toggle = header.querySelector("button");
const mobile = matchMedia("(max-width:780px)");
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

function highlight() {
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
    const {start, startProfessional} = await import("./assets/scene.js?v=fade");
    if (generation !== request) return;
    stop = root.dataset.theme === "professional" ? startProfessional(hero) : start(hero);
  } catch (error) {
    console.warn(error);
  }
}

function applyTheme(theme) {
  const professional = theme === "professional";
  root.dataset.theme = theme;
  picker.value = theme;
  document.getElementById("marvel-style").disabled = professional;
  document.title = "Md Ehtesham — " + (professional ? "Full Stack Developer" : "Marvel Fan Edition");
  document.querySelector('meta[name="theme-color"]').content = professional ? "#09080e" : "#100f11";
  document.querySelector('link[rel="icon"]').href = professional ? "assets/professional.svg" : "assets/mark.svg";
  highlight();
}

applyTheme(root.dataset.theme);
let transition;
picker.addEventListener("change", () => {
  const theme = picker.value;
  if (theme === root.dataset.theme) return;
  const section = [...document.querySelectorAll("main section")].reverse()
    .find(el => el.getBoundingClientRect().top <= header.offsetHeight + 10);
  const offset = section?.getBoundingClientRect().top;
  function switchTheme() {
    ++generation;
    stop?.();
    stop = null;
    applyTheme(theme);
    try { localStorage.setItem("portfolio-marvel.theme", theme); } catch {}
    if (section && section !== hero) {
      scrollBy({top:section.getBoundingClientRect().top-offset,behavior:"instant"});
    }
  }

  transition?.skipTransition();
  if (!motion.matches) {
    switchTheme();
  } else if (document.startViewTransition) {
    transition = document.startViewTransition(switchTheme);
    const current = transition;
    const fadeIn = () => document.body.animate?.([{opacity:.55}, {opacity:1}], {duration:320,easing:"ease-out"});
    current.ready.catch(() => {
      if (current === transition && motion.matches) fadeIn();
    });
    current.finished.then(async () => {
      if (current !== transition) return;
      transition = null;
      await enhance();
      if (motion.matches) hero.querySelector("canvas")?.animate([{opacity:0},{opacity:1}], {duration:220});
    });
  } else {
    switchTheme();
    enhance();
    document.body.animate?.([{opacity:.55}, {opacity:1}], {duration:320,easing:"ease-out"});
  }
});
motion.addEventListener("change", enhance);
if (document.readyState === "complete") enhance();
else addEventListener("load", enhance, { once: true });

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
