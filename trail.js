const fineMouse = matchMedia("(hover:hover) and (pointer:fine)");
const trail = document.createElement("canvas");
trail.className = "silk-trail";
trail.setAttribute("aria-hidden", "true");
const pen = trail.getContext("2d");
const lifetime = 320;
let points = [];
let frame = 0;

export function clearTrail() {
  cancelAnimationFrame(frame);
  frame = 0;
  points = [];
  trail.remove();
}

function paint() {
  const now = performance.now();
  points = points.filter(p => now - p.time < lifetime);
  if (!points.length) return clearTrail();
  const head = points[points.length - 1];
  const left = head.x - 260, top = head.y - 260;
  trail.style.transform = 'translate(' + left + 'px,' + top + 'px)';
  const scale = trail.width / 520;
  pen.setTransform(scale,0,0,scale,-left*scale,-top*scale);
  pen.clearRect(left,top,520,520);
  // Space the cross threads by distance, independent of the mouse polling rate.
  let previous = head, distance = 0, next = 8;
  let previousThread;
  const web = new Path2D();
  for (let i=points.length-2; i>=0 && distance<230; i--) {
    const p = points[i], dx = p.x-previous.x, dy = p.y-previous.y;
    const length = Math.hypot(dx,dy);
    while (next <= distance + length && next < 230) {
      const u = dx/length, v = dy/length;
      const x = previous.x + u*(next-distance), y = previous.y + v*(next-distance);
      const spread = 1 + 7*Math.sin(Math.PI*next/230);
      const a = [x-v*spread,y+u*spread], b = [x+v*spread,y-u*spread];
      if (previousThread) {
        for (const [from,to] of [[previousThread.a,a],[previousThread.b,b],[previousThread.mid,[x,y]]]) {
          web.moveTo(...from);
          web.lineTo(...to);
        }
        web.moveTo(...a);
        web.quadraticCurveTo(x-u*6,y-v*6,...b);
      }
      previousThread = {a,b,mid:[x,y]};
      next += 13;
    }
    previous = p;
    distance += length;
  }
  pen.lineCap = "round";
  pen.globalAlpha = Math.max(0, 1-(now-head.time)/lifetime);
  pen.lineWidth = 2.6;
  pen.strokeStyle = "rgba(11,17,42,.44)";
  pen.stroke(web);
  pen.lineWidth = 1.15;
  pen.strokeStyle = "rgba(222,249,255,.94)";
  pen.stroke(web);
  frame = requestAnimationFrame(paint);
}

function track(event) {
  if (event.pointerType !== "mouse" || event.buttons) return clearTrail();
  const x = event.clientX, y = event.clientY;
  const prior = points[points.length-1];
  if (prior && Math.hypot(x-prior.x,y-prior.y)<2) return;
  points.push({x,y,time:performance.now()});
  if (!frame) {
    trail.width = trail.height = Math.round(520*Math.min(devicePixelRatio,2));
    document.body.append(trail);
    frame = requestAnimationFrame(paint);
  }
}

export function syncTrail() {
  clearTrail();
  document.removeEventListener("pointermove", track);
  if (pen && document.documentElement.dataset.theme === "marvel" && fineMouse.matches &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    document.addEventListener("pointermove", track, {passive:true});
  }
}
fineMouse.addEventListener("change", syncTrail);
matchMedia("(prefers-reduced-motion:reduce)").addEventListener("change", syncTrail);
document.documentElement.addEventListener("pointerleave", clearTrail);
window.addEventListener("blur", clearTrail);
document.addEventListener("pointerdown", clearTrail);
