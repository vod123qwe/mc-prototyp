// Slide 1 hero: one real payment card rendered in WebGL.
// ISO/IEC 7810 ID-1 proportions: 85.60 x 53.98 mm, corner radius 3.18 mm, 0.76 mm thick.
// Brushed graphite face (anisotropic metal), polished metal edge, printed details, gold chip.
// Optional floating dust: soft out-of-focus specks that give the scene depth.
import * as THREE from 'three';

const MM = 2 / 85.6;                       // scene units per millimetre (card is 2 units wide)
const W = 85.6 * MM, H = 53.98 * MM, R = 3.18 * MM, T = 0.76 * MM;
const BASE = { x: -0.5, y: 0.46, z: 0.2 }; // resting pose: top tipped away, turned to the right

export function createCard(canvas, { texUrl }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 7.2);

  // Studio light: long soft boxes, no spotlight and no floor. Reflections are what make metal read.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x050403);
  const box = (w, h, pos, k, color = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
  };
  // soft studio dome: warm grey above, near black below, so the metal always has something to mirror
  const dome = new THREE.SphereGeometry(20, 32, 16);
  const col = []; const pa = dome.attributes.position;
  for (let i = 0; i < pa.count; i++) { const k = THREE.MathUtils.smoothstep(pa.getY(i) / 20, -0.3, 0.9); col.push(0.02 + k * 0.30, 0.019 + k * 0.28, 0.018 + k * 0.26); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  env.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  box(10, 1.4, [0, 6, 4], 4.2, 0xfff4e8);    // top strip: the long soft line across the brushing
  box(1.4, 8, [-6.5, 0, 3], 2.4, 0xffe9d6);  // left strip: catches the edge
  box(1.0, 6, [6.5, 1, 2], 0.9);             // right fill
  box(7, 7, [0, 2, 9], 0.45, 0xfff0e0);
  box(14, 1.1, [0, 4.2, 7.5], 1.5, 0xfff1e2);   // soft overhead band: the glint that slides across the face      // faint front fill so the face never goes black
  box(5, 3, [2, -5, -4], 0.5, 0xff7a2a);     // warm bounce from below-behind, very low
  scene.environment = pmrem.fromScene(env, 0.02).texture;

  /* ---------- geometry ---------- */
  const shape = new THREE.Shape();
  const x0 = -W / 2, y0 = -H / 2;
  shape.moveTo(x0 + R, y0);
  shape.lineTo(x0 + W - R, y0); shape.quadraticCurveTo(x0 + W, y0, x0 + W, y0 + R);
  shape.lineTo(x0 + W, y0 + H - R); shape.quadraticCurveTo(x0 + W, y0 + H, x0 + W - R, y0 + H);
  shape.lineTo(x0 + R, y0 + H); shape.quadraticCurveTo(x0, y0 + H, x0, y0 + H - R);
  shape.lineTo(x0, y0 + R); shape.quadraticCurveTo(x0, y0, x0 + R, y0);
  const bev = 0.14 * MM;
  const geo = new THREE.ExtrudeGeometry(shape, { depth: T - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 28 });
  geo.translate(0, 0, -(T - 2 * bev) / 2);

  /* ---------- materials ---------- */
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const brushed = loader.load(texUrl, () => (state.dirty = true));
  brushed.colorSpace = THREE.SRGBColorSpace;
  // extrude caps carry shape coordinates as UVs; map them onto 0..1
  brushed.repeat.set(1 / W, 1 / H); brushed.offset.set(0.5, 0.5);
  brushed.anisotropy = maxAniso;
  const rough = brushed.clone(); rough.colorSpace = THREE.NoColorSpace;

  // graphite metal: the colour is the metal tint, the brushed photo drives roughness and a hairline bump
  const face = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(3.4, 3.25, 3.1), map: brushed, metalness: 1, roughness: 0.36, roughnessMap: rough, bumpMap: rough, bumpScale: 1.4,
    anisotropy: 1, anisotropyRotation: 0,       // highlights stretch across the brushing
    clearcoat: 0.25, clearcoatRoughness: 0.3,
  });
  const edge = new THREE.MeshPhysicalMaterial({ color: 0xC9BDAF, metalness: 1, roughness: 0.22 });
  const card = new THREE.Mesh(geo, [face, edge]);

  // printed layer: lettering and the Mastercard symbol (always full colour)
  const print = makePrint();
  // printed ink is shown as-is (no tone mapping), so the symbol keeps its exact brand colours
  const printMat = new THREE.MeshBasicMaterial({ map: print, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const printMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), printMat);
  printMesh.position.z = T / 2 + 0.0004;

  // chip: 11.5 x 9 mm gold contact plate, sits proud of the face by a hair
  const chipTex = makeChip();
  const chipMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: chipTex, metalness: 1, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  const chip = new THREE.Mesh(roundedPlate(11.5 * MM, 9 * MM, 1.6 * MM), chipMat);
  chip.position.set(x0 + 9.5 * MM + 5.75 * MM, y0 + H - 21 * MM - 4.5 * MM, T / 2 + 0.0008);

  const cardGroup = new THREE.Group();
  cardGroup.add(card, printMesh, chip);
  const pivot = new THREE.Group(); pivot.add(cardGroup); scene.add(pivot);

  /* ---------- dust: out-of-focus specks in front of and behind the card ---------- */
  const N = 38;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 4.2;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 3.4;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
    seed[i] = Math.random();
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dustGeo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, premultipliedAlpha: true,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uOn: { value: 1 } },
    vertexShader: `
      attribute float seed; uniform float uTime, uPx; varying float vA, vBlur;
      void main(){
        vec3 p = position;
        p.y = mod(position.y + 1.7 + uTime * (0.035 + seed * 0.05), 3.4) - 1.7;
        p.x += sin(uTime * 0.3 + seed * 20.0) * 0.08;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = -mv.z;
        float defocus = abs(dist - 7.2);            // camera focuses on the card plane
        vBlur = clamp(defocus / 2.2, 0.0, 1.0);
        gl_PointSize = uPx * (1.6 + defocus * 7.0) * (0.6 + seed * 0.6);
        vA = (0.42 - vBlur * 0.3) * (0.35 + seed * 0.65) * smoothstep(1.7, 1.2, abs(p.y));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uOn; varying float vA, vBlur;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float edge = mix(0.15, 0.9, vBlur);
        float a = smoothstep(1.0, 1.0 - edge, d);
        float A = a * vA * uOn;
        gl_FragColor = vec4(vec3(1.0, 0.8, 0.62) * A, A);
      }`,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  /* ---------- motion: critically damped springs, no bounce ---------- */
  const state = { dirty: true, running: false, wanted: false, t0: performance.now(),
    enter: 0, enterV: 0, enterTo: 0, tx: 0, ty: 0, vx: 0, vy: 0, gx: 0, gy: 0, drag: 0, dragV: 0, dragTo: 0, dust: 1, dustTo: 1 };

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    // keep the card at ~74 % of the narrow side, whatever the canvas shape
    const fitW = 2 / 0.74 / camera.aspect;
    const fitH = 1.27 / 0.62;
    const need = Math.max(fitW, fitH);
    camera.position.z = need / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();
    state.dirty = true;
  }

  const spring = (x, v, to, k, dt) => { const a = -k * k * (x - to) - 2 * k * v; v += a * dt; return [x + v * dt, v]; };

  let last = 0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 0.05); last = now;
    const t = (now - state.t0) / 1000;
    [state.enter, state.enterV] = spring(state.enter, state.enterV, state.enterTo, 4.2, dt);
    [state.gx, state.vx] = spring(state.gx, state.vx, state.tx, 5, dt);
    [state.gy, state.vy] = spring(state.gy, state.vy, state.ty, 5, dt);
    [state.drag, state.dragV] = spring(state.drag, state.dragV, state.dragTo, 9, dt);
    state.dust += (state.dustTo - state.dust) * Math.min(dt * 3, 1);

    const e = state.enter, off = 1 - e;
    // breathing: very slow, small, so the light glides across the brushing by itself
    const bx = Math.sin(t * 0.42) * 0.035, by = Math.sin(t * 0.31 + 1.2) * 0.07;
    pivot.rotation.set(
      BASE.x + bx + state.gy * 0.1 - off * 0.55,
      BASE.y + by + state.gx * 0.2 + state.drag * 0.9 - off * 0.35,
      BASE.z - off * 0.12,
    );
    pivot.position.set(state.drag * 0.6, off * 0.9 + Math.sin(t * 0.6) * 0.02, -off * 0.5);
    cardGroup.visible = e > 0.002;
    dustMat.uniforms.uTime.value = t;
    dustMat.uniforms.uOn.value = state.dust * Math.min(e * 1.4, 1);
    renderer.render(scene, camera);
    if (!state.wanted && Math.abs(state.enter - state.enterTo) < 0.001 && Math.abs(state.drag) < 0.001) stopNow();
  }
  function stopNow() { cancelAnimationFrame(raf); state.running = false; last = 0; }

  return {
    resize,
    start() { state.wanted = true; if (state.running) return; state.running = true; resize(); raf = requestAnimationFrame(frame); },
    stop() { state.wanted = false; },
    show(on, { instant = false } = {}) { state.enterTo = on ? 1 : 0; if (instant) { state.enter = state.enterTo; state.enterV = 0; } },
    tilt(px, py) { state.tx = px; state.ty = py; },
    setDrag(f) { state.dragTo = f; },
    setDust(on) { state.dustTo = on ? 1 : 0; },
  };
}

/* ---------- textures drawn once on canvas ---------- */
function makePrint() {
  const tex = new THREE.CanvasTexture(document.createElement('canvas'));
  const draw = () => { drawPrint(tex.image); tex.needsUpdate = true; };
  draw();
  // Manrope may still be loading on first paint: redraw once it is in
  if (document.fonts) document.fonts.load('700 40px Manrope').then(draw).catch(() => {});
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
function drawPrint(c) {
  const S = 24;                             // px per mm
  const cw = Math.round(85.6 * S), ch = Math.round(53.98 * S);
  c.width = cw; c.height = ch;
  const g = c.getContext('2d'); g.clearRect(0, 0, cw, ch);
  const ink = 'rgba(226, 219, 209, 0.82)';
  // issuer name, top left
  g.fillStyle = ink; g.font = `700 ${3.0 * S}px Manrope, system-ui, sans-serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${0.5 * S}px`;
  g.textBaseline = 'alphabetic';
  g.fillText('BANK PRZYKŁADOWY', 7.5 * S, 11 * S);
  // contactless symbol, top right
  g.strokeStyle = ink; g.lineWidth = 0.55 * S; g.lineCap = 'round';
  const cx = 77 * S, cy = 9.6 * S;
  [1.6, 3.0, 4.4].forEach((r) => { g.beginPath(); g.arc(cx - 2.6 * S, cy, r * S, -0.75, 0.75); g.stroke(); });
  // last four, bottom left
  g.font = `600 ${3.6 * S}px Manrope, system-ui, sans-serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${0.6 * S}px`;
  g.fillText('•••• 0839', 7.5 * S, 47 * S);
  // debit, above the symbol
  g.font = `600 ${2.3 * S}px Manrope, system-ui, sans-serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${0.3 * S}px`;
  g.fillStyle = 'rgba(226, 219, 209, 0.6)';
  g.textAlign = 'right'; g.fillText('debit', 80 * S, 33.4 * S); g.textAlign = 'left';
  // Mastercard symbol, bottom right, 19 mm wide: red, yellow, orange overlap
  const mw = 19 * S, r = mw * 50 / 160, mx = 80 * S - mw, my = 49 * S - 2 * r;
  const ax = mx + r, bx = mx + mw - r, yy = my + r;
  g.fillStyle = '#EB001B'; g.beginPath(); g.arc(ax, yy, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#F79E1B'; g.beginPath(); g.arc(bx, yy, r, 0, Math.PI * 2); g.fill();
  g.save(); g.beginPath(); g.arc(ax, yy, r, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#FF5F00'; g.beginPath(); g.arc(bx, yy, r, 0, Math.PI * 2); g.fill(); g.restore();
}

function makeChip() {
  const c = document.createElement('canvas'); c.width = 460; c.height = 360;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 460, 360);
  gr.addColorStop(0, '#F3E2B4'); gr.addColorStop(0.45, '#BFA066'); gr.addColorStop(0.7, '#E6CF97'); gr.addColorStop(1, '#A98A50');
  g.fillStyle = gr; g.fillRect(0, 0, 460, 360);
  g.strokeStyle = 'rgba(70, 50, 15, 0.55)'; g.lineWidth = 6;
  const L = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  L(160, 0, 160, 360); L(300, 0, 300, 360); L(0, 125, 160, 125); L(0, 235, 160, 235); L(300, 125, 460, 125); L(300, 235, 460, 235); L(160, 180, 300, 180);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundedPlate(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ShapeGeometry(s, 12);
  // ShapeGeometry UVs are in shape units; normalise to 0..1
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
  return g;
}
