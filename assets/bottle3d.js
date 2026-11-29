// Scentino 3D bottle: a glass flacon with the Scentino label, drag to rotate.
// <div data-bottle3d data-size="50|30|oil" data-cap="wood|black|white" data-code="H26" data-liquid="#e3c46a"> with a fallback <img> inside.
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/three/addons/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function woodTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5a3420'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * w, a = 0.05 + Math.random() * 0.12;
      g.strokeStyle = Math.random() < 0.5 ? `rgba(30,14,6,${a})` : `rgba(140,90,55,${a})`;
      g.lineWidth = 1 + Math.random() * 4; g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y / 60 + i) * 6, y);
      g.stroke();
    }
  });
}
function labelTex(code, oil) {
  return canvasTex(1024, 820, (g, w, h) => {
    g.fillStyle = 'rgba(240,226,190,0.97)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(138,104,40,0.55)'; g.lineWidth = 4; g.strokeRect(28, 28, w - 56, h - 56);
    g.fillStyle = '#5e4214'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${oil ? 210 : 190}px "Instrument Serif", Georgia, serif`; g.fillText('Scentino', w / 2, h * 0.44);
    g.font = '600 46px "Instrument Sans", Arial, sans-serif';
    g.fillText('P  A  R  F  U  M', w / 2, h * 0.64);
    g.fillRect(w / 2 - 170, h * 0.24, 340, 3);
    if (code) { g.font = '600 52px "Instrument Sans", Arial, sans-serif'; g.fillText(code, w / 2, h * 0.82); }
  });
}

const SPECS = {
  50: { w: 4.6, h: 5.6, d: 2.9, r: 0.32, capR: 1.25, capH: 2.3 },
  30: { w: 3.9, h: 4.8, d: 2.5, r: 0.28, capR: 1.05, capH: 2.0 },
};

function buildBottle(opt) {
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xd6aa52, metalness: 1, roughness: 0.22 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xf4f8f6, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.2, specularIntensity: 1, depthWrite: false, side: THREE.DoubleSide });
  const liquidCol = new THREE.Color(opt.liquid || '#e3c46a');
  const liquid = new THREE.MeshPhysicalMaterial({ color: liquidCol, roughness: 0.12, transparent: true, opacity: 0.88, envMapIntensity: 0.9, clearcoat: 0.6, depthWrite: false });
  if (opt.size === 'oil') {
    // octagonal roll-on, 6 ml
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.6, 8, 1), glass); body.position.y = 1.3;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 2.1, 8, 1), liquid); liq.position.y = 1.2;
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.96), new THREE.MeshStandardMaterial({ map: labelTex(opt.code, true), transparent: true, roughness: 0.6 }));
    lab.position.set(0, 1.25, 0.77);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 2.0, 48), gold); cap.position.y = 3.6;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.07, 12, 48), gold); ring.rotation.x = Math.PI / 2; ring.position.y = 3.0;
    liq.renderOrder = 1; lab.renderOrder = 2; body.renderOrder = 3;
    group.add(liq, lab, body, cap, ring);
    group.userData.height = 4.6;
    return group;
  }
  const s = SPECS[opt.size] || SPECS[50];
  const body = new THREE.Mesh(new RoundedBoxGeometry(s.w, s.h, s.d, 6, s.r), glass); body.position.y = s.h / 2;
  const inset = 0.28, base = 0.75;
  const lh = s.h - base - 0.55;
  const liq = new THREE.Mesh(new RoundedBoxGeometry(s.w - inset * 2, lh, s.d - inset * 2, 4, s.r * 0.7), liquid); liq.position.y = base + lh / 2;
  const lw = s.w * 0.66, lhh = lw * 0.8;
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(lw, lhh), new THREE.MeshStandardMaterial({ map: labelTex(opt.code), transparent: true, roughness: 0.55 }));
  lab.position.set(0, base + lh * 0.5, s.d / 2 - inset + 0.02);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, lh, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.35 }));
  tube.position.set(0, base + lh / 2, -0.2);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.32, 48), gold); collar.position.y = s.h + 0.16;
  let capMat;
  if (opt.cap === 'wood') capMat = new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.55, metalness: 0 });
  else if (opt.cap === 'white') capMat = new THREE.MeshPhysicalMaterial({ color: 0xf3f1ea, roughness: 0.25, clearcoat: 0.8 });
  else capMat = new THREE.MeshPhysicalMaterial({ color: 0x0d0d0f, roughness: 0.15, clearcoat: 1, metalness: 0.1 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(s.capR, s.capR, s.capH, 64), capMat); cap.position.y = s.h + 0.32 + s.capH / 2;
  group.add(liq, lab, tube, body, collar, cap);
  if (opt.cap !== 'wood') {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(s.capR * 1.01, s.capR * 1.01, 0.14, 64), gold); top.position.y = s.h + 0.32 + s.capH - 0.07;
    const bot = top.clone(); bot.position.y = s.h + 0.32 + 0.07;
    group.add(top, bot);
  }
  liq.renderOrder = 1; tube.renderOrder = 1; lab.renderOrder = 2; body.renderOrder = 3;
  group.userData.height = s.h + 0.32 + s.capH;
  return group;
}

function shadowTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(0,0,0,0.45)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
}

export function mount(el) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xfff1dc, 1.6); key.position.set(4, 8, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(-6, 4, -5); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; scene.add(sh);
  const holder = new THREE.Group(); scene.add(holder);
  let model;
  const state = { size: el.dataset.size || '50', cap: el.dataset.cap || 'wood', code: el.dataset.code || '', liquid: el.dataset.liquid || '#d7a53e' };
  function set(o) {
    Object.assign(state, o);
    if (model) { holder.remove(model); model.traverse(m => { m.geometry?.dispose(); }); }
    model = buildBottle(state); holder.add(model);
    frame(); dirty = true;
  }
  function frame() {
    if (!model) return;
    const h = model.userData.height, w = state.size === 'oil' ? 2.2 : (SPECS[state.size] || SPECS[50]).w;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max((h * 0.78) / t, (w * 1.05) / (t * camera.aspect)) + 1.5;
    controls.target.set(0, h * 0.56, 0); sh.scale.setScalar(h / 8);
    const dir = camera.position.clone().sub(controls.target); dir.y = 0;
    if (dir.lengthSq() < 0.01) dir.set(0.35, 0, 1);
    dir.normalize().multiplyScalar(dist); camera.position.set(dir.x, h * 0.66, dir.z);
    controls.update();
  }
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minPolarAngle = 1.05; controls.maxPolarAngle = 1.72;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.6;
  let idle;
  controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idle); el.classList.add('is-grabbed'); });
  controls.addEventListener('end', () => { el.classList.remove('is-grabbed'); idle = setTimeout(() => { controls.autoRotate = !reduce; }, 3500); });
  renderer.domElement.setAttribute('aria-label', 'Flacon Scentino 3D: trage ca să-l rotești');
  renderer.domElement.setAttribute('role', 'img');
  el.appendChild(renderer.domElement); el.classList.add('is-3d');
  let dirty = true, visible = true, scrollSpin = 0;
  function resize() {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); frame(); dirty = true;
  }
  new ResizeObserver(resize).observe(el); resize();
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(el);
  if (el.hasAttribute('data-scroll-spin') && !reduce) {
    addEventListener('scroll', () => { const r = el.getBoundingClientRect(); scrollSpin = Math.max(-1, Math.min(1, -r.top / (r.height || 1))) * Math.PI * 0.9; }, { passive: true });
  }
  function loop() {
    requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    controls.update();
    holder.rotation.y += (scrollSpin - holder.rotation.y) * 0.12;
    renderer.render(scene, camera);
  }
  set({});
  (document.fonts?.ready || Promise.resolve()).then(() => set({}));
  loop();
  return { set };
}

for (const el of document.querySelectorAll('[data-bottle3d]')) {
  const go = () => {
    const api = mount(el); if (!api) return;
    el._bottle = api;
    const ctl = document.querySelectorAll(`[data-bottle-for="${el.id}"] [data-bottle-set]`);
    ctl.forEach(b => b.addEventListener('click', () => {
      ctl.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      api.set(Object.fromEntries(b.dataset.bottleSet.split(';').map(kv => kv.split('='))));
    }));
  };
  if (el.hasAttribute('data-lazy')) {
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '200px' }); io.observe(el);
  } else go();
}
