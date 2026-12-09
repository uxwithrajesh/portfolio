/* Strata — holographic grid globe (three.js r128). Dotted landmass, substation pins coloured by state, live power-flow arcs.
   Falls back to the flat SVG map when WebGL or three.js is unavailable. */
const Globe = (() => {
  const toV = (lat, lon, r) => { const p = (90 - lat) * Math.PI / 180, t = (lon + 180) * Math.PI / 180; return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); };
  // small value-noise for a believable continent mask (procedural, not real geography)
  const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const sm = t => t * t * (3 - 2 * t);
  function vnoise(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    let v = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) v += h(xi + a, yi + b, zi + c) * (a ? xf : 1 - xf) * (b ? yf : 1 - yf) * (c ? zf : 1 - zf);
    return v;
  }
  const land = v => vnoise(v.x * 1.6 + 3, v.y * 1.6 + 1, v.z * 1.6 + 7) * .65 + vnoise(v.x * 4 + 9, v.y * 4, v.z * 4) * .35 > .52;

  let SITE_LL = s => [0, 0];
  function mount(el, o) {
    if (!window.THREE) return false;
    { const xs = o.sites.map(s => s.x), ys = o.sites.map(s => s.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const nx = v => x1 === x0 ? 0 : (v - x0) / (x1 - x0) * 2 - 1, ny = v => y1 === y0 ? 0 : (v - y0) / (y1 - y0) * 2 - 1;
      SITE_LL = s => [22 - ny(s.y) * 24, 78 + nx(s.x) * 34]; }
    let ren; try { ren = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return false; }
    if (!ren.getContext()) return false;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dark = document.documentElement.dataset.theme === 'dark';
    ren.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    el.appendChild(ren.domElement);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 100);
    let dist = o.dist || 3.9, tDist = o.dist || 3.9; cam.position.set(0, 0, dist);
    const pivot = new THREE.Group(), tilt = new THREE.Group(), world = new THREE.Group(); pivot.add(tilt); tilt.add(world); scene.add(pivot);
    const R = 1;
    // glass core + rim glow
    world.add(new THREE.Mesh(new THREE.SphereGeometry(R * .985, 64, 64), new THREE.MeshBasicMaterial({ color: dark ? 0x10183a : 0xffffff, transparent: true, opacity: dark ? .75 : .55 })));
    const glow = new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { c1: { value: new THREE.Color(0x00f0ff) }, c2: { value: new THREE.Color(0x7928ca) } },
      vertexShader: 'varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'uniform vec3 c1;uniform vec3 c2;varying vec3 vN;varying vec3 vP;void main(){float i=pow(0.62-dot(vN,vec3(0.,0.,1.)),4.0);gl_FragColor=vec4(mix(c1,c2,vP.y*0.5+0.5),1.0)*i*0.9;}' });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 64, 64), glow));
    // dotted landmass
    const N = 14000, pos = [], col = [], cL = new THREE.Color(dark ? 0x8b93ff : 0x4f46e5), cS = new THREE.Color(dark ? 0x26305a : 0xe4e7f6);
    for (let i = 0; i < N; i++) {
      const y = 1 - i / (N - 1) * 2, r = Math.sqrt(1 - y * y), t = i * 2.399963229728653;
      const v = new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r);
      const isL = land(v);
      if (!isL && i % 9) continue;
      pos.push(v.x * R * 1.002, v.y * R * 1.002, v.z * R * 1.002);
      const c = isL ? cL.clone().lerp(new THREE.Color(0x00c2d1), Math.max(0, v.y) * .5) : cS; col.push(c.r, c.g, c.b);
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    world.add(new THREE.Points(pg, new THREE.PointsMaterial({ size: .021, vertexColors: true, transparent: true, opacity: .9, depthWrite: false })));
    // graticule
    const gm = new THREE.LineBasicMaterial({ color: dark ? 0x3b4a8a : 0xa5b4fc, transparent: true, opacity: .25 });
    for (let lat = -60; lat <= 60; lat += 30) { const pts = []; for (let lo = 0; lo <= 360; lo += 6) pts.push(toV(lat, lo, R * 1.003)); world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gm)); }
    // sites, pins, labels
    const COLR = { crit: 0xf43f5e, warn: 0xf59e0b, attn: 0xeab308, ok: 0x10b981, off: 0x94a3b8 };
    const hits = [], pulses = [], lbls = [];
    o.sites.forEach(s => {
      const [la, lo] = SITE_LL(s), p = toV(la, lo, R), n = p.clone().normalize(), w = o.worst(s.id), c = COLR[w];
      const top = n.clone().multiplyScalar(R * 1.1);
      world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, top]), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .8 })));
      const head = new THREE.Mesh(new THREE.SphereGeometry(.022, 16, 16), new THREE.MeshBasicMaterial({ color: c })); head.position.copy(top); world.add(head);
      const ring = new THREE.Mesh(new THREE.RingGeometry(.03, .042, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false }));
      ring.position.copy(p.clone().multiplyScalar(1.004)); ring.lookAt(p.clone().multiplyScalar(2)); world.add(ring);
      if (w === 'crit' || w === 'warn') pulses.push({ ring, k: w === 'crit' ? 1.4 : .9, off: Math.random() * 6 });
      const hit = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.copy(top.clone().lerp(p, .4)); hit.userData = s; world.add(hit); hits.push(hit);
      const lb = document.createElement('div'); lb.className = 'gl-lbl'; lb.innerHTML = `<i style="background:#${c.toString(16).padStart(6, '0')}"></i>${esc(s.name)} <span style="opacity:.6">(${o.count(s.id)})</span>`; el.appendChild(lb); lbls.push({ lb, v: top, n, id: s.id });
    });
    // power-flow arcs with travelling pulses
    const flows = [];
    o.links.forEach(([a, b]) => {
      const A = o.sites.find(s => s.id === a), B = o.sites.find(s => s.id === b); if (!A || !B) return;
      const pa = toV(...SITE_LL(A), R), pb = toV(...SITE_LL(B), R), mid = pa.clone().add(pb).multiplyScalar(.5).normalize().multiplyScalar(R * (1 + pa.distanceTo(pb) * .55));
      const cv = new THREE.QuadraticBezierCurve3(pa, mid, pb);
      world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cv.getPoints(48)), new THREE.LineBasicMaterial({ color: 0x00d4e6, transparent: true, opacity: .55 })));
      for (let k = 0; k < 2; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 8), new THREE.MeshBasicMaterial({ color: k ? 0x7928ca : 0x00f0ff })); world.add(d); flows.push({ cv, d, t: Math.random(), sp: .12 + Math.random() * .08 }); }
    });
    // orient so the cluster faces the camera
    const cx = o.sites.reduce((s, x) => s + SITE_LL(x)[0], 0) / o.sites.length, cy = o.sites.reduce((s, x) => s + SITE_LL(x)[1], 0) / o.sites.length;
    { const c0 = toV(cx, cy, 1); world.rotation.y = Math.atan2(-c0.x, c0.z); tilt.rotation.x = cx * Math.PI / 180; }
    let rx = .18, ry = 0, auto = true, lastUser = 0, drag = null, tgt = null, hl = null;
    const cvs = ren.domElement, ray = new THREE.Raycaster(), mv = new THREE.Vector2();
    let hover = null;
    cvs.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, rx, ry, moved: false }; cvs.setPointerCapture(e.pointerId); });
    cvs.addEventListener('pointermove', e => {
      const r = cvs.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; ry = drag.ry + dx * .006; rx = Math.max(-.9, Math.min(.9, drag.rx + dy * .006)); auto = false; lastUser = performance.now(); return; }
      ray.setFromCamera(mv, cam); const hi = ray.intersectObjects(hits)[0];
      const nh = hi ? hi.object.userData : null; if (nh !== hover) { hover = nh; cvs.style.cursor = hover ? 'pointer' : 'grab'; o.onHover && o.onHover(hover); lbls.forEach(l => l.lb.classList.toggle('hl', !!hover && l.id === hover.id || l.id === hl)); }
    });
    cvs.addEventListener('pointerup', e => { const was = drag; drag = null; if (was && !was.moved && hover) o.onPick(hover); });
    cvs.addEventListener('wheel', e => { e.preventDefault(); tDist = Math.max(2.3, Math.min(5, tDist + e.deltaY * .002)); }, { passive: false });
    const ctl = { zoom: d => tDist = Math.max(2.3, Math.min(5, tDist + d)), reset: () => { tgt = [.18, 0]; tDist = o.dist || 3.9; auto = true; hl = null; lbls.forEach(l => l.lb.classList.remove('hl')); },
      focus: id => { const s = o.sites.find(x => x.id === id); if (!s) return; const v = toV(...SITE_LL(s), 1).applyEuler(world.rotation).applyEuler(tilt.rotation); const ry2 = Math.atan2(-v.x, v.z); tgt = [Math.atan2(v.y, Math.hypot(v.x, v.z)), ry2]; auto = false; lastUser = performance.now(); hl = id; lbls.forEach(l => l.lb.classList.toggle('hl', l.id === id)); } };
    const size = () => { const w = el.clientWidth, hh = el.clientHeight; if (!w) return; ren.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(size); ro.observe(el); size();
    const v3 = new THREE.Vector3(), camDir = new THREE.Vector3();
    let t0 = performance.now(), raf;
    const loop = now => {
      if (!el.isConnected) { cancelAnimationFrame(raf); ro.disconnect(); ren.dispose(); return; }
      const dt = Math.min(.05, (now - t0) / 1000); t0 = now; const t = now / 1000;
      if (!auto && !hl && now - lastUser > 7000) auto = true;
      if (tgt) { rx += (tgt[0] - rx) * .08; ry += (tgt[1] - ry) * .08; if (Math.abs(tgt[0] - rx) + Math.abs(tgt[1] - ry) < .002) tgt = null; }
      else if (auto && !reduce) ry += (Math.sin(t * .18) * .45 - ry) * .02;
      pivot.rotation.set(rx, ry, 0);
      dist += (tDist - dist) * .1; cam.position.z = dist;
      if (!reduce) { pulses.forEach(p => { const k = ((t * p.k + p.off) % 1.6) / 1.6; p.ring.scale.setScalar(1 + k * 2.4); p.ring.material.opacity = .9 * (1 - k); }); flows.forEach(f => { f.t = (f.t + dt * f.sp) % 1; f.d.position.copy(f.cv.getPoint(f.t)); }); }
      ren.render(scene, cam);
      const W = el.clientWidth, H = el.clientHeight; cam.getWorldDirection(camDir);
      const wq = world.getWorldQuaternion(new THREE.Quaternion()), placed = [];
      lbls.map(l => { v3.copy(l.v).applyMatrix4(world.matrixWorld); const vis = l.n.clone().applyQuaternion(wq).dot(camDir) < -.15; const p = v3.clone().project(cam); return { l, x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, vis, w: l.w || (l.w = l.lb.offsetWidth) }; })
        .sort((a, b) => a.y - b.y).forEach(q => { if (q.vis) { let moved = true, n = 0; while (moved && n++ < 8) { moved = false; for (const r of placed) if (Math.abs(r.x - q.x) < (r.w + q.w) / 2 + 4 && Math.abs(r.y - q.y) < 25) { q.y = r.y + 25; moved = true; } } placed.push(q); } q.l.lb.style.left = q.x + 'px'; q.l.lb.style.top = q.y + 'px'; q.l.lb.classList.toggle('dim', !q.vis); });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    if (o.focus) setTimeout(() => ctl.focus(o.focus), 60);
    return ctl;
  }
  return { mount };
})();
