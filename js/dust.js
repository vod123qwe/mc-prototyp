// Dust motes: a few specks floating up slowly in the warm light of a room, each at its own pace, swaying a little to the side.
// Used by the workshop (build.js, unchanged look at the defaults) and by the little playground (dust.html).
//   const dust = createDust(THREE, { box, rnd, ...config });  scene.add(dust.points);
//   each frame: dust.update(dt, t)      change anything: dust.set({ count, size, ... })      the settings: dust.config()
// The defaults are exactly the workshop's: 160 square specks, 0.0035 big, warm white, 55 % bright, added to what is behind them.
//   count      how many (up to MAX_COUNT)
//   size       one speck's size, in world units (the workshop's desk is about 3 units wide)
//   speed      how fast they rise (1 = the workshop's: 0.006 to 0.018 units a second)
//   drift      how far they sway sideways (1 = the workshop's)
//   opacity    brightness
//   soft       0 = a hard little square, up to 1 = a round, soft disc (bigger, fainter: like a speck out of focus)
//   beam       { from, dir, radius, gain } or null: with a light shaft, the specks inside it shine (gain: how much, 1.6) and the ones outside are nearly out
//   shimmer    0..1: the lit specks glint slowly (each at its own pace)
//   litFn      (x, y, z) => brightness, instead of beam: the playground lights the specks by the sun's own mask (leaf shadows) with it
//   breeze     { x, y, z, k } or null: a steady air flow (units a second times k) the specks are carried by, slowly
//   drag       how fast a speck gives up its own speed to the air (a second's worth: 1.4); stir() pushes, drag settles it again
//   stir(cx, cy, cz, dx, dy, dz, r, k): a hand through the air: specks within r of (cx, cy, cz) are pushed along (dx, dy, dz) (what it moved this frame)
//   setArea(s): the box wider or narrower round its middle (1 = as made); the specks keep their places in it
export const MAX_COUNT = 600;
export const DUST_DEFAULTS = { count: 160, size: 0.0035, speed: 1, drift: 1, opacity: 0.55, color: "#fff1d6", soft: 0, shimmer: 0, beam: null, litFn: null, breeze: null, drag: 1.4 };

export function createDust(THREE, opts = {}) {
  const box = { x0: -0.9, x1: 0.7, y0: -0.1, y1: 0.7, z0: -0.45, z1: 0.45, ...(opts.box || {}) };
  const cfg = { ...DUST_DEFAULTS, ...opts }; delete cfg.box; delete cfg.rnd;
  const shared = opts.rnd || (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  let own = 99991; const priv = () => (own = (own * 16807) % 2147483647) / 2147483647;      // the extra ones past the default count: their own stream, so a shared one is not disturbed
  const box0 = { ...box }, vel = new Float32Array(MAX_COUNT * 3); let area = 1, stirs = [], moving = false;
  const pos = new Float32Array(MAX_COUNT * 3), col = new Float32Array(MAX_COUNT * 3).fill(1), seedA = new Float32Array(MAX_COUNT);
  for (let i = 0; i < MAX_COUNT; i++) { const r = i < DUST_DEFAULTS.count ? shared : priv;
    pos[i * 3] = box.x0 + r() * (box.x1 - box.x0); pos[i * 3 + 1] = box.y0 + r() * (box.y1 - box.y0); pos[i * 3 + 2] = box.z0 + r() * (box.z1 - box.z0); seedA[i] = priv() * 6.283; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setDrawRange(0, cfg.count);
  const disc = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const mat = new THREE.PointsMaterial({ color: cfg.color, size: cfg.size, transparent: true, opacity: cfg.opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(g, mat); points.frustumCulled = false; points.name = "dust";
  const apply = () => {
    const soft = Math.max(0, Math.min(1, cfg.soft)); mat.color.set(cfg.color);
    mat.size = cfg.size * (1 + soft * 2.2); mat.opacity = cfg.opacity * (1 - soft * 0.55);          // bigger, so fainter: the same light spread wider
    const m = soft > 0.001 ? disc : null; if (mat.map !== m) { mat.map = m; mat.needsUpdate = true; }
    const vc = !!cfg.beam || !!cfg.litFn || cfg.shimmer > 0; if (mat.vertexColors !== vc) { mat.vertexColors = vc; mat.needsUpdate = true; }
    g.setDrawRange(0, Math.max(0, Math.min(MAX_COUNT, Math.round(cfg.count))));
  };
  apply();
  const _a = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
  function update(dt, t) {
    const a = g.attributes.position, n = Math.min(MAX_COUNT, Math.round(cfg.count)), top = box.y1, bot = box.y0, b = cfg.beam;
    for (let i = 0; i < n; i++) {
      let y = a.getY(i) + dt * 0.006 * (1 + (i % 3)) * cfg.speed; if (y > top) y = bot; a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.004 * cfg.drift);
    }
    // the air: a steady flow and the hand's pushes. Each speck has a velocity of its own that the air pulls it toward (so it never flies off)
    const br = cfg.breeze && cfg.breeze.k > 0 ? cfg.breeze : null;
    if (br || stirs.length || moving) {
      const ka = 1 - Math.exp(-dt * Math.max(0.05, cfg.drag)), VM = 0.32; let vm = 0;
      const x0 = box.x0, x1 = box.x1, z0 = box.z0, z1 = box.z1, W = x1 - x0, D = z1 - z0;
      for (let i = 0; i < n; i++) {
        let x = a.getX(i), y = a.getY(i), z = a.getZ(i), vx = vel[i * 3], vy = vel[i * 3 + 1], vz = vel[i * 3 + 2];
        for (let s = 0; s < stirs.length; s++) { const q = stirs[s], ex = x - q.cx, ey = y - q.cy, ez = z - q.cz, w = Math.exp(-(ex * ex + ey * ey + ez * ez) / (q.r * q.r));
          if (w < 0.01) continue; const sp = Math.hypot(q.dx, q.dy, q.dz), k = w * q.k;
          vx += q.dx * k + Math.sin(seedA[i] * 3 + t * 2) * sp * k * 0.5; vy += q.dy * k + Math.cos(seedA[i] * 2 + t * 1.7) * sp * k * 0.4; vz += q.dz * k + Math.sin(seedA[i] + t * 2.3) * sp * k * 0.5; }
        let ux = 0, uy = 0, uz = 0;
        if (br) { const g = 0.65 + 0.35 * Math.sin(t * 0.4 + x * 2.1 + z * 1.7 + seedA[i] * 0.3); ux = br.x * br.k * g; uy = br.y * br.k * g; uz = br.z * br.k * g; }
        vx += (ux - vx) * ka; vy += (uy - vy) * ka; vz += (uz - vz) * ka;
        const sp2 = vx * vx + vy * vy + vz * vz; if (sp2 > VM * VM) { const f = VM / Math.sqrt(sp2); vx *= f; vy *= f; vz *= f; }
        x += vx * dt; y += vy * dt; z += vz * dt;
        if (x < x0) x += W; else if (x > x1) x -= W; if (z < z0) z += D; else if (z > z1) z -= D; if (y < bot) y = top - (bot - y) % (top - bot); else if (y > top) y = bot;
        a.setXYZ(i, x, y, z); vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; vm = Math.max(vm, Math.abs(vx) + Math.abs(vy) + Math.abs(vz));
      }
      moving = vm > 2e-4 || !!br;
      if (!moving) vel.fill(0);
    }
    stirs.length = 0;
    a.needsUpdate = true;
    if (b || cfg.litFn || cfg.shimmer > 0) {
      const c = g.attributes.color; if (b) { _a.copy(b.from); _d.copy(b.dir).normalize(); }
      for (let i = 0; i < n; i++) {
        let lit = 1;
        if (cfg.litFn) lit = cfg.litFn(a.getX(i), a.getY(i), a.getZ(i));
        else if (b) { _p.set(a.getX(i), a.getY(i), a.getZ(i)).sub(_a); const along = _p.dot(_d); _p.addScaledVector(_d, -along); const d = _p.length(), r = b.radius * (0.55 + 0.45 * Math.min(1, Math.max(0, along) / 1.2));
          lit = 0.07 + (b.gain == null ? 1.6 : b.gain) * Math.max(0, 1 - Math.pow(d / r, 2)); }
        if (cfg.shimmer > 0) lit *= 1 - cfg.shimmer * (0.5 - 0.5 * Math.sin(t * (0.7 + (i % 5) * 0.23) + seedA[i]));
        c.setXYZ(i, lit, lit, lit);
      }
      c.needsUpdate = true;
    }
  }
  const stir = (cx, cy, cz, dx, dy, dz, r, k) => { stirs.push({ cx, cy, cz, dx, dy, dz, r, k }); if (stirs.length > 8) stirs.shift(); };
  const setArea = (s) => { s = Math.max(0.5, Math.min(3, s)); if (Math.abs(s - area) < 1e-4) return; const f = s / area, cx = (box0.x0 + box0.x1) / 2, cz = (box0.z0 + box0.z1) / 2, a = g.attributes.position;
    for (let i = 0; i < MAX_COUNT; i++) { a.setX(i, cx + (a.getX(i) - cx) * f); a.setZ(i, cz + (a.getZ(i) - cz) * f); }
    box.x0 = cx + (box0.x0 - cx) * s; box.x1 = cx + (box0.x1 - cx) * s; box.z0 = cz + (box0.z0 - cz) * s; box.z1 = cz + (box0.z1 - cz) * s; area = s; a.needsUpdate = true; };
  return { points, update, stir, setArea, area: () => area, config: () => ({ ...cfg, beam: cfg.beam ? { ...cfg.beam } : null }), set(o) { Object.assign(cfg, o); apply(); }, box, dispose() { g.dispose(); mat.dispose(); disc.dispose(); } };
}
