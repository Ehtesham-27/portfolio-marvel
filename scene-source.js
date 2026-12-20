export {start as startProfessional} from "./professional-source.js";
import {setupSounds} from "./sounds.js";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
import {TessellateModifier} from "three/addons/modifiers/TessellateModifier.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import {CanvasTexture,PlaneGeometry,MeshBasicMaterial,AdditiveBlending,Vector3,WebGLRenderer, Scene, OrthographicCamera, Mesh, Group, MeshStandardMaterial,
  DirectionalLight, HemisphereLight, PMREMGenerator, 
  ExtrudeGeometry, Shape, CylinderGeometry, TorusGeometry} from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

function part(parent, geometry, color, x=0,y=0,z=0) {
  const mesh = new Mesh(geometry,new MeshStandardMaterial({color,roughness:.36}));
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}

function eyeLights(model) {
  const lights=new Group();
  model.add(lights);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext("2d");
  const glow=ctx.createRadialGradient(64,64,0,64,64,64);
  glow.addColorStop(0,"white");
  glow.addColorStop(.26,"#67faff");
  glow.addColorStop(.53,"#00baff99");
  glow.addColorStop(1,"#006bff00");
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,128,128);
  const map=new CanvasTexture(canvas);
  for(const side of [-1,1]){
    const halo=new Mesh(new PlaneGeometry(.53,.26),new MeshBasicMaterial({
      map,transparent:true,depthWrite:false,blending:AdditiveBlending
    }));
    halo.position.set(side*.18,.015,.534);
    halo.rotation.set(0,side*.32,side*.22,"YXZ");
    lights.add(halo);
  }
  return lights;
}

function lightning(model) {
  const arcs=new Group();
  model.add(arcs);
  // Each bolt has a white core and two translucent blue shells.
  function bolt(points,weight=1){
    let start=new Vector3(...points[0]);
    for(const point of points.slice(1)){
      const end=new Vector3(...point);
      const direction=end.clone().sub(start);
      for(const [radius,color,opacity] of [[.04,0x0066ff,.24],[.021,0x00bdff,.72],[.009,0xffffff,1]]){
        const r=radius*weight;
        const segment=new Mesh(new CylinderGeometry(r,r,direction.length()+r,6),
          new MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:AdditiveBlending}));
        segment.position.lerpVectors(start,end,.5);
        segment.quaternion.setFromUnitVectors(new Vector3(0,1,0),direction.clone().normalize());
        arcs.add(segment);
      }
      start=end;
    }
  }
  for(const d of [-1,1]){
    bolt([[d*.47,.46,0],[d*.62,.57,.09],[d*.63,.4,.17],[d*.78,.42,.16],
      [d*.62,.16,.16],[d*.71,.12,.05],[d*.43,-.13,-.08],[d*.48,-.03,-.12],[d*.34,.08,-.15]]);
    bolt([[d*.63,.4,.17],[d*.81,.54,.13],[d*.78,.6,.08],[d*.91,.73,0]],.55);
    bolt([[d*.44,.54,.1],[d*.19,.69,.11],[d*.22,.6,.17],[0,.72,.08]],.76);
    bolt([[d*.35,.1,d*.22],[d*.13,-.07,d*.16],[d*.24,-.09,d*.12],[d*.05,-.32,d*.03]],.65);
  }
  return arcs;
}

function helmet() {
  const g=new Group(), red=0x991021, gold=0xffbd45, dark=0x220f18;
  const shell=part(g,new RoundedBoxGeometry(.86,1.1,.86,10,.32),red,0,.04,-.035);
  const pos=shell.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const jaw=Math.max(0,-pos.getY(i));
    pos.setX(i,pos.getX(i)*(1-.78*jaw));
    pos.setZ(i,pos.getZ(i)+jaw*.32);
  }
  shell.geometry.computeVertexNormals();
  const subdivide=new TessellateModifier(.055,7);
  function plate(points,z,color,depth=.025) {
    const shape=new Shape();
    points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
    shape.closePath();
    const blank=new ExtrudeGeometry(shape,{depth,bevelSize:.006,bevelThickness:.006,bevelSegments:2});
    const surface=subdivide.modify(blank);
    blank.dispose();
    // Wrap the plates around the temples and taper the chin.
    const pos=surface.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i);
      pos.setZ(i,pos.getZ(i)+.082-.94*x*x-.36*y*y);
    }
    surface.computeVertexNormals();
    return part(g,surface,color,0,0,z);
  }
  plate([[-.36,.08],[-.33,.37],[-.19,.47],[-.13,.24],[.13,.24],[.19,.47],[.33,.37],[.36,.08],[.30,-.10],[.32,-.19],[.16,-.43],[-.16,-.43],[-.32,-.19],[-.30,-.10]],.38,gold);
  plate([[-.17,.46],[.17,.46],[.115,.26],[-.115,.26]],.38,red);
  plate([[-.22,-.39],[-.14,-.51],[.14,-.51],[.22,-.39],[.14,-.34],[-.14,-.34]],.40,red);
  plate([[-.2,-.33],[-.13,-.274],[.13,-.274],[.2,-.33],[.12,-.31],[-.12,-.31]],.416,dark);
  for(const s of [-1,1]){
    const mirror=pts=>pts.map(([x,y])=>[x*s,y]);
    part(g,new CylinderGeometry(.14,.14,.075,24),red,s*.43,.01,0).rotation.z=Math.PI/2;
    plate(mirror([[.035,.02],[.33,.098],[.29,-.014],[.11,-.062],[.044,-.046]]),.412,dark);
    const eye=plate(mirror([[.067,.007],[.30,.064],[.269,.007],[.112,-.035]]),.442,0xbfffff,.01);
    eye.material.emissive.setHex(0x87efff);
    for(const [radius,offset,color] of [[.119,.47,dark],[.102,.48,red],[.071,.49,0x822020]]){
      part(g,new CylinderGeometry(radius,radius,.016,36),color,s*offset,.01,0).rotation.z=Math.PI/2;
    }
    plate(mirror([[.295,-.07],[.29,-.18],[.166,-.35],[.14,-.25]]),.414,0xb9651c);
  }
  return g;
}

function hammer(){
  const g=new Group(), silver=0xc2d0dc, iron=0x475363;
  function ring(y,r,h,color){
    return part(g,new CylinderGeometry(r,r,h,24),color,0,y,0);
  }
  ring(-.24,.064,.8,0x612315);
  for(let i=0;i<8;i++){
    const grip=ring(-.54+i*.081,.068,.063,0x80361f);
    grip.rotation.z=.16;
    grip.material.roughness=.83;
  }
  for(let i=0;i<8;i++) ring(-.58+i*.083,.069,.018,silver).rotation.z=.16;
  ring(-.62,.084,.059,iron);
  ring(.02,.092,.12,silver);
  for(const side of [-1,1]){
    for(const y of [.106,.494]){
      part(g,new RoundedBoxGeometry(.59,.012,.015,2,.005),iron,0,y,side*.226);
    }
    for(const x of [-.265,.265]){
      for(const y of [.15,.45]){
        part(g,new CylinderGeometry(.015,.015,.012,12),iron,x,y,side*.226).rotation.x=Math.PI/2;
      }
    }
    for(let j=0;j<3;j++){
      const engraving=part(g,new TorusGeometry(.078,.009,6,40),0x637487,0,.30,side*.228);
      engraving.scale.x=.52;
      engraving.rotation.z=j*Math.PI/3;
    }
  }
  const loop=part(g,new TorusGeometry(.085,.016,8,30),0x562415,.08,-.72,0);
  loop.scale.y=1.55;
  loop.rotation.z=.62;
  part(g,new RoundedBoxGeometry(.84,.48,.44,2,.055),iron,0,.30);
  part(g,new RoundedBoxGeometry(.64,.49,.45,2,.04),silver,0,.30);
  for(const s of [-1,1]){
    part(g,new RoundedBoxGeometry(.18,.54,.5,1,.056),silver,s*.45,.30);
    for(let i=0;i<4;i++){
      part(g,new RoundedBoxGeometry(.06,.06,.018,1,.008),iron,s*.445,.16+i*.09,.25).rotation.z=.785;
    }
  }
  ring(.56,.115,.04,iron);
  return g;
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
  const studio=new RoomEnvironment();
  const pmrem=new PMREMGenerator(renderer);
  const reflections=pmrem.fromScene(studio,.025);
  studio.dispose();
  pmrem.dispose();
  const links = [...hero.querySelectorAll(".profiles a")];
  const logos = [profileLogo(links[0], 0x242337), profileLogo(links[1], 0x086bc5)];
  const props=[helmet(),hammer()];
  props.forEach((prop,index)=>prop.traverse(mesh=>{
    if(!mesh.isMesh || mesh.material.emissive.getHex() || mesh.material.roughness>.8) return;
    const mat=mesh.material;
    mat.envMap=reflections.texture;
    mat.envMapIntensity=index===0 ? .92 : .66;
    mat.metalness=index===0 ? .68 : .78;
    mat.roughness=index===0 ? .23 : .32;
  }));
  const light=new DirectionalLight(0xfff7f3,2.25);
  light.position.set(-3,5,6);
  const edge=new DirectionalLight(0xc480ff,3);
  edge.position.set(4,0,-2);
  scene.add(...props,...logos,light,edge,new HemisphereLight(0xffffff,0xb48adb,1.42));
  layer.append(renderer.domElement);
  layer.classList.add("live");
  const effects=[eyeLights(props[0]),lightning(props[1])];
  const controls = props.map((model,i)=>{
    const el=document.createElement("div");
    el.className="spin-control";
    el.tabIndex=0;
    el.setAttribute("role","slider");
    el.setAttribute("aria-valuemin","0");
    el.setAttribute("aria-valuemax","360");
    el.setAttribute("aria-label",i?"Hammer rotation":"Helmet rotation");
    el.title="Drag to rotate · Double-click to reset";
    hero.append(el);
    let drag=null;
    function update(){
      const degrees=Math.round(model.rotation.y*180/Math.PI);
      el.setAttribute("aria-valuenow",String((degrees%360+360)%360));
    }
    function release(){
      model.userData.locked=false;
      model.rotation.set(...(i?[.25,-.34,-.55]:[.09,.26,-.15]),"ZXY");
      update();
    }
    release();
    el.onpointerdown=e=>{
      if(e.button!==0 || drag) return;
      el.setPointerCapture(e.pointerId);
      model.userData.locked=true;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:model.rotation.y,pitch:model.rotation.x};
      el.classList.add("turning");
      update();
    };
    el.onpointermove=e=>{
      if(!drag || drag.id!==e.pointerId) return;
      const step=2*Math.PI/Math.max(180,el.offsetWidth*2);
      model.rotation.y=drag.yaw+(e.clientX-drag.x)*step;
      model.rotation.x=drag.pitch+(e.clientY-drag.y)*step;
      update();
    };
    el.onlostpointercapture=()=>{
      drag=null;
      el.classList.remove("turning");
    };
    el.ondblclick=release;
    el.onkeydown=e=>{
      if(e.key==="Escape") return release();
      const delta={ArrowLeft:-15,ArrowRight:15,ArrowDown:-15,ArrowUp:15}[e.key];
      if(!delta && !["Home","End"].includes(e.key)) return;
      e.preventDefault();
      model.userData.locked=true;
      model.rotation.y=delta?model.rotation.y+delta*Math.PI/180:e.key==="Home"?0:2*Math.PI;
      update();
    };
    return el;
  });
  const stopSounds = setupSounds(controls);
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
    props[0].scale.setScalar(unit*1.30);
    props[1].scale.setScalar(unit*1.16);
    const compact=w<=600;
    const offset=w*(compact?.385:w/h<1.2?.35:.29);
    props[0].position.set(-offset,h*(compact?.14:.012),0);

    props[1].position.set(offset,h*(compact?.075:.012),0);
    controls.forEach((el,i)=>{
      const model=props[i];
      el.style.left=(w/2+model.position.x)+"px";
      el.style.top=(h/2-model.position.y)+"px";
      el.style.width=(model.scale.x*(i?1.48:1.22))+"px";
    });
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
    const bounds=hero.getBoundingClientRect();
    x=(e.clientX-bounds.left)/bounds.width-.5;
    y=(e.clientY-bounds.top)/bounds.height-.5;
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
    controls.forEach((el,i)=>{
      const effect=effects[i];
      effect.visible=el.matches(":hover,:focus-visible,.turning");
      if(effect.visible){
        if(i===0) effect.children.forEach(halo=>halo.material.opacity=.9+.1*Math.sin(time*.005));
        else effect.scale.x=1+.035*Math.sin(time*.009);
      }
    });
    if(!props[0].userData.locked) props[0].rotation.set(.09+v*.91,.26+u*1.44,-.15-u*.16,"ZXY");
    if(!props[1].userData.locked) props[1].rotation.set(.25+v*1.2,-.34+u*2.1,-.55+u*.42,"ZXY");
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
    stopSounds();
    controls.forEach(el=>el.remove());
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
    reflections.dispose();
    renderer.dispose();
  };
}

