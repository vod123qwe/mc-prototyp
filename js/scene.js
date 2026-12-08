// Hero scene: the two Mastercard circles as anodized metal rings.
// One persistent object that morphs between onboarding slides (springs, no bounce).
import * as THREE from 'three';

const FOV = 35, CAM_Z = 6;

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);

  // Studio environment: soft boxes give crisp highlights on the metal
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x030303);
  const box = (w, h, pos, k, color = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
  };
  box(8, 1.6, [0, 6, 3], 4);          // top strip
  box(1.4, 7, [-6, 0.5, 2], 2.2);     // left strip
  box(1.4, 7, [6, -0.5, 2], 1.6);     // right strip
  box(6, 1, [0, -6, 2], 0.5);         // floor bounce
  box(5, 5, [0, 0, -9], 0.35, 0xffd2b0); // warm back
  scene.environment = pmrem.fromScene(env, 0.035).texture;

  // Rings
  const ringGeo = new THREE.TorusGeometry(1, 0.05, 48, 240);
  const metal = (hex) => new THREE.MeshPhysicalMaterial({ color: hex, metalness: 1, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06 });
  const group = new THREE.Group(); scene.add(group);
  const pivA = new THREE.Group(), pivB = new THREE.Group();
  const ringA = new THREE.Mesh(ringGeo, metal(0xEB001B));
  const ringB = new THREE.Mesh(ringGeo, metal(0xF79E1B));
  pivA.add(ringA); pivB.add(ringB); group.add(pivA, pivB);

  // Goal arc (slide 2): tube along a circle, revealed with drawRange
  const ARC_R = 1.34, ARC_SEG = 240, ARC_RAD = 8;
  const path = new THREE.Curve();
  path.getPoint = (t, v = new THREE.Vector3()) => { const a = Math.PI / 2 - t * Math.PI * 2; return v.set(Math.cos(a) * ARC_R, Math.sin(a) * ARC_R, 0); };
  const arcGeo = new THREE.TubeGeometry(path, ARC_SEG, 0.022, ARC_RAD, false);
  const arcMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.42, 0.08), transparent: true });
  const arc = new THREE.Mesh(arcGeo, arcMat); group.add(arc);
  const track = new THREE.Mesh(new THREE.TorusGeometry(ARC_R, 0.006, 8, 200), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
  group.add(track);

  // Points: small glowing spheres
  const N = 12;
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 14, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.5, 0.12) }), N);
  dots.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(dots);
  const seeds = Array.from({ length: N }, (_, i) => ({ p: i / N, r: Math.random(), s: 0.6 + Math.random() * 0.8 }));

  // ----- State & springs -----
  const KEYS = ['x', 'y', 's', 'rx', 'ry', 'rz', 'sep', 'ta', 'tb', 'arc', 'track', 'w0', 'w1', 'w2', 'spin'];
  const cur = {}, vel = {}, tgt = {};
  KEYS.forEach((k) => { cur[k] = 0; vel[k] = 0; tgt[k] = 0; });
  let stiff = 34;

  const layout = { ppu: 1, W: 1, H: 1, heroY: 0.6, heroX: 0, visW: 1.5, visH: 1.7 };
  const presets = {
    s0: { span: [3.0, 2.2], x: 0, s: 0, rx: -0.32, ry: 0.5, rz: 0.06, sep: 0.62, ta: 0.18, tb: -0.12, arc: 0, track: 0, w0: 1, w1: 0, w2: 0, spin: 0.25 },
    s1: { span: [2.8, 2.8], x: 0, s: 0, rx: -0.06, ry: 0.0, rz: 0, sep: 0, ta: 0, tb: 1.2, arc: 0.75, track: 0.1, w0: 0, w1: 1, w2: 0, spin: 0.35 },
    s2: { span: [3.5, 2.0], x: 0, s: 0, rx: -1.05, ry: 0.15, rz: 0.2, sep: 0.72, ta: 0.42, tb: -0.42, arc: 0, track: 0, w0: 0, w1: 0, w2: 1, spin: 0.9 },
  };

  function toUnits(px, py) { return { x: (px - layout.W / 2) / layout.ppu, y: -(py - layout.H / 2) / layout.ppu }; }

  function resize() {
    const r = canvas.getBoundingClientRect();
    layout.W = r.width; layout.H = r.height;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
    layout.ppu = r.height / (2 * CAM_Z * Math.tan((FOV * Math.PI) / 360));
  }

  // Where the hero sits: centre of the visual area of the slides
  function setHeroAnchor(px, py, w, h) {
    const u = toUnits(px, py); layout.heroX = u.x; layout.heroY = u.y;
    if (w) layout.visW = w / layout.ppu; if (h) layout.visH = h / layout.ppu;
  }

  function go(name, { snap = false, k = 34 } = {}) {
    const p = presets[name]; if (!p) return;
    stiff = k;
    const { span, ...vals } = p;
    const fit = Math.min((0.92 * layout.visW) / span[0], (0.92 * layout.visH) / span[1]);
    Object.assign(tgt, vals, { s: fit, y: layout.heroY, x: layout.heroX || 0 });
    if (snap) KEYS.forEach((key) => { cur[key] = tgt[key]; vel[key] = 0; });
  }

  // Flat, face-on rings matching the SVG logo on screen
  function introFrom(rect, canvasRect) {
    const cx = rect.left - canvasRect.left + rect.width / 2;
    const cy = rect.top - canvasRect.top + rect.height / 2;
    const u = toUnits(cx, cy);
    const rpx = (rect.width * 50) / 160;
    Object.assign(tgt, { x: u.x, y: u.y, s: rpx / layout.ppu, rx: 0, ry: 0, rz: 0, sep: 0.6, ta: 0, tb: 0, arc: 0, track: 0, w0: 0, w1: 0, w2: 0, spin: 0 });
    KEYS.forEach((key) => { cur[key] = tgt[key]; vel[key] = 0; });
  }

  // Parallax from finger / pointer
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  let drag = 0, dragT = 0;
  window.addEventListener('pointermove', (e) => { par.tx = (e.clientX / window.innerWidth - 0.5) * 2; par.ty = (e.clientY / window.innerHeight - 0.5) * 2; }, { passive: true });
  window.addEventListener('pointerup', () => { par.tx = 0; par.ty = 0; }, { passive: true });

  // ----- Loop -----
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), pA = new THREE.Vector3(), pB = new THREE.Vector3(), tmp = new THREE.Vector3();
  let last = 0, t = 0, spinAcc = 0, running = false, raf = 0;

  function step(now) {
    raf = requestAnimationFrame(step);
    const dt = Math.min((now - (last || now)) / 1000, 1 / 30); last = now; t += dt;
    const c = 2 * Math.sqrt(stiff); // critically damped: no bounce
    KEYS.forEach((k) => { const a = stiff * (tgt[k] - cur[k]) - c * vel[k]; vel[k] += a * dt; cur[k] += vel[k] * dt; });
    par.x += (par.tx - par.x) * Math.min(dt * 3, 1); par.y += (par.ty - par.y) * Math.min(dt * 3, 1);
    spinAcc += cur.spin * dt;
    drag += (dragT - drag) * Math.min(dt * 12, 1);

    const breathe = Math.sin(t * 0.8) * 0.04 * Math.min(cur.spin * 3, 1);
    group.position.set(cur.x, cur.y + breathe * 0.5, 0);
    group.scale.setScalar(Math.max(cur.s, 0.0001));
    group.rotation.set(cur.rx + par.y * 0.12, cur.ry + drag * 1.1 + par.x * 0.22 + Math.sin(spinAcc * 0.6) * 0.18 * Math.min(cur.spin * 3, 1), cur.rz);
    pivA.position.set(-cur.sep, 0, 0); pivB.position.set(cur.sep, 0, 0);
    pivA.rotation.set(0, cur.ta, 0); pivB.rotation.set(0, cur.tb + spinAcc * 0.5 * cur.w1, 0);

    // arc
    const segs = Math.round(Math.max(0, Math.min(cur.arc, 1)) * ARC_SEG);
    arcGeo.setDrawRange(0, segs * ARC_RAD * 6);
    arcMat.opacity = Math.min(cur.arc * 4, 1);
    track.material.opacity = cur.track;

    // dots: blend three behaviours
    for (let i = 0; i < N; i++) {
      const sd = seeds[i];
      // 0: points rise out of the lens
      const f0 = (t * 0.28 * sd.s + sd.p) % 1;
      pA.set((sd.r - 0.5) * 0.5 + Math.sin(f0 * 6 + i) * 0.08, -0.2 + f0 * 2.1, (sd.r - 0.5) * 0.3);
      const s0 = Math.sin(f0 * Math.PI);
      // 1: flow along the goal arc
      const f1 = (t * 0.12 * sd.s + sd.p) % 1;
      path.getPoint(f1 * Math.max(cur.arc, 0.01), pB);
      const s1 = Math.sin(f1 * Math.PI) * 0.9;
      // 2: orbit the rings
      const ang = t * (0.9 + sd.s) + sd.p * Math.PI * 2;
      const side = i % 2 ? 1 : -1;
      tmp.set(Math.cos(ang) * 1.22 + side * cur.sep, Math.sin(ang) * 1.22 * Math.cos(0.35 * side), Math.sin(ang) * 1.22 * Math.sin(0.35 * side));
      const s2 = 0.7 + 0.3 * Math.sin(ang * 2);
      pos.set(0, 0, 0).addScaledVector(pA, cur.w0).addScaledVector(pB, cur.w1).addScaledVector(tmp, cur.w2);
      const s = Math.max(0, s0 * cur.w0 + s1 * cur.w1 + s2 * cur.w2);
      sc.setScalar(s); q.identity(); m4.compose(pos, q, sc); dots.setMatrixAt(i, m4);
    }
    dots.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }

  let wanted = false;
  function start() { wanted = true; if (running) return; running = true; last = 0; raf = requestAnimationFrame(step); }
  function stop(keepWanted) { if (!keepWanted) wanted = false; running = false; cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop(true) : wanted && start()));
  window.addEventListener('resize', resize);
  resize();

  return { go, introFrom, setHeroAnchor, resize, start, stop, setDrag: (v) => { dragT = v; }, renderOnce: () => renderer.render(scene, camera) };
}
