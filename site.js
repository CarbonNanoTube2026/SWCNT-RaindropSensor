{
/* ---------- penampil model .dae ---------- */
const box = document.getElementById('mvbox'), cvs = document.getElementById('mv'), msg = document.getElementById('mvmsg');
const R = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, preserveDrawingBuffer: true });
R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.setClearColor(0x000000, 0);
const sc = new THREE.Scene();
sc.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, .8));
const dl = new THREE.DirectionalLight(0xffffff, .55); dl.position.set(-60, -90, 140); sc.add(dl);
const cam = new THREE.PerspectiveCamera(30, 4 / 3, .1, 5000); cam.up.set(0, 0, 1);
const ctl = new THREE.OrbitControls(cam, cvs); ctl.enableDamping = false;
const groups = { papan: [], elektroda: [], film: [], tetes: [], terurai: [], gelas: [] };
let ready = false;
function draw() { R.render(sc, cam); }
function size() { const w = box.clientWidth, h = box.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
const ro = new ResizeObserver(size); ro.observe(box);
ctl.addEventListener('change', draw);
const VIEWS = {
  iso: [[150, -150, 140], [10, 40, 5]],
  top: [[27, 20, 115], [27, 20, 0]],
  drop: [[34, 6, 14], [26, 19.5, 1.7]],
  exp: [[95, -20, 70], [27, 78, 8]],
};
function view(k) { const [p, t] = VIEWS[k]; cam.position.set(...p); ctl.target.set(...t); if (k === 'top') cam.position.y -= .01; ctl.update(); draw(); }
document.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => view(b.dataset.v)));
document.getElementById('tog').addEventListener('change', e => {
  const g = e.target.dataset.g; if (!g) return; groups[g].forEach(o => o.visible = e.target.checked); draw();
});
Promise.resolve(window.MODEL_DAE).then(txt => { if (!txt) throw 0; return txt; }).then(txt => {
  const root = new THREE.ColladaLoader().parse(txt, '').scene;
  root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1); root.updateMatrixWorld(true); sc.add(root);
  root.traverse(o => {
    if (!o.isMesh) return;
    if (o.geometry.index) o.geometry = o.geometry.toNonIndexed(); o.geometry.computeVertexNormals();
    const m = o.material, a = m.opacity;
    o.material = new THREE.MeshLambertMaterial({ color: m.color.clone(), transparent: a < 1, opacity: a, side: THREE.DoubleSide, depthWrite: !(a < 1) });
    const n = o.name;
    if (!/Gelas/.test(n)) o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: /Film|Tetes/.test(n) ? .3 : .8 })));
    const k = /^X_/.test(n) ? 'terurai' : /Gelas|Dispersi/.test(n) ? 'gelas' : /Tetes/.test(n) ? 'tetes' : /Film/.test(n) ? 'film' : /Papan/.test(n) ? 'papan' : 'elektroda';
    groups[k].push(o);
  });
  msg.textContent = ''; ready = true; view('iso');
}).catch(() => { msg.textContent = 'Model tidak bisa dimuat di tampilan ini. Paket .dae tetap bisa diunduh di bawah.'; });

window.__siteReady = true;
}
