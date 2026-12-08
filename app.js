{
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const cv = document.getElementById('cv'), stage = document.getElementById('stage');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true, alpha: true });
R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
R.setClearColor(0x000000, 0);
const cam = new THREE.PerspectiveCamera(35, 16 / 9, 0.01, 5000);
cam.up.set(0, 0, 1);
const ctl = new THREE.OrbitControls(cam, cv);
ctl.enabled = false; ctl.enableDamping = true;

const M = {
  fr4: new THREE.MeshStandardMaterial({ color: 0x1d5a70, roughness: .7, metalness: 0 }),
  ni: new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: .35, metalness: .55 }),
  cu: new THREE.MeshStandardMaterial({ color: 0xc8743a, roughness: .35, metalness: .6 }),
  film: new THREE.MeshStandardMaterial({ color: 0x24272d, roughness: .4, metalness: .15, transparent: true, opacity: .72 }),
  blk: new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: .6 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xe2b049, roughness: .3, metalness: .7 }),
  water: new THREE.MeshPhysicalMaterial({ color: 0x7cc4ff, roughness: .05, metalness: 0, transparent: true, opacity: .55, depthWrite: false }),
  glass: new THREE.MeshStandardMaterial({ color: 0xd8ecff, roughness: .1, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide }),
  disp: new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: .2, transparent: true, opacity: .86, depthWrite: false }),
  tape: new THREE.MeshStandardMaterial({ color: 0xd99a2b, roughness: .5, transparent: true, opacity: .85 }),
  board: new THREE.MeshStandardMaterial({ color: 0x1f4f9a, roughness: .6 }),
};
function lights(s) {
  s.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1c22, .85));
  const d = new THREE.DirectionalLight(0xffffff, .9); d.position.set(-40, -60, 120); s.add(d);
  const d2 = new THREE.DirectionalLight(0xffc39a, .35); d2.position.set(80, 60, 40); s.add(d2);
}
function box(g, m, x0, y0, z0, x1, y1, z1) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
  b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(b); return b;
}
function cylZ(r, h, m, seg = 40) { const g = new THREE.CylinderGeometry(r, r, h, seg, 1, true); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, m); }
function disc(r, m) { return new THREE.Mesh(new THREE.CircleGeometry(r, 48), m); }

/* ---------- sensing pad (mm, z ke atas) ---------- */
function buildPad(withFilm) {
  const g = new THREE.Group(), T = 1.6, cu = .035, y0 = 3;
  box(g, M.fr4, 0, 0, 0, 54, 40, T);
  const z1 = T + cu;
  box(g, M.ni, 2, y0, T, 4, y0 + 33, z1); box(g, M.ni, 49, y0, T, 51, y0 + 33, z1);
  for (let i = 0; i < 17; i++) { const y = y0 + i * 2; if (i % 2 === 0) box(g, M.ni, 4, y, T, 47, y + 1, z1); else box(g, M.ni, 6, y, T, 49, y + 1, z1); }
  box(g, M.ni, 2, 1, T, 53, 2, z1); box(g, M.ni, 52, 1, T, 53, 16, z1); box(g, M.ni, 2, 1, T, 4, 3, z1);
  box(g, M.cu, 51.5, 15, T, 53.5, 19, z1); box(g, M.ni, 51, 22, T, 51.5, 24, z1); box(g, M.cu, 51.5, 21, T, 53.5, 25, z1);
  box(g, M.blk, 51.25, 15.5, z1, 53.75, 24.5, z1 + 2.5);
  for (const y of [17, 23]) box(g, M.gold, 52.2, y - .32, z1 + 2.5, 52.84, y + .32, z1 + 9);
  let film = null;
  if (withFilm) { film = box(g, M.film.clone(), 1, .5, z1 + .002, 51, 39.5, z1 + .05); }
  g.userData.film = film; return g;
}

/* ---------- label overlay ---------- */
const ov = document.getElementById('ov'), labs = document.getElementById('labs');
function drawLabels(list) {
  const W = stage.clientWidth, H = stage.clientHeight; let svg = '', html = '';
  for (const L of list) {
    const v = L.p.clone().project(cam); if (v.z > 1) continue;
    const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
    const k = W < 560 ? .6 : 1, lx = x + L.dx * k, ly = y + L.dy * k;
    svg += `<line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="#c4f21d" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="3.2" fill="#c4f21d"/>`;
    html += `<div class="lb" style="left:${lx}px;top:${ly}px;transform:translate(${L.dx < 0 ? '-100%' : '0'},-50%);opacity:${L.o ?? 1}">${L.t}</div>`;
  }
  ov.innerHTML = svg; labs.innerHTML = html;
}

/* ================= BAB 1: modul ================= */
function ch1() {
  const s = new THREE.Scene(); lights(s);
  const pad = buildPad(true); s.add(pad);
  const cb = new THREE.Group(); s.add(cb); cb.position.set(78, 12, 0);
  box(cb, M.board, 0, 0, 0, 30, 16, 1.6);
  box(cb, M.blk, 11, 5, 1.6, 16, 9, 3.1);
  for (let i = 0; i < 4; i++) for (const yy of [4.6, 9.4]) box(cb, M.ni, 11.5 + i * 1.27, yy - .3, 1.6, 11.9 + i * 1.27, yy + .3, 2.3);
  box(cb, new THREE.MeshStandardMaterial({ color: 0x2f6be0, roughness: .5 }), 19, 4, 1.6, 25, 10, 6.5);
  const sc = cylZ(1.1, .8, M.gold); sc.position.set(22, 7, 6.9); cb.add(sc);
  box(cb, new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xff2020, emissiveIntensity: .6 }), 4, 11, 1.6, 6, 13, 2.6);
  box(cb, new THREE.MeshStandardMaterial({ color: 0x33ff77, emissive: 0x22ff66, emissiveIntensity: .4 }), 4, 3, 1.6, 6, 5, 2.6);
  for (let i = 0; i < 4; i++) box(cb, M.gold, 28.4, 3.2 + i * 3.2, 1.6, 29, 3.8 + i * 3.2, 9);
  box(cb, M.blk, 0, 5.5, 1.6, 2.5, 10.5, 4.1);
  const wire = (a, b, col) => {
    const c = new THREE.CatmullRomCurve3([a, a.clone().add(V3(4, 0, 10)), V3((a.x + b.x) / 2, (a.y + b.y) / 2, 14), b.clone().add(V3(-4, 0, 9)), b]);
    s.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, .55, 10), new THREE.MeshStandardMaterial({ color: col, roughness: .5 })));
  };
  wire(V3(52.5, 17, 10.6), V3(79.2, 20, 4.2), 0xd63a3a); wire(V3(52.5, 23, 10.6), V3(79.2, 18, 4.2), 0x202226);
  const tgt = V3(48, 20, 0);
  return {
    s, dur: 8, scale: 'orde milimeter',
    update(t) {
      const a = lerp(-2.25, -1.55, t), r = lerp(150, 120, t);
      cam.position.set(tgt.x + r * Math.cos(a), tgt.y + r * Math.sin(a), lerp(95, 80, t)); cam.lookAt(tgt);
      return { look: tgt, push: V3(26, 20, 1.7), labels: [
        { p: V3(10, 3, 1.7), t: 'Sensing pad berlapis SWCNT', dx: -60, dy: 70 },
        { p: V3(26, 38, 1.7), t: 'Elektroda interdigitated Cu/Ni', dx: -40, dy: -70 },
        { p: V3(92, 19, 3.1), t: 'Control board LM393 (DO & AO)', dx: 30, dy: 70 },
        { p: V3(66, 20, 14), t: 'Kabel 2 pin', dx: 20, dy: -60 }] };
    }
  };
}

/* ================= BAB 2: dip coating ================= */
function ch2() {
  const s = new THREE.Scene(); lights(s);
  const B = new THREE.Group(); s.add(B);
  const gl = cylZ(22, 70, M.glass, 64); gl.position.z = 35; B.add(gl);
  const bot = disc(22, M.glass); B.add(bot);
  const lq = new THREE.Mesh(new THREE.CylinderGeometry(21.4, 21.4, 50, 64).rotateX(Math.PI / 2), M.disp); lq.position.z = 25.3; B.add(lq);
  const top = disc(21.4, new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: .05, metalness: .3, transparent: true, opacity: .85 })); top.position.z = 50.3; B.add(top);
  const pad = buildPad(false); const hold = new THREE.Group(); hold.add(pad);
  pad.rotation.y = -Math.PI / 2; pad.position.set(0, -20, 0); s.add(hold);
  box(pad, M.tape, 47.5, -.05, -.2, 54.2, 40.05, 1.6 + .5);
  const fm = M.film.clone(); fm.opacity = .9;
  const film = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fm); pad.add(film);
  const arrow = new THREE.ArrowHelper(V3(0, 0, 1), V3(0, -30, 60), 18, 0xffb070, 5, 3); s.add(arrow);
  return {
    s, dur: 10, scale: 'orde sentimeter',
    update(t) {
      const zb = t < .25 ? lerp(54, 5, sm(0, .25, t)) : t < .4 ? 5 : lerp(5, 54, sm(.4, .9, t));
      hold.position.z = zb;
      const wetTop = t > .4 ? 45.3 : 0;
      film.visible = wetTop > .5; film.scale.set(wetTop, 39, 1); film.position.set(wetTop / 2, 20, 1.65 + .06);
      arrow.visible = t > .42 && t < .9; arrow.position.set(-4, -26, zb + 58);
      const a = lerp(3.5, 3.85, t);
      const tgt = V3(0, 0, 62);
      cam.position.set(195 * Math.cos(a), 195 * Math.sin(a), 118); cam.lookAt(tgt);
      const L = [{ p: V3(18, 10, 30), t: 'Dispersi SWCNT + SDBS dalam air', dx: 40, dy: 40 },
        { p: V3(-1.7, -10, 50.3), t: 'Meniskus: film tipis ikut tertarik', dx: -50, dy: -40, o: t > .4 ? 1 : .0 },
        { p: V3(-1.7, -20, zb + 51), t: 'Masker konektor (polyimide)', dx: -60, dy: -30 }];
      if (arrow.visible) L.push({ p: V3(-4, -26, zb + 70), t: 'Tarik dengan kecepatan U konstan', dx: 40, dy: -20 });
      return { look: tgt, push: V3(-1.7, -10, Math.max(zb + 10, 52)), labels: L };
    }
  };
}

/* ---------- profil film konformal ---------- */
function filmProfile(fingers, x0, x1, h, t) {
  const P = [[x0, 0]];
  for (const [a, b] of fingers) { P.push([a, 0], [a, h], [b, h], [b, 0]); }
  P.push([x1, 0]);
  const off = P.map((p, i) => {
    const pr = P[Math.max(0, i - 1)], nx = P[Math.min(P.length - 1, i + 1)];
    const d1 = i > 0 ? [p[0] - pr[0], p[1] - pr[1]] : [nx[0] - p[0], nx[1] - p[1]];
    const d2 = i < P.length - 1 ? [nx[0] - p[0], nx[1] - p[1]] : d1;
    const n = d => { const l = Math.hypot(d[0], d[1]); return [-d[1] / l, d[0] / l]; };
    const n1 = n(d1), n2 = n(d2); let m = [n1[0] + n2[0], n1[1] + n2[1]]; const ml = Math.hypot(m[0], m[1]); m = [m[0] / ml, m[1] / ml];
    const k = t / (m[0] * n1[0] + m[1] * n1[1]); return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
  const sh = new THREE.Shape(); sh.moveTo(P[0][0], P[0][1]);
  for (const p of P.slice(1)) sh.lineTo(p[0], p[1]);
  for (const p of off.slice().reverse()) sh.lineTo(p[0], p[1]);
  return sh;
}
function section(nF, depth, hCu, tFilm, fr4T) {
  const g = new THREE.Group(), half = nF + .5, fingers = [];
  box(g, M.fr4, -half, -depth / 2, -fr4T, half, depth / 2, 0);
  for (let i = 0; i < nF; i++) {
    const c = -nF + 1 + i * 2; fingers.push([c - .5, c + .5]);
    box(g, M.cu, c - .5, -depth / 2, 0, c + .5, depth / 2, hCu * .8);
    box(g, M.ni, c - .5, -depth / 2, hCu * .8, c + .5, depth / 2, hCu);
  }
  const geo = new THREE.ExtrudeGeometry(filmProfile(fingers, -half, half, hCu, tFilm), { depth, bevelEnabled: false });
  geo.rotateX(Math.PI / 2); geo.translate(0, depth / 2, 0);
  const fm = M.film.clone(); fm.opacity = .8;
  const film = new THREE.Mesh(geo, fm); g.add(film); g.userData.film = film; return g;
}

/* ================= BAB 3: penampang ================= */
function ch3() {
  const s = new THREE.Scene(); lights(s);
  const g = section(3, 3, .22, .07, .7); s.add(g);
  return {
    s, dur: 9, scale: 'orde milimeter (tebal diperbesar)',
    update(t) {
      const a = lerp(-1.25, -1.0, t), tgt = V3(0, 0, 0);
      cam.position.set(9 * Math.cos(a), 9 * Math.sin(a), lerp(4.2, 3.2, t)); cam.lookAt(tgt);
      return { look: tgt, push: V3(0, -.3, .08), labels: [
        { p: V3(-3.2, -1.5, -.5), t: 'FR-4 (tebal 1,6 mm, dipotong)', dx: 30, dy: 80 },
        { p: V3(-2, -1.5, .1), t: 'Jari Cu 35 µm + lapis Ni', dx: -60, dy: -70 },
        { p: V3(2, -1.5, .29), t: 'Film SWCNT konformal (± puluhan nm, diperbesar)', dx: 30, dy: -80 },
        { p: V3(1, -1.5, .07), t: 'Celah ±1 mm ikut terlapisi', dx: 60, dy: 70 }] };
    }
  };
}

/* ================= BAB 4: jaringan perkolasi ================= */
function ch4() {
  const s = new THREE.Scene(); lights(s);
  const sub = new THREE.Mesh(new THREE.PlaneGeometry(34, 18), new THREE.MeshStandardMaterial({ color: 0x163f4f, roughness: .8 })); s.add(sub);
  box(s, M.ni, -14, -8, 0, -9, 8, .25); box(s, M.ni, 9, -8, 0, 14, 8, .25);
  const MAX = 520, geo = new THREE.CylinderGeometry(.07, .07, 1, 6); geo.rotateZ(Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4, metalness: .2 });
  const im = new THREE.InstancedMesh(geo, mat, MAX); s.add(im);
  const eg = new THREE.SphereGeometry(.13, 10, 8), em = new THREE.MeshBasicMaterial({ color: 0xffe27a });
  const NE = 26, el = new THREE.InstancedMesh(eg, em, NE); s.add(el);
  const r = rng(7), st = [];
  for (let i = 0; i < MAX; i++) {
    const L = 3.2 + r() * 2.6, a = r() * Math.PI, cx = -12 + r() * 24, cy = -6.6 + r() * 13.2;
    const dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2;
    st.push({ x0: cx - dx, y0: cy - dy, x1: cx + dx, y1: cy + dy, cx, cy, a, L, z: .3 + r() * .12 });
  }
  const touchL = q => Math.min(q.x0, q.x1) <= -9 && Math.max(q.x0, q.x1) > -14 ? 1 : 0;
  const touchR = q => Math.max(q.x0, q.x1) >= 9 && Math.min(q.x0, q.x1) < 14 ? 1 : 0;
  function inter(p, q) {
    const d = (p.x1 - p.x0) * (q.y1 - q.y0) - (p.y1 - p.y0) * (q.x1 - q.x0); if (Math.abs(d) < 1e-9) return null;
    const u = ((q.x0 - p.x0) * (q.y1 - q.y0) - (q.y0 - p.y0) * (q.x1 - q.x0)) / d;
    const v = ((q.x0 - p.x0) * (p.y1 - p.y0) - (q.y0 - p.y0) * (p.x1 - p.x0)) / d;
    return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [p.x0 + u * (p.x1 - p.x0), p.y0 + u * (p.y1 - p.y0)] : null;
  }
  const adj = st.map(() => []);
  for (let i = 0; i < MAX; i++) for (let j = 0; j < i; j++) { const P = inter(st[i], st[j]); if (P) { adj[i].push([j, P]); adj[j].push([i, P]); } }
  // ambang perkolasi pada urutan deposisi
  const par = [...Array(MAX + 2).keys()], f = x => par[x] === x ? x : (par[x] = f(par[x])), U = (a, b) => { par[f(a)] = f(b); };
  let kc = MAX;
  for (let k = 0; k < MAX; k++) {
    if (touchL(st[k])) U(k, MAX); if (touchR(st[k])) U(k, MAX + 1);
    for (const [j] of adj[k]) if (j < k) U(k, j);
    if (f(MAX) === f(MAX + 1)) { kc = k + 1; break; }
  }
  let N = 240, cache = null;
  function analyse(n) {
    // klaster yang terhubung ke kedua elektroda + jalur terpendek
    const seen = new Array(n).fill(-1), q = [];
    for (let i = 0; i < n; i++) if (touchL(st[i])) { seen[i] = i; q.push(i); }
    let end = -1;
    for (let h = 0; h < q.length; h++) { const i = q[h]; if (touchR(st[i]) && end < 0) end = i; for (const [j] of adj[i]) if (j < n && seen[j] < 0) { seen[j] = i; q.push(j); } }
    const fromR = new Array(n).fill(false), q2 = [];
    for (let i = 0; i < n; i++) if (touchR(st[i])) { fromR[i] = true; q2.push(i); }
    for (let h = 0; h < q2.length; h++) for (const [j] of adj[q2[h]]) if (j < n && !fromR[j]) { fromR[j] = true; q2.push(j); }
    const span = new Array(n).fill(false); for (let i = 0; i < n; i++) span[i] = seen[i] >= 0 && fromR[i];
    const path = [], onPath = new Set();
    if (end >= 0) {
      const seq = []; let c = end; while (true) { seq.push(c); if (seen[c] === c) break; c = seen[c]; } seq.reverse(); seq.forEach(i => onPath.add(i));
      const s0 = st[seq[0]], ex = s0.x0 < s0.x1 ? [s0.x0, s0.y0] : [s0.x1, s0.y1];
      path.push(V3(Math.max(ex[0], -11.5), ex[1], s0.z + .08));
      for (let k = 1; k < seq.length; k++) { const P = adj[seq[k - 1]].find(e => e[0] === seq[k])[1]; path.push(V3(P[0], P[1], st[seq[k]].z + .08)); }
      const sl = st[seq[seq.length - 1]], ex2 = sl.x0 > sl.x1 ? [sl.x0, sl.y0] : [sl.x1, sl.y1]; path.push(V3(Math.min(ex2[0], 11.5), ex2[1], sl.z + .08));
    }
    let len = 0; const cum = [0]; for (let k = 1; k < path.length; k++) { len += path[k].distanceTo(path[k - 1]); cum.push(len); }
    return { span, path, cum, len, onPath, ok: end >= 0 };
  }
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), col = new THREE.Color();
  const dnv = document.getElementById('dnv');
  return {
    s, dur: 11, scale: 'orde mikrometer', kc,
    setN(n) { N = n; cache = null; },
    update(t) {
      const n = Math.max(1, Math.round(N * sm(0, .5, t)));
      if (!cache || cache.n !== n) { cache = analyse(n); cache.n = n; }
      for (let i = 0; i < MAX; i++) {
        const q = st[i];
        if (i >= n) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); continue; }
        qt.setFromAxisAngle(V3(0, 0, 1), q.a);
        m4.compose(V3(q.cx, q.cy, q.z), qt, V3(q.L, 1, 1)); im.setMatrixAt(i, m4);
        col.set(cache.onPath.has(i) ? 0xfff1b8 : cache.span[i] ? 0xc9773a : 0x59606a); im.setColorAt(i, col);
      }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      for (let e = 0; e < NE; e++) {
        if (!cache.ok) { m4.makeScale(0, 0, 0); el.setMatrixAt(e, m4); continue; }
        const d = ((t * 9 + e / NE) % 1) * cache.len; let k = 1; while (k < cache.cum.length - 1 && cache.cum[k] < d) k++;
        const u = (d - cache.cum[k - 1]) / Math.max(1e-6, cache.cum[k] - cache.cum[k - 1]);
        const p = cache.path[k - 1].clone().lerp(cache.path[k], clamp(u, 0, 1)); m4.makeTranslation(p.x, p.y, p.z); el.setMatrixAt(e, m4);
      }
      el.instanceMatrix.needsUpdate = true;
      dnv.textContent = `${N} tabung · ambang perkolasi pada urutan ini ≈ ${kc}`;
      const a = lerp(-1.75, -1.45, t), tgt = V3(0, 0, 0);
      cam.position.set(30 * Math.cos(a), 30 * Math.sin(a), lerp(22, 17, t)); cam.lookAt(tgt);
      const mid = cache.ok ? cache.path[Math.floor(cache.path.length / 2)] : V3(0, 0, .4);
      return { look: tgt, push: mid, labels: [
        { p: V3(-11.5, -7, .25), t: 'Elektroda A', dx: -30, dy: 50 }, { p: V3(11.5, -7, .25), t: 'Elektroda B', dx: 30, dy: 50 },
        { p: mid, t: cache.ok ? `Jalur perkolasi terbentuk (n = ${n})` : `Belum terhubung (n = ${n})`, dx: 40, dy: -90 },
        { p: cache.ok ? cache.path[Math.min(2, cache.path.length - 1)] : V3(0, 5, .3), t: 'Sambungan antar-tabung (tunneling) = hambatan utama', dx: -30, dy: -110 }] };
    }
  };
}

/* ================= BAB 5: satu SWCNT ================= */
function ch5() {
  const s = new THREE.Scene(); lights(s);
  const a = 2.46, n = 6, C = a * Math.sqrt(3) * n, Lt = 34, dcc = a / Math.sqrt(3);
  const a1 = [Math.sqrt(3) / 2 * a, a / 2], a2 = [Math.sqrt(3) / 2 * a, -a / 2];
  const atoms = [], key = new Set();
  for (let i = -40; i < 40; i++) for (let j = -40; j < 40; j++) for (const b of [0, 1]) {
    let x = i * a1[0] + j * a2[0] + b * dcc, y = i * a1[1] + j * a2[1];
    x = ((x % C) + C) % C; if (y < 0 || y > Lt) continue;
    const k = Math.round(x * 100) + ',' + Math.round(y * 100); if (key.has(k)) continue; key.add(k); atoms.push([x, y]);
  }
  const bonds = [];
  for (let i = 0; i < atoms.length; i++) for (let j = 0; j < i; j++) {
    let dx = Math.abs(atoms[i][0] - atoms[j][0]); const seam = dx > C / 2; if (seam) dx = C - dx;
    const d = Math.hypot(dx, atoms[i][1] - atoms[j][1]); if (Math.abs(d - dcc) < .05) bonds.push([i, j, seam]);
  }
  const at = new THREE.InstancedMesh(new THREE.SphereGeometry(.42, 14, 10), new THREE.MeshStandardMaterial({ color: 0x6d7580, roughness: .35, metalness: .2, emissive: 0x161a20 }), atoms.length); s.add(at);
  const bg = new THREE.CylinderGeometry(.13, .13, 1, 6);
  const bd = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: .4 }), bonds.length); s.add(bd);
  const arrow = new THREE.ArrowHelper(V3(1, 0, 0), V3(-C / 2, -3, .2), C, 0xff9a4d, 1.6, 1); s.add(arrow);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V3(0, 1, 0);
  const pos = atoms.map(() => V3(0, 0, 0)), rotG = new THREE.Group();
  function place(sv, spin) {
    const Rr = sv < 1e-3 ? 1e9 : C / (2 * Math.PI * sv);
    atoms.forEach((p, i) => {
      const u = p[0] - C / 2; let x, z;
      if (sv < 1e-3) { x = u; z = 0; } else { const th = u / Rr; x = Rr * Math.sin(th); z = Rr * (1 - Math.cos(th)); }
      const Rt = C / (2 * Math.PI);
      const zc = z - Rt * sv * 0 ; const cy = Math.cos(spin), sy = Math.sin(spin);
      const zz = zc - Rt, xx = x; // putar mengelilingi sumbu tabung (sejajar y)
      pos[i].set(xx * cy - zz * sy, p[1] - Lt / 2, xx * sy + zz * cy + Rt);
      m4.makeTranslation(pos[i].x, pos[i].y, pos[i].z); at.setMatrixAt(i, m4);
    });
    bonds.forEach(([i, j, seam], k) => {
      const A = pos[i], B = pos[j], d = A.distanceTo(B);
      if (seam && d > dcc * 1.3) { m4.makeScale(0, 0, 0); bd.setMatrixAt(k, m4); return; }
      const dir = B.clone().sub(A).normalize(); q.setFromUnitVectors(up, dir);
      m4.compose(A.clone().add(B).multiplyScalar(.5), q, V3(1, d, 1)); bd.setMatrixAt(k, m4);
    });
    at.instanceMatrix.needsUpdate = bd.instanceMatrix.needsUpdate = true;
  }
  return {
    s, dur: 12, scale: 'orde nanometer',
    update(t) {
      const sv = sm(.18, .62, t), spin = t > .62 ? (t - .62) * 2.2 : 0;
      place(sv, spin);
      arrow.visible = t < .2;
      const Rt = C / (2 * Math.PI), tgt = V3(0, 0, lerp(0, Rt, sv));
      const ang = lerp(-1.2, -.55, sm(.55, 1, t));
      const rad = lerp(58, 40, sm(.5, 1, t));
      cam.position.set(rad * Math.cos(ang) * .6, rad * Math.sin(ang), lerp(48, 18, sv)); cam.lookAt(tgt);
      const L = [];
      if (t < .2) L.push({ p: V3(-C / 2 + 4, 6, .5), t: 'Lembar grafena: kisi heksagonal, sp², 120°', dx: -40, dy: -60 }, { p: V3(0, -3, .2), t: 'Vektor kiral Ch = n·a₁ + m·a₂ (6,6)', dx: 50, dy: 60 });
      else if (t < .62) L.push({ p: V3(0, 0, tgt.z), t: 'Lembar digulung sepanjang Ch', dx: 60, dy: -60 });
      else L.push({ p: V3(0, -Lt / 2 + 2, 2 * Rt), t: 'SWCNT armchair (6,6), d ≈ 0,81 nm', dx: 40, dy: -60 }, { p: V3(0, Lt / 2 - 4, 0), t: 'Ikatan C–C 0,142 nm', dx: 50, dy: 60 });
      return { look: tgt, push: V3(0, 0, tgt.z), labels: L };
    }
  };
}

/* ================= BAB 6: tetes hujan ================= */
const rCurve = t => { const ti = .24, tl = .66; if (t < ti) return 1; const dn = 1 - .42 * (1 - Math.exp(-(t - ti) / .025)); if (t < tl) return dn + .006 * Math.sin(t * 160); const v = 1 - .42 * (1 - Math.exp(-(tl - ti) / .025)); return 1 - (1 - v) * Math.exp(-(t - tl) / .04); };
function ch6() {
  const s = new THREE.Scene(); lights(s);
  const tilt = new THREE.Group(); s.add(tilt);
  const g = section(4, 6, .15, .05, .6); tilt.add(g);
  const film = g.userData.film;
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d');
  const gr = gx.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,170,80,.95)'); gr.addColorStop(.6, 'rgba(255,140,60,.35)'); gr.addColorStop(1, 'rgba(255,140,60,0)');
  gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  tilt.add(glow);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), M.water); tilt.add(drop);
  const capG = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2); capG.rotateX(Math.PI / 2);
  const cap = new THREE.Mesh(capG, M.water); tilt.add(cap);
  const ions = [], r = rng(3);
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff6b6b : 0x6bc3ff })); m.userData = [r() * 2 - 1, r() * 2 - 1, r(), r() * 6.28]; tilt.add(m); ions.push(m); }
  const chart = document.getElementById('chs');
  let pts = ''; for (let i = 0; i <= 120; i++) { const tt = i / 120; pts += `${(tt * 300).toFixed(1)},${(110 - (rCurve(tt) - .5) / .55 * 100).toFixed(1)} `; }
  return {
    s, dur: 14, scale: 'orde milimeter (tebal diperbesar)', chart: true,
    update(t) {
      const ti = .24, tl = .66, hcu = .15 + .05;
      const fall = t < ti; drop.visible = fall; cap.visible = !fall && t < .9;
      const zF = lerp(7, hcu + 1.05, sm(.02, ti, t) ** 1.6);
      drop.position.set(0, 0, zF); drop.scale.set(.95, .95, 1.15);
      let sx = 0, op = 1;
      if (t > tl) { const u = (t - tl) / (.9 - tl); sx = 7 * u * u; op = 1 - sm(.75, .9, t); }
      const sq = sm(ti, ti + .05, t), rc = lerp(1.3, 1.95, sq), hh = lerp(1.6, 1.2, sq);
      cap.scale.set(rc * (t > tl ? 1.1 : 1), rc * .9, hh); cap.position.set(sx, 0, hcu);
      M.water.opacity = .55 * op;
      tilt.rotation.y = (sm(tl - .04, tl + .02, t) - sm(.88, .97, t)) * .32;
      ions.forEach((m, i) => { const [ax, ay, az, ph] = m.userData; m.visible = cap.visible && op > .2; m.position.set(sx + ax * rc * .55 + .15 * Math.sin(t * 40 + ph), ay * rc * .5 + .15 * Math.cos(t * 33 + ph), hcu + .15 + az * hh * .55); });
      const gI = fall ? 0 : 1 - sm(tl, tl + .12, t);
      glow.visible = gI > .01; glow.material.opacity = gI * (.8 + .2 * Math.sin(t * 50)); glow.scale.set(rc * 2.8, rc * 2.4, 1); glow.position.set(Math.min(sx, 1.5), 0, .22);
      const rv = rCurve(t), Vin = 5, Vout = Vin * 1 / (rv + 1);
      document.getElementById('rv').textContent = `R/R₀ = ${rv.toFixed(2).replace('.', ',')}`;
      document.getElementById('vv').innerHTML = `V<sub>out</sub> = ${Vout.toFixed(2).replace('.', ',')} V`;
      const on = rv < .8, dov = document.getElementById('dov'); dov.textContent = on ? 'DO: HUJAN' : 'DO: KERING'; dov.style.background = on ? '#3a9be0' : '#2b4a3d';
      const cx = t * 300, cy = 110 - (rv - .5) / .55 * 100;
      chart.innerHTML = `<line x1="0" y1="${(110 - .5 / .55 * 100).toFixed(1)}" x2="300" y2="${(110 - .5 / .55 * 100).toFixed(1)}" stroke="#3a3f47" stroke-dasharray="4 4"/><polyline points="${pts}" fill="none" stroke="#5b616b" stroke-width="2"/><polyline points="${pts.split(' ').filter(p => p && +p.split(',')[0] <= cx).join(' ')}" fill="none" stroke="#c4f21d" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="5" fill="#ffe27a"/><text x="${ti * 300 + 4}" y="14" fill="#9aa3ad" font-size="12">tetes jatuh</text><text x="${tl * 300 + 4}" y="14" fill="#9aa3ad" font-size="12">tetes lepas</text>`;
      const a = lerp(-1.3, -1.05, t), tgt = V3(0, 0, .3);
      cam.position.set(12 * Math.cos(a), 12 * Math.sin(a), lerp(6.5, 5, t)); cam.lookAt(tgt);
      const L = [];
      if (t < ti) L.push({ p: V3(0, 0, zF + 1), t: 'Tetes hujan ±10 µL', dx: -60, dy: -30 });
      else if (t < tl) L.push({ p: V3(0, -1, hcu + .9), t: 'Air menjembatani jari A dan B: ion Cl⁻, SO₄²⁻, Na⁺, Ca²⁺', dx: -40, dy: -90 }, { p: V3(-1.2, -1.6, .22), t: 'Jaringan SWCNT di bawah tetes ikut berubah', dx: -60, dy: 90 });
      else L.push({ p: V3(sx + 1, 0, hcu + .6), t: 'Permukaan SWCNT lebih hidrofobik: tetes cepat lepas', dx: 40, dy: -80, o: op }, { p: V3(-3, -2, .25), t: 'R kembali ke R₀ (pemulihan)', dx: -40, dy: 70 });
      return { look: tgt, push: tgt, labels: L };
    }
  };
}

/* ================= pengendali ================= */
const CH = [ch1(), ch2(), ch3(), ch4(), ch5(), ch6()];
const INFO = [
  ['Modul sensor hujan', 'Sensing pad adalah transduser: dua elektroda Cu/Ni yang saling berselang-seling di atas FR-4. Control board LM393 membandingkan tegangan pad dengan ambang dari potensiometer dan memberi keluaran digital (DO) dan analog (AO).', ['Pad ± 54 × 40 mm (perkiraan FC-37/YL-83)', 'Kering: rangkaian terbuka, R sangat besar', 'Basah: R turun, Vout naik']],
  ['Dip coating dispersi SWCNT', 'Pad dicelup tegak ke dispersi SWCNT/SDBS, ditahan, lalu ditarik pada kecepatan U tetap. Film cair yang terbawa di meniskus mengering menjadi jaringan SWCNT. Konektor dan sisi belakang ditutup pita polyimide.', ['h₀ = 0,94 (ηU)^2/3 / (γ^1/6 (ρg)^1/2)', 'Siklus: celup → kering 60–80 °C → bilas DI → kering', 'Anil akhir ±120 °C, 1 jam', 'Variasi: SW-L, SW-M, SW-H']],
  ['Penampang lapisan', 'Film SWCNT menutup jari tembaga, tepinya, dan celah FR-4 secara konformal. Kontinuitas di tepi tembaga–FR-4 inilah yang menentukan mekanisme sensing.', ['FR-4 1,6 mm', 'Cu 35 µm + Ni', 'Film SWCNT ± puluhan nm (diperbesar di gambar)']],
  ['Jaringan perkolasi SWCNT', 'Tabung-tabung tertumpuk acak. Di bawah ambang perkolasi belum ada jalur dari elektroda A ke B. Begitu satu jalur terbentuk, konduktivitas naik tajam. Lapisan yang dekat ambang paling peka terhadap gangguan, termasuk air. Geser kerapatan untuk mencobanya.', ['σ ∝ (m − m_c)^t, t ≈ 1,3 (2D)', 'Hambatan sambungan antar-tabung = pembatas', 'Jingga: klaster yang menghubungkan A–B']],
  ['Satu SWCNT', 'Satu lembar grafena, atom karbon sp² dalam kisi heksagonal, digulung menurut vektor kiral (n,m) menjadi tabung. Armchair (n = n) bersifat logam; zigzag dan kiral bisa semikonduktor.', ['Diameter SWCNT 0,4–2 nm', 'C–C 0,142 nm, sudut 120°', 'Luas permukaan > 1000 m²/g']],
  ['Saat tetes hujan jatuh', 'Tetes menjembatani dua jari. Ion dalam air hujan membuka jalur konduksi paralel, dan molekul air yang teradsorpsi pada dinding SWCNT mengubah kerapatan pembawa muatan di sambungan. Resistansi berubah, Vout naik, LM393 berpindah ke HUJAN. Permukaan berlapis SWCNT melepas tetes lebih cepat sehingga pemulihan lebih singkat.', ['S = ΔR/R₀ = (R − R₀)/R₀', 'R = R_ref (Vin − Vout)/Vout', 't_res: 90% respons, t_rec: kembali ke 10% baseline', 'Kurva di sini ilustratif']],
];
const durs = CH.map(c => c.dur), total = durs.reduce((a, b) => a + b, 0);
let ci = 0, lt = 0, playing = true, last = performance.now();
const bb = document.getElementById('chs-b');
bb.innerHTML = INFO.map((x, i) => `<button data-i="${i}" aria-pressed="false">${i + 1}. ${x[0]}</button>`).join('');
bb.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });
document.getElementById('prev').onclick = () => go((ci + 5) % 6);
document.getElementById('next').onclick = () => go((ci + 1) % 6);
const pb = document.getElementById('play');
pb.onclick = () => { playing = !playing; pb.textContent = playing ? 'Jeda' : 'Putar'; pb.setAttribute('aria-pressed', playing); ctl.enabled = !playing; if (!playing) { ctl.target.copy(cur.look || V3(0, 0, 0)); ctl.update(); } };
document.getElementById('dn').addEventListener('input', e => { CH[3].setN(+e.target.value); if (!playing) frame(); });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') go((ci + 1) % 6); if (e.key === 'ArrowLeft') go((ci + 5) % 6); });
function go(i) { ci = i; lt = playing ? 0 : CH[i].dur * .62; setInfo(); if (!playing) { frame(); ctl.target.copy(cur.look); ctl.update(); } }
function setInfo() {
  const [t, x, k] = INFO[ci];
  document.getElementById('ct').textContent = `${ci + 1}. ${t}`;
  document.getElementById('cx').innerHTML = `<p>${x}</p>`;
  document.getElementById('ck').innerHTML = k.map(s => `<div>${s}</div>`).join('');
  document.getElementById('cap2').innerHTML = `<b>${ci + 1}. ${t}</b>${x.split('. ')[0].replace(/\.$/, '')}.`;
  document.getElementById('chip').textContent = `${ci + 1} / 6 · ${t}`;
  document.getElementById('sct').textContent = CH[ci].scale;
  document.getElementById('chart').style.display = CH[ci].chart ? 'block' : 'none';
  document.getElementById('den').style.display = ci === 3 ? 'flex' : 'none';
  [...bb.children].forEach((b, i) => b.setAttribute('aria-pressed', i === ci));
  const act = bb.children[ci]; if (act && bb.scrollWidth > bb.clientWidth) bb.scrollTo({ left: act.offsetLeft - bb.offsetLeft - 20, behavior: 'smooth' });
}
let cur = {};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function resize() { const w = stage.clientWidth, h = stage.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(stage);
function frame(manual) {
  const c = CH[ci], t = clamp(lt / c.dur, 0, 1);
  if (playing || manual) {
    cur = c.update(t) || {};
    const e = reduce ? 0 : sm(c.dur - 1, c.dur, lt);
    if (e > 0 && cur.push) { cam.position.lerp(cur.push, e * .9); cam.lookAt(cur.push); }
    document.getElementById('fade').style.opacity = reduce ? 0 : Math.max(1 - sm(0, .6, lt), sm(c.dur - .45, c.dur, lt));
  } else { c.update(t); ctl.update(); document.getElementById('fade').style.opacity = 0; }
  R.render(c.s, cam); drawLabels(playing || manual ? cur.labels || [] : []);
}
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (playing) { lt += dt; if (lt > CH[ci].dur) { ci = (ci + 1) % 6; lt = 0; setInfo(); } }
  frame(); requestAnimationFrame(loop);
}
setInfo(); resize();
window.__frame = T => { playing = false; T = ((T % total) + total) % total; let i = 0; while (T >= durs[i]) { T -= durs[i]; i++; } if (i !== ci) { ci = i; setInfo(); } lt = T; frame(true); };
window.__total = total;
if (!/capture/.test(location.search)) requestAnimationFrame(loop);
window.__ready = true;
}
