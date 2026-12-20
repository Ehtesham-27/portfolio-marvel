import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import {WebGLRenderer, Scene, OrthographicCamera, Mesh, Group, MeshStandardMaterial,
  DirectionalLight, HemisphereLight, CanvasTexture, SRGBColorSpace, 
  ExtrudeGeometry, PlaneGeometry} from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

function part(parent, geometry, color, x=0,y=0,z=0) {
  const mesh = new Mesh(geometry,new MeshStandardMaterial({color,roughness:.36}));
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}

function key(label, color, ink) {
  const group = new Group();
  part(group,new RoundedBoxGeometry(1,1,.38,5,.14),color);
  part(group,new RoundedBoxGeometry(.94,.94,.12,4,.06),0x49375f,0,0,-.19);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle=ctx.strokeStyle=ink;
  ctx.lineWidth=24;
  ctx.lineJoin=ctx.lineCap="round";
  ctx.textAlign="center";
  ctx.font="bold 63px Arial";
  if(label==="Codex"){
    ctx.stroke(new Path2D("M176 294 C78 286 85 161 157 151 C197 44 347 70 357 169 C440 186 419 294 350 294 Z M207 168 L252 212 L207 255 M282 254 H324"));
  } else if(label==="Claude Code"){
    ctx.fillRect(143,122,226,128);
    ctx.fillRect(106,185,300,44);
    for(const x of [157,197,290,330]) ctx.fillRect(x,248,25,42);
    for(const x of [183,307]) ctx.clearRect(x,160,22,42);
  }
  ctx.fillText(label,256,393,416);
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  const face=part(group,new PlaneGeometry(.89,.89),0xffffff,0,0,.192);
  face.material.map=map;
  face.material.transparent=true;
  return group;
}

// Build the raised emblem from the same paths as its accessible link.
function profileLogo(link, color) {
  const group = new Group();
  part(group, new RoundedBoxGeometry(.94,.94,.31,6,.17), color);
  const svg = link.querySelector("svg").cloneNode(true);
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const { paths } = new SVGLoader().parse(svg.outerHTML);
  for (const path of paths) {
    const geometry = new ExtrudeGeometry(path.toShapes(), {
      depth: 1.45, bevelThickness: .15, bevelSize: .12, bevelSegments: 3
    });
    geometry.translate(-12,-12,0);
    geometry.rotateX(Math.PI);
    geometry.scale(.03,.03,.03);
    part(group, geometry, 0xffffff, 0, 0, .198);
  }
  return group;
}

export function start(hero) {
  const layer = hero.querySelector(".objects");
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 4000);
  camera.position.z = 2000;
  const scene = new Scene();
  const links = [...hero.querySelectorAll(".profiles a")];
  const logos = [profileLogo(links[0], 0x242337), profileLogo(links[1], 0x086bc5)];
  const props=[key("Codex",0x233b81,"#ffffff"),key("Claude Code",0xffe9da,"#d45128")];
  const light=new DirectionalLight(0xfff7f3,2.25);
  light.position.set(-3,5,6);
  const edge=new DirectionalLight(0xc480ff,3);
  edge.position.set(4,0,-2);
  scene.add(...props,...logos,light,edge,new HemisphereLight(0xffffff,0xb48adb,1.42));
  layer.append(renderer.domElement);
  layer.classList.add("live");
  function resize() {
    const w = layer.clientWidth,
      h = layer.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 781 ? 1.25 : 1.6));
    renderer.setSize(w, h, false);
    Object.assign(camera, {
      left: -w / 2,
      right: w / 2,
      top: h / 2,
      bottom: -h / 2,
    });
    camera.updateProjectionMatrix();
    const unit=Math.min(w*(w<=600?.142:.083),h*.135);
    props.forEach(obj=>obj.scale.setScalar(unit));
    logos.forEach((logo,i)=>{
      const link = links[i];
      logo.position.set(link.offsetLeft-w/2,h/2-link.offsetTop,0);
      logo.userData.size = link.offsetWidth * .88;
    });
  }
  hero.classList.add("logos-ready");
  const size = new ResizeObserver(resize);
  size.observe(layer);
  resize();
  let x = 0,
    y = 0,
    u = 0,
    v = 0,
    frame;
  function move(e) {
    x = e.clientX / innerWidth - 0.5;
    y = e.clientY / innerHeight - 0.5;
  }
  function reset() {
    x = y = 0;
  }
  function draw(time) {
    const t = time * 0.00036,
      w = layer.clientWidth,
      h = layer.clientHeight;
    u += (x - u) * 0.07;
    v += (y - v) * 0.07;
    const mobile=w<=600;
    const spread=mobile?.385:w/h<1.2?.35:.29;
    const positions=[[-spread,mobile?.14:.022,-.26],[spread,mobile?.075:.008,.23]];
    props.forEach((obj,i)=>{
      const [px,py,angle]=positions[i];
      const drift=mobile?5:15;
      obj.position.set(px*w+u*drift,py*h+Math.sin(t*2+i)*drift*.45-v*drift,0);
      obj.rotation.set(.23+v*.42,Math.sign(px)*-.32+u*.58,angle+.06*Math.sin(t+i),"ZXY");
    });
    logos.forEach((logo,i)=>{
      const active = links[i].matches(":hover, :focus-visible");
      const side = i ? -1 : 1;
      const tilt = active ? .15 : 1;
      logo.rotation.set((.24 + v*.36)*tilt, (side*.42 + u*.5)*tilt,
        (-side*.21 + .065*Math.sin(t*2+i))*tilt, "ZXY");
      logo.scale.setScalar(logo.userData.size*(active ? 1.15 : 1));
    });
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }
  const visible = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(draw);
  });
  // Paint before the browser captures the new theme.
  if (hero.getBoundingClientRect().bottom > 0) draw(performance.now());
  visible.observe(hero);
  hero.addEventListener("pointermove", move);
  hero.addEventListener("pointerleave", reset);
  return () => {
    visible.disconnect();
    size.disconnect();
    cancelAnimationFrame(frame);
    hero.removeEventListener("pointermove", move);
    hero.removeEventListener("pointerleave", reset);

    hero.classList.remove("logos-ready");
    layer.classList.remove("live");
    renderer.domElement.remove();
    scene.traverse(obj=>{
      if(!obj.isMesh) return;
      obj.geometry.dispose();
      obj.material.map?.dispose();
      obj.material.dispose();
    });
    renderer.dispose();
  };
}

