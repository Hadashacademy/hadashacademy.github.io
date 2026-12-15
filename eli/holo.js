/* Eli & Joe · holographic 3D avatars (Hadash Academy)
   window.EliHolo.mount(el) -> { talk(who, on), react(who, 'happy'|'think'|'wave'|'cheer'), lookAt(who), destroy() }
   Drag a hologram to turn it. Tap it and it spins and waves. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const HOLO_VS = `
varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){
  vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const HOLO_FS = `
uniform vec3 uColor; uniform float uTime; uniform float uPower; uniform float uFill; uniform float uEdge;
varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){
  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float scan = smoothstep(.35,.5,fract(vW.y*38.0 - uTime*1.6)) * .22;
  float band = smoothstep(.0,.04,abs(fract(vW.y*.9 - uTime*.35)-.5)) ;
  float glow = uFill + fres*1.25*uEdge + scan + (1.0-band)*.35;
  float flick = .93 + .07*sin(uTime*37.0 + vW.y*3.0);
  gl_FragColor = vec4(uColor * glow * uPower * flick, clamp(glow*.85,0.0,1.0) * uPower);
}`;

function holoMat(color, fill = .18, edge = 1) {
  return new THREE.ShaderMaterial({
    vertexShader: HOLO_VS, fragmentShader: HOLO_FS, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uPower: { value: 1 }, uFill: { value: fill }, uEdge: { value: edge } }
  });
}
const glowMat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });

function sphere(r, mat, seg = 18) { return new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .75)), mat); }
function capsule(r, len, mat) { return new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat); }


/* ---------- human face from the book cover, drawn on a canvas (blinks and talks) ---------- */
const FACE = {
  eli: { img: 'eli.webp', crop: [0, 170, 340, 460], eyes: [[12.1, 60.3, 10.3, 8.8], [31.0, 66.2, 12.1, 8.8]], mouth: [19, 75, 13.8, 6.6] },
  joe: { img: 'joe.webp', crop: [150, 110, 400, 540], eyes: [[42.2, 54.1, 13.8, 9.1], [64.1, 57.6, 11.7, 7.9]], mouth: [47.4, 68.8, 16.4, 7.1] }
};
function faceCanvas(key, base) {
  const f = FACE[key], [cx, cy, cw, ch] = f.crop, c = document.createElement('canvas'); c.width = 400; c.height = Math.round(400 * ch / cw);
  const x = c.getContext('2d'), img = new Image(); img.src = base + f.img;
  const S = c.width / cw, box = b => [(b[0] * 5.8 - cx) * S, (b[1] * 6.8 - cy) * S, b[2] * 5.8 * S, b[3] * 6.8 * S];
  let skin = '#e9a172', ready = false;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace;   // keep the book colors as they are
  img.onload = () => {
    x.drawImage(img, cx, cy, cw, ch, 0, 0, c.width, c.height);
    const e = box(f.eyes[0]), d = x.getImageData(Math.max(0, e[0] + e[2] / 2), Math.max(0, e[1] - e[3] * .9), 1, 1).data; skin = `rgb(${d[0]},${d[1]},${d[2]})`;
    ready = true; draw(false, 0);
  };
  function draw(blink, open) {
    if (!ready) return;
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height);
    x.drawImage(img, cx, cy, cw, ch, 0, 0, c.width, c.height);
    if (blink) f.eyes.forEach(b => { const [ex, ey, ew, eh] = box(b); x.fillStyle = skin; x.beginPath(); x.ellipse(ex + ew / 2, ey + eh / 2, ew * .62, eh * .72, 0, 0, 7); x.fill();
      x.strokeStyle = 'rgba(70,35,20,.85)'; x.lineWidth = 3; x.beginPath(); x.ellipse(ex + ew / 2, ey + eh * .62, ew * .5, eh * .22, 0, .15, 3); x.stroke(); });
    if (open > .05) { const [mx, my, mw, mh] = box(f.mouth); x.fillStyle = '#5a1f1c'; x.beginPath(); x.ellipse(mx + mw / 2, my + mh * .55, mw * .42, mh * (.25 + open * .75), 0, 0, 7); x.fill();
      x.fillStyle = '#e06a6a'; x.beginPath(); x.ellipse(mx + mw / 2, my + mh * (.55 + .35 * open), mw * .25, mh * .3 * open, 0, 0, 7); x.fill(); }
    // soft oval edge: the face fades into the hologram
    x.globalCompositeOperation = 'destination-in';
    const g = x.createRadialGradient(c.width / 2, c.height * .5, c.width * .3, c.width / 2, c.height * .5, c.width * .52);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.save(); x.scale(1, c.height / c.width); x.fillStyle = g; x.fillRect(0, 0, c.width, c.width); x.restore();
    tex.needsUpdate = true;
  }
  return { tex, draw };
}
const FACE_FS = `
uniform sampler2D uMap; uniform vec3 uColor; uniform float uTime; uniform float uPower;
varying vec2 vUv; varying vec3 vW;
void main(){
  vec4 t = texture2D(uMap, vUv);
  float scan = smoothstep(.4,.5,fract(vW.y*38.0 - uTime*1.6)) * .10;
  float flick = .95 + .05*sin(uTime*37.0 + vW.y*3.0);
  vec3 col = mix(t.rgb, uColor, .07) + uColor*scan*.6;
  gl_FragColor = vec4(col * uPower * flick, t.a * (.93 - scan));
}`;
const FACE_VS = `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;

/* ---------- one avatar ---------- */
function makeKid(kind, mats, face) {
  const { body, hair, bright, soft } = mats;
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const parts = {};
  // legs
  [-1, 1].forEach(s => {
    const leg = capsule(.085, .42, body); leg.position.set(.13 * s, .38, 0); rig.add(leg);
    const shoe = sphere(.1, bright, 14); shoe.scale.set(1, .6, 1.5); shoe.position.set(.13 * s, .1, .05); rig.add(shoe);
  });
  // torso / clothes
  if (kind === 'eli') {
    const dress = new THREE.Mesh(new THREE.CylinderGeometry(.24, .5, .78, 28, 1, true), body); dress.position.y = .92; rig.add(dress);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(.5, .012, 8, 48), bright); hem.rotation.x = Math.PI / 2; hem.position.y = .53; rig.add(hem);
    const chest = sphere(.22, body); chest.scale.set(1, 1.05, .82); chest.position.y = 1.12; rig.add(chest);
    // flower dots on the dress
    for (let i = 0; i < 14; i++) { const a = i * 2.4, y = .62 + (i % 5) * .13, r = .5 - (y - .53) * .33; const d = sphere(.028, bright, 8); d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); rig.add(d); }
  } else {
    const shirt = capsule(.27, .3, body); shirt.position.y = .98; shirt.scale.z = .8; rig.add(shirt);
    const collarL = new THREE.Mesh(new THREE.ConeGeometry(.08, .14, 3), bright); collarL.position.set(-.08, 1.28, .19); collarL.rotation.set(.3, 0, 2.6); rig.add(collarL);
    const collarR = collarL.clone(); collarR.position.x = .08; collarR.rotation.z = -2.6; rig.add(collarR);
    for (let i = 0; i < 3; i++) { const b = sphere(.02, bright, 8); b.position.set(0, 1.16 - i * .12, .225); rig.add(b); }
    const belt = new THREE.Mesh(new THREE.TorusGeometry(.27, .015, 8, 40), bright); belt.rotation.x = Math.PI / 2; belt.position.y = .72; rig.add(belt);
  }
  // arms (pivot at the shoulder)
  ['L', 'R'].forEach((side, i) => {
    const s = i ? 1 : -1, piv = new THREE.Group(); piv.position.set(.29 * s, 1.24, 0); rig.add(piv);
    const sleeve = sphere(.12, body, 14); sleeve.scale.set(1, .9, 1); piv.add(sleeve);
    const arm = capsule(.065, .36, body); arm.position.y = -.27; piv.add(arm);
    const hand = sphere(.08, bright, 12); hand.position.y = -.5; piv.add(hand);
    piv.rotation.z = .18 * s; parts['arm' + side] = piv;
  });
  const neck = capsule(.07, .08, body); neck.position.y = 1.3; rig.add(neck);
  // head
  const head = new THREE.Group(); head.position.y = 1.68; rig.add(head); parts.head = head;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(.44, 28, 20, Math.PI * 1.5 - 1.9, 3.8), body); skull.scale.set(1, .96, .94); head.add(skull);   // back of the head only

  // the real face from the book, on the front of the head
  const fmat = new THREE.ShaderMaterial({ vertexShader: FACE_VS, fragmentShader: FACE_FS, transparent: true, depthWrite: false,
    uniforms: { uMap: { value: face.tex }, uColor: { value: new THREE.Color(kind === 'eli' ? 0xff8ae0 : 0x3fe7ff) }, uTime: { value: 0 }, uPower: { value: 1 } } });
  const L = 2.25, fm = new THREE.Mesh(new THREE.SphereGeometry(.47, 48, 36, Math.PI / 2 - L / 2, L, .05 * Math.PI, .9 * Math.PI), fmat);
  fm.scale.set(1.12, 1.22, 1); fm.position.set(0, .02, .02); fm.renderOrder = 5; head.add(fm);
  parts.face = face; parts.fmat = fmat; parts.eyes = [];
  // hair: curly clusters on the upper half of the head
  const H = new THREE.Group(); head.add(H);
  const n = kind === 'eli' ? 80 : 60, rr = kind === 'eli' ? .47 : .45;
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * (kind === 'eli' ? 1.35 : .95), rad = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.399963;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad;
    if (z > -.15) continue;                                  // front hair comes with the face picture
    const c = sphere(kind === 'eli' ? .1 + (i % 3) * .012 : .08 + (i % 3) * .01, hair, 10);
    c.position.set(x * rr, y * rr + .05, z * rr * .95 - .02); H.add(c);
  }
  if (kind === 'eli') {                                       // ponytail with a scrunchie
    
    for (let i = 0; i < 14; i++) { const c = sphere(.09, hair, 10); const a = i * 2.4, r = .1 + (i % 4) * .035; c.position.set(Math.cos(a) * r, .5 + (i % 6) * .05, -.3 + Math.sin(a) * r * .6); H.add(c); }
    parts.pony = H;
  }
  return { group: g, rig, parts, mats };
}

/* ---------- projector base ---------- */
function makeBase(color) {
  const b = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.75, .82, .1, 48), new THREE.MeshStandardMaterial({ color: 0x0b1a3a, metalness: .7, roughness: .35, emissive: 0x06102a }));
  b.add(disc);
  const rings = [];
  [.74, .56, .38].forEach((r, i) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .012, 8, 64), glowMat(color, .9 - i * .2)); ring.rotation.x = Math.PI / 2; ring.position.y = .06; b.add(ring); rings.push(ring); });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(.62, .78, 2.6, 40, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) } },
    vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
    fragmentShader: 'uniform vec3 uColor; varying float vY; void main(){ float a = (1.0 - (vY+1.3)/2.6); gl_FragColor = vec4(uColor, a*a*.16); }'
  }));
  cone.position.y = 1.35; b.add(cone);
  // floating particles
  const N = 70, pos = new Float32Array(N * 3), spd = [];
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, r = Math.random() * .7; pos.set([Math.cos(a) * r, Math.random() * 2.6, Math.sin(a) * r], i * 3); spd.push(.2 + Math.random() * .5); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: .035, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }));
  b.add(pts);
  return { group: b, rings, pts, spd };
}

/* ---------- name label ---------- */
function label(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = '800 38px Poppins, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = color; x.shadowBlur = 14; x.fillStyle = '#e9fbff'; x.fillText(text, 128, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  s.scale.set(.9, .225, 1); return s;
}

function mount(el, base) {
  base = base || new URL('.', import.meta.url).href;
  const W = () => el.clientWidth || 600, Hh = () => el.clientHeight || 360;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(W(), Hh());
  el.appendChild(renderer.domElement); renderer.domElement.style.touchAction = 'none'; renderer.domElement.style.display = 'block';
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, W() / Hh(), .1, 50); cam.position.set(0, 1.65, 6.1); cam.lookAt(0, 1.32, 0);
  scene.add(new THREE.HemisphereLight(0x9fdcff, 0x0b1a3a, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(2, 4, 3); scene.add(dl);

  const C = { eli: 0xff8ae0, joe: 0x3fe7ff };
  const kids = {};
  [['eli', -1.25], ['joe', 1.25]].forEach(([k, x]) => {
    const col = C[k];
    const mats = { body: holoMat(col, .16), hair: holoMat(k === 'eli' ? 0xd94fc0 : 0x1fa8c8, .04, .45), bright: glowMat(0xf2fdff, .75), soft: glowMat(col, .4) };
    const kid = makeKid(k, mats, faceCanvas(k, base)), pedestal = makeBase(col);
    const holder = new THREE.Group(); holder.position.x = x; holder.add(pedestal.group);
    kid.group.position.y = .12; kid.group.scale.setScalar(.95); holder.add(kid.group);
    const lab = label(k === 'eli' ? 'ELI' : 'JOE', k === 'eli' ? '#ff8ae0' : '#3fe7ff'); lab.position.y = 2.62; holder.add(lab);
    kid.group.rotation.y = -x * .16;
    scene.add(holder);
    kids[k] = Object.assign(kid, { holder, base: pedestal, talking: false, mood: null, moodT: 0, spin: 0, blinkAt: 1 + Math.random() * 3, baseRot: kid.group.rotation.y, drag: 0 });
  });

  /* drag to turn · tap to spin */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let grab = null, lastX = 0, moved = 0;
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
    for (const k in kids) if (ray.intersectObject(kids[k].holder, true).length) return k;
    return (e.clientX - r.left) < r.width / 2 ? 'eli' : 'joe';
  }
  renderer.domElement.addEventListener('pointerdown', e => { grab = pick(e); lastX = e.clientX; moved = 0; renderer.domElement.setPointerCapture(e.pointerId); });
  renderer.domElement.addEventListener('pointermove', e => { if (!grab) return; const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); kids[grab].group.rotation.y += dx * .012; kids[grab].drag = 2; });
  renderer.domElement.addEventListener('pointerup', () => { if (grab && moved < 6) { kids[grab].spin = Math.PI * 2; react(grab, 'wave'); } grab = null; });

  function react(who, mood) { const k = kids[who]; if (!k) return; k.mood = mood; k.moodT = 0; }
  function talk(who, on) { if (kids[who]) kids[who].talking = !!on; }

  const clock = new THREE.Clock(); let raf = 0, alive = true;
  function frame() {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
    for (const key in kids) {
      const k = kids[key], P = k.parts, ph = key === 'eli' ? 0 : 1.7;
      Object.values(k.mats).forEach(m => m.uniforms && (m.uniforms.uTime.value = t));
      k.mats.body.uniforms.uPower.value = (k.talking ? 1.15 + .12 * Math.sin(t * 18) : 1) * (Math.random() < .004 ? .35 : 1);
      // idle float + breathing
      k.group.position.y = .14 + Math.sin(t * 1.6 + ph) * .04;
      k.rig.scale.y = 1 + Math.sin(t * 2.2 + ph) * .008;
      // turn: spin after a tap, else ease back to facing the student
      if (k.spin > 0) { const s = Math.min(k.spin, dt * 9); k.group.rotation.y += s; k.spin -= s; }
      else if (k.drag > 0) k.drag -= dt;
      else {
        let d = k.group.rotation.y - k.baseRot; d = Math.atan2(Math.sin(d), Math.cos(d));   // shortest way back
        k.group.rotation.y = k.baseRot + d * (1 - Math.min(1, dt * 1.5));
      }
      // head
      P.head.rotation.z = Math.sin(t * .9 + ph) * .05 + (k.mood === 'think' ? .22 : 0);
      P.head.rotation.x = k.talking ? Math.sin(t * 7) * .04 : (k.mood === 'think' ? -.12 : 0);
      // blink + talk, painted on the face picture
      k.blinkAt -= dt; const blink = k.blinkAt < 0 && k.blinkAt > -.14; if (k.blinkAt < -.14) k.blinkAt = 2 + Math.random() * 3.5;
      const open = k.talking ? Math.abs(Math.sin(t * 13 + Math.sin(t * 6))) : (k.mood === 'happy' || k.mood === 'cheer' ? .55 : 0);
      const sig = (blink ? 1 : 0) + Math.round(open * 6) * 2;
      if (sig !== k.faceSig) { k.faceSig = sig; P.face.draw(blink, Math.round(open * 6) / 6); }
      P.fmat.uniforms.uTime.value = t; P.fmat.uniforms.uPower.value = k.mats.body.uniforms.uPower.value > .5 ? 1 : .55;
      // arms + moods
      k.moodT += dt; let aL = -.18, aR = .18, jump = 0;
      if (k.mood === 'wave') { aR = 2.6 + Math.sin(k.moodT * 12) * .35; if (k.moodT > 1.6) k.mood = null; }
      if (k.mood === 'happy' || k.mood === 'cheer') { aL = -2.7; aR = 2.7; jump = Math.abs(Math.sin(k.moodT * 7)) * .22; if (k.moodT > 1.8) k.mood = null; }
      if (k.mood === 'think') { aR = 2.2; P.armR.rotation.x = -.9; if (k.moodT > 2.5) k.mood = null; } else P.armR.rotation.x = 0;
      if (k.talking && !k.mood) { aR = .5 + Math.sin(t * 3) * .25; aL = -.3 - Math.sin(t * 2.6) * .15; }
      P.armL.rotation.z += (aL - P.armL.rotation.z) * Math.min(1, dt * 10);
      P.armR.rotation.z += (aR - P.armR.rotation.z) * Math.min(1, dt * 10);
      k.rig.position.y = jump;
      if (P.pony) P.pony.rotation.z = Math.sin(t * 2.4) * .03;
      // base: rings turn, particles rise
      k.base.rings.forEach((r, i) => r.rotation.z = t * (i % 2 ? -.6 : .45) * (k.talking ? 2.2 : 1));
      const pa = k.base.pts.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) { let y = pa.getY(i) + dt * k.base.spd[i] * (k.talking ? 1.8 : 1); if (y > 2.6) y = 0; pa.setY(i, y); }
      pa.needsUpdate = true;
    }
    renderer.render(scene, cam);
  }
  frame();
  const ro = new ResizeObserver(() => { renderer.setSize(W(), Hh()); cam.aspect = W() / Hh(); cam.updateProjectionMatrix(); }); ro.observe(el);
  return {
    talk, react,
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); renderer.domElement.remove(); }
  };
}

window.EliHolo = { mount };
window.dispatchEvent(new Event('eliholo-ready'));
