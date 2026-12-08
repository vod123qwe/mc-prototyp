// Slide 1 hero: one real payment card rendered in WebGL.
// ISO/IEC 7810 ID-1 proportions: 85.60 x 53.98 mm, corner radius 3.18 mm, 0.76 mm thick.
// Matte plastic face in warm graphite, plastic edge, printed details, gold chip.
// Optional dust motes from the Skate workshop (js/dust.js), lit by a soft shaft of light from the top left.
import * as THREE from 'three';
import { createDust } from './dust.js';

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


  // matte plastic: warm graphite, a very fine grain in the surface, wide soft highlights, no metal
  // extrude caps carry shape coordinates as UVs: map them onto the grain tile
  const grain = makeGrain(); grain.repeat.set(1 / W * 3, 1 / H * 2); grain.offset.set(0.5, 0.5); grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  const face = new THREE.MeshPhysicalMaterial({
    color: 0x2A2623, metalness: 0, roughness: 0.62, roughnessMap: grain, bumpMap: grain, bumpScale: 0.15,
    sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color(0x6a5c50),
  });
  const edge = new THREE.MeshPhysicalMaterial({ color: 0x35302B, metalness: 0, roughness: 0.55 });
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

  /* ---------- dust: the Skate workshop's motes (js/dust.js), lit only where the light falls ---------- */
  // light comes from the top left, the same side as the glint on the card
  const beam = { from: new THREE.Vector3(-3.2, 3.0, 1.2), dir: new THREE.Vector3(1.1, -1.0, -0.35), radius: 1.4, gain: 2.4 };
  const DUST = { count: 150, size: 0.034, speed: 1.6, drift: 1.6, opacity: 0.7, color: '#ffe8cc', soft: 0.15, shimmer: 0.35, beam };
  const dustFx = createDust(THREE, { ...DUST, count: 190, box: { x0: -2.6, x1: 2.6, y0: -1.9, y1: 1.9, z0: -2.4, z1: 3.6 } });
  const dustScene = new THREE.Scene(); dustScene.add(dustFx.points);
  // same motion and light-shaft brightness as the workshop (dust.js fills the colour attribute),
  // drawn with a lens: sharp on the card's plane, wider and softer the further a mote is from it
  const dustMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
    uniforms: { uSize: { value: DUST.size }, uScale: { value: 400 }, uFocus: { value: 7 }, uOpacity: { value: 1 }, uCol: { value: new THREE.Color(DUST.color) } },
    vertexShader: `
      attribute vec3 color; uniform float uSize, uScale, uFocus; varying float vLit, vCoc;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = -mv.z;
        vCoc = clamp(abs(d - uFocus) / 2.4, 0.0, 1.0);          // 0 in focus, 1 far out of focus
        vLit = color.r;
        gl_PointSize = uSize * uScale / d * (1.0 + vCoc * 7.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uOpacity; uniform vec3 uCol; varying float vLit, vCoc;
      void main(){
        float r = length(gl_PointCoord - 0.5) * 2.0;
        // in focus: a small crisp speck; out of focus: a soft round glow that fades to nothing at its rim
        float a = mix(1.0 - smoothstep(0.55, 1.0, r), exp(-r * r * 3.2) * (1.0 - smoothstep(0.85, 1.0, r)), vCoc);
        // the same light spread over a bigger disc: fainter, like a lens does
        a *= vLit * uOpacity / (1.0 + vCoc * 7.0);
        gl_FragColor = vec4(uCol * a, a);
      }`,
  });
  dustFx.points.material = dustMat;

  /* ---------- depth of field: the card is sharp where the eye rests, its far corner softens ---------- */
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });   // linear light, tone mapped in the pass
  rt.depthTexture = new THREE.DepthTexture(4, 4);
  const dof = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, uRes: { value: new THREE.Vector2(4, 4) }, uNear: { value: 0.1 }, uFar: { value: 50 }, uFocus: { value: 7 }, uMax: { value: 5 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tC, tD; uniform vec2 uRes; uniform float uNear, uFar, uFocus, uMax; varying vec2 vUv;
      float viewZ(float z){ return (uNear * uFar) / ((uFar - uNear) * z - uFar); }
      float coc(vec2 uv){ float z = texture2D(tD, uv).x; if (z >= 1.0) return 0.0; return clamp(abs(-viewZ(z) - uFocus) / 1.1, 0.0, 1.0); }
      void main(){
        vec4 base = texture2D(tC, vUv);
        float c = coc(vUv);
        float rad = c * uMax;
        vec4 acc = base; float w = 1.0;
        for (int i = 0; i < 24; i++) {
          float fi = float(i);
          float ang = fi * 2.39996; float rr = sqrt((fi + 0.5) / 24.0) * rad;
          acc += texture2D(tC, vUv + vec2(cos(ang), sin(ang)) * rr / uRes); w += 1.0;
        }
        gl_FragColor = acc / w;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dof); quad.frustumCulled = false;
  const quadScene = new THREE.Scene(); quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // the card again, depth only, so motes behind it stay hidden
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
  const _v = new THREE.Vector3();

  /* ---------- motion: critically damped springs, no bounce ---------- */
  const state = { dirty: true, running: false, wanted: false, t0: performance.now(),
    enter: 0, enterV: 0, enterTo: 0, tx: 0, ty: 0, vx: 0, vy: 0, gx: 0, gy: 0, drag: 0, dragV: 0, dragTo: 0, dust: 1, dustTo: 1 };

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    const pr = renderer.getPixelRatio(), w = Math.round(r.width * pr), h = Math.round(r.height * pr);
    rt.setSize(w, h); dof.uniforms.uRes.value.set(w, h);
    dof.uniforms.uMax.value = 3.2 * pr;                      // the widest blur, in device pixels
    dustMat.uniforms.uScale.value = h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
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
    [state.enter, state.enterV] = spring(state.enter, state.enterV, state.enterTo, 2.9, dt);   // slow and soft, no overshoot
    [state.gx, state.vx] = spring(state.gx, state.vx, state.tx, 5, dt);
    [state.gy, state.vy] = spring(state.gy, state.vy, state.ty, 5, dt);
    [state.drag, state.dragV] = spring(state.drag, state.dragV, state.dragTo, 9, dt);
    state.dust += (state.dustTo - state.dust) * Math.min(dt * 3, 1);

    const e = state.enter, off = 1 - e;
    // breathing: very slow, small, so the light glides across the brushing by itself
    const bx = Math.sin(t * 0.42) * 0.035, by = Math.sin(t * 0.31 + 1.2) * 0.07;
    pivot.rotation.set(
      BASE.x + bx + state.gy * 0.1 - off * 0.18,
      BASE.y + by + state.gx * 0.2 + state.drag * 0.9 - off * 0.12,
      BASE.z - off * 0.04,
    );
    pivot.position.set(state.drag * 0.6, off * 0.32 + Math.sin(t * 0.6) * 0.02, -off * 0.25);
    cardGroup.visible = e > 0.002;
    dustFx.update(dt, t);
    dustMat.uniforms.uOpacity.value = DUST.opacity * state.dust * Math.min(e * 1.4, 1);
    dustFx.points.visible = dustMat.uniforms.uOpacity.value > 0.001;
    // focus on the middle of the card
    const focus = camera.position.distanceTo(pivot.getWorldPosition(_v));
    dof.uniforms.uFocus.value = focus; dustMat.uniforms.uFocus.value = focus;
    dof.uniforms.uNear.value = camera.near; dof.uniforms.uFar.value = camera.far;
    // 1) metal, edge and chip into the target; 2) blurred by depth onto the screen;
    // 3) card depth only; 4) the printed layer on top, sharp and in exact brand colours; 5) the motes
    printMesh.visible = false;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.clear();
    renderer.autoClear = false;
    renderer.render(quadScene, quadCam);
    scene.overrideMaterial = depthOnly; renderer.render(scene, camera); scene.overrideMaterial = null;
    card.visible = false; chip.visible = false; printMesh.visible = true;
    renderer.render(scene, camera);
    card.visible = true; chip.visible = true;
    if (dustFx.points.visible) renderer.render(dustScene, camera);
    renderer.autoClear = true;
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

function makeGrain() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) { const v = 150 + Math.random() * 40; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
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
