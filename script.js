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
let stop;
async function enhance() {
  if (!motion.matches || navigator.connection?.saveData) {
    stop?.();
    stop = null;
    return;
  }
  try {
    const { start } = await import("./assets/scene.js");
    if (motion.matches && !stop) stop = start(hero);
  } catch (error) {
    console.warn(error);
    // CSS lighting and shapes remain available without WebGL.
  }
}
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
