// Pausa Inteligente: instructor 3D ilustrado (three.js r149)
(function () {
  if (!window.THREE) return;
  const T = THREE;
  if (T.ColorManagement) { if ('enabled' in T.ColorManagement) T.ColorManagement.enabled = true; else T.ColorManagement.legacyMode = false; }
  const C = { skin: 0xE7B08A, skinD: 0xC98F6B, shirt: 0x146C5B, shirt2: 0x0F574A, pants: 0x1F2D3A, shoe: 0xF4F7F5, sole: 0x0D4D41, hair: 0x2E2018, band: 0xC9E46A, line: 0x0A2F28, eye: 0x14231E };

  function toonGrad() {
    const d = new Uint8Array([95, 185, 255]);
    const t = new T.DataTexture(d, 3, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t;
  }
  const GRAD = toonGrad();
  const mat = c => new T.MeshToonMaterial({ color: c, gradientMap: GRAD });
  const outlineMat = new T.MeshBasicMaterial({ color: C.line, side: T.BackSide });
  outlineMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position) + normal * 0.011;'); };

  const lerp = (a, b, k) => a + (b - a) * k;
  const S = Math.sin, PI = Math.PI;

  class Body3D {
    constructor(canvas, opts = {}) {
      this.canvas = canvas; this.onZone = opts.onZone || null; this.dark = !!opts.dark;
      this.speed = 1; this.paused = false; this.move = 'neutral'; this.t = 0; this.yaw = 0.5; this.yawT = 0.5; this.dist = 4.3; this.distT = 4.3; this.camY = 0.92; this.camYT = 0.92;
      this.selected = new Set(); this.active = null; this.pose = {};
      const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      if ('outputEncoding' in r) r.outputEncoding = T.sRGBEncoding;
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(28, 1, 0.1, 50);
      this.scene.add(new T.HemisphereLight(0xffffff, 0xBFD8CF, 0.75));
      const sun = new T.DirectionalLight(0xffffff, 0.85); sun.position.set(2.2, 4, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6;
      Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 2.2, bottom: -0.5, near: 0.5, far: 10 }); this.scene.add(sun);
      const ground = new T.Mesh(new T.CircleGeometry(1.1, 48), new T.MeshBasicMaterial({ color: this.dark ? 0x174A3F : 0xDCEDE6 })); ground.rotation.x = -PI / 2; this.scene.add(ground);
      const sh = new T.Mesh(new T.CircleGeometry(1.1, 48), new T.ShadowMaterial({ opacity: 0.22 })); sh.rotation.x = -PI / 2; sh.position.y = 0.002; sh.receiveShadow = true; this.scene.add(sh);
      this.parts = []; this.build();
      this.ring = new T.Mesh(new T.TorusGeometry(0.13, 0.012, 8, 40), new T.MeshBasicMaterial({ color: C.band, transparent: true, opacity: 0.95 })); this.ring.visible = false; this.scene.add(this.ring);
      this.ray = new T.Raycaster(); this.bind();
      this.clock = new T.Clock(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
    }
    part(parent, geo, color, zone, pos, rot, outline = true) {
      const m = new T.Mesh(geo, mat(color)); m.castShadow = true; if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot);
      m.userData.zone = zone; m.userData.base = color; parent.add(m); this.parts.push(m);
      if (outline) { const o = new T.Mesh(geo, outlineMat); m.add(o); }
      return m;
    }
    joint(parent, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; }
    build() {
      const J = this.J = {};
      const cap = (r, l) => new T.CapsuleGeometry(r, l, 6, 16);
      const sph = (r, w = 24, h = 18) => new T.SphereGeometry(r, w, h);
      J.root = this.joint(this.scene, 0, 0.98, 0);
      // pelvis y torso
      this.part(J.root, cap(0.125, 0.1), C.pants, 'lumbar', [0, -0.01, 0], [0, 0, PI / 2]);
      J.spine = this.joint(J.root, 0, 0.06, 0);
      this.part(J.spine, cap(0.165, 0.16), C.shirt, 'lumbar', [0, 0.14, 0]);
      J.chest = this.joint(J.spine, 0, 0.24, 0);
      this.part(J.chest, cap(0.19, 0.12), C.shirt, 'shoulders', [0, 0.06, 0], [0, 0, PI / 2]);
      this.part(J.chest, sph(0.17), C.shirt, 'shoulders', [0, 0.04, 0.01]);
      // cuello y cabeza
      J.neck = this.joint(J.chest, 0, 0.2, 0);
      this.part(J.neck, new T.CylinderGeometry(0.048, 0.055, 0.1, 16), C.skin, 'neck', [0, 0.04, 0]);
      J.head = this.joint(J.neck, 0, 0.1, 0);
      const head = this.part(J.head, sph(0.125, 32, 24), C.skin, 'eyes', [0, 0.1, 0]); head.scale.set(1, 1.08, 1);
      const hair = this.part(J.head, new T.SphereGeometry(0.132, 32, 16, 0, PI * 2, 0, PI * 0.52), C.hair, 'eyes', [0, 0.115, -0.006], [-0.25, 0, 0]);
      hair.scale.set(1, 1.06, 1.04);
      this.part(J.head, sph(0.05), C.hair, 'eyes', [0, 0.17, -0.11]);
      this.eyes = [];
      [-1, 1].forEach(s => {
        const e = this.part(J.head, sph(0.016, 12, 10), C.eye, 'eyes', [0.045 * s, 0.11, 0.115], null, false); this.eyes.push(e);
        this.part(J.head, sph(0.03, 12, 10), C.skin, 'eyes', [0.123 * s, 0.09, 0], null, false);
      });
      const mouth = new T.Mesh(new T.TorusGeometry(0.028, 0.006, 6, 16, PI), new T.MeshBasicMaterial({ color: C.line })); mouth.position.set(0, 0.055, 0.118); mouth.rotation.z = PI; J.head.add(mouth);
      // brazos
      ['L', 'R'].forEach((k, i) => {
        const s = i ? -1 : 1;
        const sh = J['sh' + k] = this.joint(J.chest, 0.2 * s, 0.12, 0);
        this.part(sh, sph(0.07), C.shirt, 'shoulders');
        this.part(sh, cap(0.058, 0.17), C.shirt, 'shoulders', [0, -0.13, 0]);
        const el = J['el' + k] = this.joint(sh, 0, -0.28, 0);
        this.part(el, cap(0.047, 0.17), C.skin, 'wrists', [0, -0.11, 0]);
        this.part(el, new T.CylinderGeometry(0.052, 0.052, 0.035, 16), C.band, 'wrists', [0, -0.19, 0], null, false);
        const wr = J['wr' + k] = this.joint(el, 0, -0.25, 0);
        const hand = this.part(wr, sph(0.052), C.skin, 'wrists', [0, -0.04, 0]); hand.scale.set(0.85, 1.15, 0.7);
      });
      // piernas
      ['L', 'R'].forEach((k, i) => {
        const s = i ? -1 : 1;
        const hp = J['hp' + k] = this.joint(J.root, 0.088 * s, -0.04, 0);
        this.part(hp, cap(0.078, 0.28), C.pants, 'legs', [0, -0.2, 0]);
        const kn = J['kn' + k] = this.joint(hp, 0, -0.43, 0);
        this.part(kn, cap(0.064, 0.3), C.pants, 'legs', [0, -0.2, 0]);
        const an = J['an' + k] = this.joint(kn, 0, -0.42, 0);
        const shoe = this.part(an, cap(0.06, 0.12), C.shoe, 'legs', [0, -0.07, 0.05], [PI / 2, 0, 0]); shoe.scale.set(1.05, 1, 0.8);
        this.part(an, new T.BoxGeometry(0.12, 0.02, 0.25), C.sole, 'legs', [0, -0.115, 0.05], null, false);
      });
      this.zonePos = { eyes: [J.head, [0, 0.12, 0.12]], neck: [J.neck, [0, 0.05, 0.06]], shoulders: [J.chest, [0, 0.1, 0.18]], wrists: [J.wrL, [0, -0.04, 0.05]], lumbar: [J.spine, [0, 0.05, -0.17]], legs: [J.knL, [0, 0, 0.08]] };
    }
    // ---------- poses ----------
    target(t) {
      const m = this.move, P = {};
      const set = (k, x = 0, y = 0, z = 0) => { P[k] = [x, y, z]; };
      const br = S(t * 1.6) * 0.03;
      set('root'); set('spine', br * 0.5); set('chest', -br); set('neck'); set('head');
      set('shL', 0.05, 0, 0.12); set('shR', 0.05, 0, -0.12); set('elL', -0.12); set('elR', -0.12); set('wrL'); set('wrR');
      set('hpL'); set('hpR'); set('knL'); set('knR'); set('anL'); set('anR');
      let rootY = 0, blink = 1;
      const w = t * 1.3;
      if (m === 'neck') { set('neck', 0, 0, S(w) * 0.42); set('head', 0, 0, S(w) * 0.18); }
      else if (m === 'shoulders') { const a = w * 1.4; set('shL', S(a) * 0.25, 0, 0.12 + Math.max(0, S(a + 1.5)) * 0.18); set('shR', S(a) * 0.25, 0, -0.12 - Math.max(0, S(a + 1.5)) * 0.18); set('chest', S(a) * 0.06 - br); }
      else if (m === 'chest') { const k = (S(w) + 1) / 2; set('shL', 0.2 + k * 0.5, 0, 1.25); set('shR', 0.2 + k * 0.5, 0, -1.25); set('elL', 0, 0, 0.9 + k * 0.4); set('elR', 0, 0, -0.9 - k * 0.4); set('chest', -0.12 * k); set('head', -0.15 * k); }
      else if (m === 'torso') { set('shL', -1.25, 0.6, 0.2); set('shR', -1.25, -0.6, -0.2); set('elL', -1.6); set('elR', -1.6); set('spine', br * 0.5, S(w) * 0.55, 0); set('head', 0, S(w) * 0.25); }
      else if (m === 'lumbar') { const k = S(w); set('spine', 0, 0, k * 0.28); set('chest', 0, 0, k * 0.08); set('shL', 0, 0, 0.12 + Math.max(0, -k) * 0.25); set('shR', 0, 0, -0.12 - Math.max(0, k) * 0.25); set('neck', 0, 0, -k * 0.12); }
      else if (m === 'breath') { const k = (S(t * 0.9) + 1) / 2; set('chest', -0.1 * k); set('shL', -0.2 * k, 0, 0.3 + 0.5 * k); set('shR', -0.2 * k, 0, -0.3 - 0.5 * k); set('head', -0.2 * k); rootY = 0.01 * k; }
      else if (m === 'walk') { const a = t * 3.4; set('hpL', S(a) * 0.55); set('hpR', -S(a) * 0.55); set('knL', Math.max(0, -S(a)) * 0.9); set('knR', Math.max(0, S(a)) * 0.9); set('shL', -S(a) * 0.5, 0, 0.12); set('shR', S(a) * 0.5, 0, -0.12); set('elL', -0.45); set('elR', -0.45); rootY = Math.abs(S(a)) * 0.025; }
      else if (m === 'knees') { const a = t * 2.4, l = Math.max(0, S(a)), r = Math.max(0, -S(a)); set('hpL', -l * 1.35); set('knL', l * 1.7); set('hpR', -r * 1.35); set('knR', r * 1.7); set('shL', -0.5, 0, 0.45); set('shR', -0.5, 0, -0.45); set('elL', -1.3); set('elR', -1.3); }
      else if (m === 'wrists') { const a = t * 2.6; set('shL', -1.35, 0, 0.12); set('shR', -1.35, 0, -0.12); set('elL', -0.15); set('elR', -0.15); set('wrL', S(a) * 0.6, 0, Math.cos(a) * 0.6); set('wrR', S(a) * 0.6, 0, -Math.cos(a) * 0.6); }
      else if (m === 'eyes') { set('head', S(t * 0.8) * 0.08, S(t * 1.1) * 0.25); }
      else if (m === 'blink') { set('head', 0.05); blink = (t % 1.4) < 0.18 ? 0.1 : 1; }
      this.blink = blink; this.rootY = rootY; return P;
    }
    apply(P, k) {
      for (const n in P) { const j = this.J[n]; if (!j) continue; const v = P[n]; j.rotation.x = lerp(j.rotation.x, v[0], k); j.rotation.y = lerp(j.rotation.y, v[1], k); j.rotation.z = lerp(j.rotation.z, v[2], k); }
      this.J.root.position.y = lerp(this.J.root.position.y, 0.98 + this.rootY, k);
      this.eyes.forEach(e => e.scale.y = lerp(e.scale.y, this.blink, 0.5));
    }
    loop() {
      requestAnimationFrame(this.loop);
      const dt = Math.min(0.05, this.clock.getDelta());
      if (!this.canvas.isConnected || this.offscreen || !this.canvas.offsetParent) return;
      this.resize();
      if (!this.paused) this.t += dt * this.speed;
      this.apply(this.target(this.t), 0.14);
      this.yaw = lerp(this.yaw, this.yawT, 0.1); this.dist = lerp(this.dist, this.distT, 0.1); this.camY = lerp(this.camY, this.camYT, 0.1);
      const c = this.camera; c.position.set(Math.sin(this.yaw) * this.dist, this.camY + 0.25, Math.cos(this.yaw) * this.dist); c.lookAt(0, this.camY, 0);
      this.parts.forEach(p => { const on = this.selected.has(p.userData.zone); p.material.color.setHex(on ? this.tint(p.userData.base) : p.userData.base); });
      if (this.active && this.zonePos[this.active]) { const [j, off] = this.zonePos[this.active]; const v = new T.Vector3(...off); j.localToWorld(v); this.ring.position.copy(v); this.ring.lookAt(c.position); const s = 1 + S(this.t * 4) * 0.12; this.ring.scale.set(s, s, s); this.ring.visible = true; }
      else this.ring.visible = false;
      this.renderer.render(this.scene, c);
    }
    tint(hex) { const a = new T.Color(hex), b = new T.Color(0xC9E46A); return a.lerp(b, 0.55).getHex(); }
    resize() {
      const w = this.canvas.clientWidth | 0, h = this.canvas.clientHeight | 0;
      if (!w || !h) return;
      if (w !== this._w || h !== this._h) { this._w = w; this._h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    }
    bind() {
      const cv = this.canvas; let down = null;
      cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, yaw: this.yawT, moved: false }; cv.setPointerCapture?.(e.pointerId); });
      cv.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 4) down.moved = true; this.yawT = down.yaw - dx * 0.012; });
      cv.addEventListener('pointerup', e => { if (down && !down.moved) this.pick(e); down = null; });
      cv.addEventListener('pointercancel', () => { down = null; });
      cv.style.cursor = 'grab';
    }
    pick(e) {
      if (!this.onZone) return;
      const r = this.canvas.getBoundingClientRect();
      const v = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(v, this.camera);
      const hit = this.ray.intersectObjects(this.parts, false).find(h => h.object.userData.zone);
      if (!hit) return;
      let z = hit.object.userData.zone;
      if (z === 'shoulders' && hit.point.y > 1.62) z = 'neck';
      this.onZone(z);
    }
    // ---------- API compatible con el prototipo anterior ----------
    setMovement(m) { if (m !== this.move) { this.move = m || 'neutral'; this.t = 0; } }
    setPaused(v) { this.paused = !!v; }
    setSpeed(v) { this.speed = v; }
    setSelected(a) { this.selected = new Set(a || []); }
    setActiveZone(z) { this.active = z || null; }
    setView(v) { const m = { front: 0, back: PI, left: -PI / 2, right: PI / 2, threequarter: 0.55 }; this.yawT = m[v] ?? 0.55; this.distT = 4.3; this.camYT = 0.92; }
    recommendedFor(m) {
      const views = { neck: [0, 2.6, 1.45], shoulders: [0.5, 3.0, 1.3], chest: [0, 3.9, 1.1], torso: [0.7, 3.8, 1.05], lumbar: [-PI / 2 + 0.3, 4.0, 0.98], breath: [0.3, 3.2, 1.25], walk: [PI / 2 - 0.3, 4.4, 0.92], knees: [PI / 2 - 0.4, 4.4, 0.9], wrists: [0.9, 3.5, 1.2], eyes: [0, 2.0, 1.6], blink: [0, 2.0, 1.6], neutral: [0.5, 4.3, 0.92] };
      const v = views[m] || views.neutral; this.yawT = v[0]; this.distT = v[1]; this.camYT = v[2];
    }
  }
  window.Body3D = Body3D;
})();
