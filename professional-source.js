import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  Mesh,
  TorusKnotGeometry,
  TorusGeometry,
  ShaderMaterial,
} from "three";

export function start(hero) {
  const layer = hero.querySelector(".objects");
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 4000);
  camera.position.z = 2000;
  const scene = new Scene();
  // Simulate curved studio softboxes reflected in tinted chrome.
  const chrome = new ShaderMaterial({
    vertexShader: `
      varying vec3 n;
      void main(){
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n;
      void main(){
        vec3 N = normalize(n);
        vec3 r = reflect(vec3(0.,0.,-1.),N);
        float band = sin(5.*r.y + 3.*r.x + 1.4*r.z);
        vec3 violet = mix(vec3(.32,.15,.92),vec3(.98,.22,.69),.5+.5*r.x);
        vec3 col = vec3(.065,.035,.12) + violet*(.35+.22*band+.17*r.y);
        col += vec3(.92,.82,1.) * pow(max(0.,band),16.) * (.66+.34*r.z);
        col += violet * pow(1.-abs(N.z),2.);
        col += vec3(.75,.61,1.)*pow(max(dot(r,normalize(vec3(-.6,.8,.3))),0.),10.);
        gl_FragColor=vec4(col,1.);
      }`,
  });
  const knot = new Mesh(new TorusKnotGeometry(1, 0.36, 176, 28), chrome);
  const ring = new Mesh(new TorusGeometry(1, 0.4, 48, 100), chrome);
  scene.add(knot, ring);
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
    knot.scale.setScalar(w * 0.032);
    ring.scale.setScalar(w * 0.034);
  }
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
    const offset = w * (w / h < 1.2 ? 0.39 : 0.32);
    knot.position.set(
      -offset + u * 50,
      Math.sin(t * 2) * 10 - v * 42 + scrollY * 0.17,
      0,
    );
    ring.position.set(
      offset - u * 54,
      -h * 0.038 + Math.cos(t * 2) * 12 + v * 46 + scrollY * 0.24,
      0,
    );
    knot.rotation.set(0.35 + v, 0.4 + u, t * 0.48);
    ring.rotation.set(0.62 + v, 0.75 + u, t * 0.6, "ZXY");

    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }
  const visible = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(draw);
  });
  visible.observe(hero);
  hero.addEventListener("pointermove", move);
  hero.addEventListener("pointerleave", reset);
  return () => {
    visible.disconnect();
    size.disconnect();
    cancelAnimationFrame(frame);
    hero.removeEventListener("pointermove", move);
    hero.removeEventListener("pointerleave", reset);

    layer.classList.remove("live");
    renderer.domElement.remove();
    knot.geometry.dispose();
    ring.geometry.dispose();
    chrome.dispose();
    renderer.dispose();
  };
}
