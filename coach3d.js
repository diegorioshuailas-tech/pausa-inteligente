// Pausa Inteligente: instructor 3D con modelo articulado (Mixamo X Bot, three.js r147)
(function () {
  if (!window.THREE || !THREE.GLTFLoader) return;
  const T = THREE, PI = Math.PI, S = Math.sin, Cc = Math.cos;
  if (T.ColorManagement && 'legacyMode' in T.ColorManagement) T.ColorManagement.legacyMode = false;
  const lerp = (a, b, k) => a + (b - a) * k;
  const AX = { x: new T.Vector3(1, 0, 0), y: new T.Vector3(0, 1, 0), z: new T.Vector3(0, 0, 1) };
  const ORDER = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot'];
  let SHARED = null; // modelo decodificado una vez
  function loadModel() {
    if (SHARED) return SHARED;
    SHARED = new Promise((res, rej) => {
      try {
        const bin = atob(window.XBOT_B64 || ''); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        new T.GLTFLoader().parse(buf.buffer, '', res, rej);
      } catch (e) { rej(e); }
    });
    return SHARED;
  }
  const qa = new T.Quaternion(), qp = new T.Quaternion(), qpi = new T.Quaternion();
  function rotWorld(bone, axis, ang) {
    if (!bone || !ang) return;
    bone.parent.getWorldQuaternion(qp); qpi.copy(qp).invert();
    qa.setFromAxisAngle(AX[axis], ang);
    bone.quaternion.premultiply(qp).premultiply(qa).premultiply(qpi);
  }

  class Coach3D {
    constructor(canvas, opts = {}) {
      this.canvas = canvas; this.onZone = opts.onZone || null; this.dark = !!opts.dark;
      this.speed = 1; this.paused = false; this.move = 'neutral'; this.t = 0; this.cur = {};
      this.yaw = 0.45; this.yawT = 0.45; this.dist = 4.4; this.distT = 4.4; this.camY = 0.95; this.camYT = 0.95;
      this.selected = new Set(); this.active = null;
      const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.outputEncoding = T.sRGBEncoding;
      this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(28, 1, 0.1, 50);
      this.scene.add(new T.HemisphereLight(0xffffff, this.dark ? 0x0D4D41 : 0xCFE3DB, 0.9));
      const key = new T.DirectionalLight(0xffffff, 1.1); key.position.set(2.5, 5, 3.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5;
      Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 2.4, bottom: -0.4, near: 0.5, far: 12 }); this.scene.add(key);
      const rim = new T.DirectionalLight(this.dark ? 0xC9E46A : 0xffffff, this.dark ? 0.55 : 0.35); rim.position.set(-3, 3, -3); this.scene.add(rim);
      const floor = new T.Mesh(new T.CircleGeometry(1.15, 64), new T.MeshStandardMaterial({ color: this.dark ? 0x15463C : 0xE3EFE9, roughness: 1 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; this.scene.add(floor);
      const mark = new T.Mesh(new T.RingGeometry(1.0, 1.04, 64), new T.MeshBasicMaterial({ color: 0xC9E46A, transparent: true, opacity: this.dark ? 0.5 : 0.8 })); mark.rotation.x = -PI / 2; mark.position.y = 0.003; this.scene.add(mark);
      this.ring = new T.Mesh(new T.TorusGeometry(0.11, 0.012, 10, 48), new T.MeshBasicMaterial({ color: 0xC9E46A, transparent: true, opacity: 0.95, depthTest: false })); this.ring.renderOrder = 10; this.ring.visible = false; this.scene.add(this.ring);
      this.glow = new T.Mesh(new T.SphereGeometry(0.075, 20, 16), new T.MeshBasicMaterial({ color: 0xC9E46A, transparent: true, opacity: 0.35, depthTest: false })); this.glow.renderOrder = 9; this.glow.visible = false; this.scene.add(this.glow);
      this.dots = []; // marcas de zonas seleccionadas
      this.clock = new T.Clock(); this.bind(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
      loadModel().then(g => this.setup(g)).catch(e => { console.warn('modelo 3D', e); if (opts.onFail) opts.onFail(); });
    }
    setup(gltf) {
      const src = gltf.scene, model = T.SkeletonUtils ? T.SkeletonUtils.clone(src) : src;
      this.model = model; this.B = {};
      model.traverse(o => {
        if (o.isBone) this.B[o.name.replace('mixamorig:', '').replace('mixamorig', '')] = o;
        if (o.isMesh) {
          o.castShadow = true; o.frustumCulled = false;
          const joints = /Joints/i.test(o.material.name || o.name);
          o.material = new T.MeshStandardMaterial({ color: joints ? 0x146C5B : 0xF2EFE6, roughness: joints ? 0.45 : 0.6, metalness: joints ? 0.15 : 0.02 });
        }
      });
      model.updateMatrixWorld(true); const hv = new T.Vector3(); const top = this.B.HeadTop_End || this.B.Head; top.getWorldPosition(hv); const sc = hv.y > 0.2 ? 1.74 / hv.y : 1; model.scale.multiplyScalar(sc);
      this.scene.add(model);
      this.mixer = new T.AnimationMixer(model); this.acts = {};
      (gltf.animations || []).forEach(c => { this.acts[c.name] = this.mixer.clipAction(c); });
      if (this.acts.idle) this.acts.idle.play();
      this.ready = true; this.applyMove();
    }
    applyMove() {
      if (!this.ready) return;
      const walk = this.move === 'walk', idle = this.acts.idle, wk = this.acts.walk;
      if (walk && wk) { wk.reset().play(); wk.crossFadeFrom(idle, 0.4, false); }
      else if (wk && wk.isRunning()) { idle.reset().play(); idle.crossFadeFrom(wk, 0.4, false); }
    }
    // Rutinas: lista de rotaciones [hueso, eje mundial, ángulo] en función del tiempo
    // Rutinas con fases claras: ir, sostener, volver. Cada rutina trae su indicación.
    routine() {
      const sm = x => x * x * (3 - 2 * x);
      const kf = (p, f) => { for (let i = 1; i < f.length; i++) if (p <= f[i][0]) { const [a0, v0] = f[i - 1], [a1, v1] = f[i]; return v0 + (v1 - v0) * sm((p - a0) / ((a1 - a0) || 1)); } return f[f.length - 1][1]; };
      const R = {
        neck: { P: 8, f: [[0, 0], [.15, 1], [.35, 1], [.5, 0], [.65, -1], [.85, -1], [1, 0]], c: [[0, 'Mano sobre la cabeza: inclinala hacia el hombro izquierdo', '←'], [.35, 'Soltá y volvé al centro, despacio', '•'], [.5, 'Ahora con la otra mano, hacia el hombro derecho', '→'], [.85, 'Soltá y volvé al centro', '•']],
          o: (k, add) => { const l = Math.max(0, k), r = Math.max(0, -k); add('Neck', 'z', k * 0.6); add('Head', 'z', k * 0.4); add('Spine2', 'z', k * 0.06); add('RightArm', 'z', -l * 2.55); add('RightArm', 'x', -l * 0.3); add('RightForeArm', 'z', -l * 2.1); add('LeftArm', 'z', r * 2.55); add('LeftArm', 'x', -r * 0.3); add('LeftForeArm', 'z', r * 2.1); add('LeftShoulder', 'z', -l * 0.14); add('RightShoulder', 'z', r * 0.14); } },
        shoulders: { P: 4.8, c: [[0, 'Subís los hombros hacia las orejas', '↑'], [.25, 'Los llevás hacia atrás', '↺'], [.5, 'Los dejás caer, sin fuerza', '↓'], [.75, 'Volvés adelante y repetís', '↻']],
          o: (k, add, p) => { const a = p * PI * 2, up = (1 - Cc(a)) / 2, back = S(a); add('LeftShoulder', 'z', up * 0.75); add('RightShoulder', 'z', -up * 0.75); add('LeftShoulder', 'y', back * 0.55); add('RightShoulder', 'y', -back * 0.55); add('LeftArm', 'y', back * 0.25); add('RightArm', 'y', -back * 0.25); add('LeftArm', 'z', up * 0.18); add('RightArm', 'z', -up * 0.18); add('Spine2', 'x', -back * 0.08); add('Neck', 'x', -up * 0.1); } },
        chest: { P: 7, f: [[0, 0], [.3, 1], [.6, 1], [.9, 0], [1, 0]], c: [[0, 'Abrís los brazos y llevás los codos atrás', '↔'], [.3, 'Sostenés y respirás profundo', '•'], [.6, 'Volvés al frente sin perder la postura', '↩']],
          o: (k, add) => { add('LeftArm', 'z', 0.35 + k * 1.05); add('RightArm', 'z', -0.35 - k * 1.05); add('LeftArm', 'y', k * 0.85); add('RightArm', 'y', -k * 0.85); add('Spine2', 'x', -0.22 * k); add('Head', 'x', -0.16 * k); } },
        torso: { P: 8, f: [[0, 0], [.18, 1], [.35, 1], [.5, 0], [.68, -1], [.85, -1], [1, 0]], c: [[0, 'Girás el tronco hacia la derecha', '↻'], [.35, 'Volvés al centro', '•'], [.5, 'Ahora hacia la izquierda', '↺'], [.85, 'Volvés al centro', '•']],
          o: (k, add) => { add('LeftArm', 'x', -1.35); add('RightArm', 'x', -1.35); add('LeftArm', 'y', -0.65); add('RightArm', 'y', 0.65); add('LeftForeArm', 'y', -1.6); add('RightForeArm', 'y', 1.6); add('Spine', 'y', k * 0.4); add('Spine1', 'y', k * 0.32); add('Spine2', 'y', k * 0.26); add('Head', 'y', k * 0.3); } },
        lumbar: { P: 8, f: [[0, 0], [.18, 1], [.35, 1], [.5, 0], [.68, -1], [.85, -1], [1, 0]], c: [[0, 'Subí el brazo derecho y te inclinás a la izquierda', '↖'], [.35, 'Volvés al centro con control', '•'], [.5, 'Ahora el brazo izquierdo arriba y hacia la derecha', '↗'], [.85, 'Volvés al centro', '•']],
          o: (k, add) => { const l = Math.max(0, k), r = Math.max(0, -k); add('Spine', 'z', k * 0.32); add('Spine1', 'z', k * 0.28); add('Spine2', 'z', k * 0.2); add('Neck', 'z', -k * 0.06); add('Hips', 'z', -k * 0.05); add('LeftArm', 'z', l * 2.85); add('LeftForeArm', 'z', l * 0.5); add('RightArm', 'z', -r * 2.85); add('RightForeArm', 'z', -r * 0.5); add('RightArm', 'z', l * 0.3); add('LeftArm', 'z', -r * 0.3); } },
        posture: { P: 6, f: [[0, 0], [.3, 1], [.6, 1], [.85, 0], [1, 0]], c: [[0, 'Llevá los hombros atrás y abajo', '↓'], [.3, 'Crecé desde la coronilla y respirá', '↑'], [.6, 'Soltá sin perder la postura', '•']],
          o: (k, add) => { add('LeftShoulder', 'y', k * 0.55); add('RightShoulder', 'y', -k * 0.55); add('LeftShoulder', 'z', -k * 0.16); add('RightShoulder', 'z', k * 0.16); add('LeftArm', 'y', k * 0.55); add('RightArm', 'y', -k * 0.55); add('LeftArm', 'z', k * 0.3); add('RightArm', 'z', -k * 0.3); add('LeftForeArm', 'y', k * 0.4); add('RightForeArm', 'y', -k * 0.4); add('Spine2', 'x', -0.2 * k); add('Neck', 'x', -0.14 * k); add('Head', 'x', 0.12 * k); } },
        breath: { P: 10, f: [[0, 0], [.4, 1], [1, 0]], c: [[0, 'Inhalá 4 segundos y abrí los brazos', '↑'], [.4, 'Exhalá 6 segundos y bajalos despacio', '↓']],
          o: (k, add) => { add('LeftArm', 'z', k * 1.55); add('RightArm', 'z', -k * 1.55); add('LeftForeArm', 'z', k * 0.2); add('RightForeArm', 'z', -k * 0.2); add('Spine2', 'x', -k * 0.12); add('Head', 'x', -k * 0.06); } },
        knees: { P: 3.6, f: [[0, 0], [.2, 1], [.35, 1], [.5, 0], [.7, -1], [.85, -1], [1, 0]], c: [[0, 'Subí una rodilla, sin apuro', '↑'], [.5, 'Ahora la otra rodilla', '↑']],
          o: (k, add) => { const l = Math.max(0, k), r = Math.max(0, -k); add('LeftUpLeg', 'x', -l * 1.55); add('LeftLeg', 'x', l * 1.75); add('RightUpLeg', 'x', -r * 1.55); add('RightLeg', 'x', r * 1.75); add('LeftArm', 'x', -0.45 - r * 0.6); add('RightArm', 'x', -0.45 - l * 0.6); add('LeftForeArm', 'x', -1.2); add('RightForeArm', 'x', -1.2); } },
        wrists: { P: 8, c: [[0, 'Brazos al frente: dibujá círculos con las muñecas', '↻'], [.5, 'Cambiá el sentido del giro', '↺']],
          o: (k, add, p) => { const a = (p < .5 ? p : 1 - p) * PI * 8; add('LeftArm', 'x', -1.45); add('RightArm', 'x', -1.45); add('LeftArm', 'z', 0.15); add('RightArm', 'z', -0.15); add('LeftHand', 'x', S(a) * 0.8); add('RightHand', 'x', S(a) * 0.8); add('LeftHand', 'y', Cc(a) * 0.8); add('RightHand', 'y', -Cc(a) * 0.8); } },
        eyes: { P: 8, f: [[0, 0], [.2, 1], [.4, 1], [.5, 0], [.7, -1], [.9, -1], [1, 0]], c: [[0, 'Mirá un punto lejos, a tu derecha', '→'], [.5, 'Ahora lejos, a tu izquierda', '←']],
          o: (k, add) => { const l = Math.max(0, k), r = Math.max(0, -k); add('Head', 'y', -k * 0.6); add('Neck', 'y', -k * 0.32); add('Spine2', 'y', -k * 0.14); add('LeftArm', 'z', l * 1.35); add('LeftArm', 'x', -l * 0.4); add('RightArm', 'z', -r * 1.35); add('RightArm', 'x', -r * 0.4); } },
        blink: { P: 3, c: [[0, 'Parpadeá suave varias veces', '•']], o: (k, add) => add('Head', 'x', 0.05) },
        walk: { P: 4, c: [[0, 'Caminá con paso cómodo y brazos sueltos', '↑']], o: () => { } }
      };
      return R[this.move] || null;
    }
    ops(t) {
      const r = this.routine(), o = [];
      // capa de vida: respiración y balanceo del peso, siempre activa
      const br = S(t * PI * 2 / 3.6), sw = S(t * PI * 2 / 5.4);
      o.push(['Spine2', 'x', -br * 0.045], ['Spine', 'z', sw * 0.035], ['Hips', 'z', -sw * 0.03], ['Head', 'z', S(t * PI * 2 / 5.4 + .7) * 0.03], ['LeftShoulder', 'z', br * 0.03], ['RightShoulder', 'z', -br * 0.03]);
      if (!r) { o.push(['LeftArm', 'z', 0.06 + sw * 0.05], ['RightArm', 'z', -0.06 + sw * 0.05], ['Head', 'y', S(t * PI * 2 / 7) * 0.14]); return o; }
      const p = (t % r.P) / r.P, k = r.f ? (function (f) { const sm = x => x * x * (3 - 2 * x); for (let i = 1; i < f.length; i++) if (p <= f[i][0]) { const [a0, v0] = f[i - 1], [a1, v1] = f[i]; return v0 + (v1 - v0) * sm((p - a0) / ((a1 - a0) || 1)); } return 0; })(r.f) : 0;
      r.o(k, (b, ax, a) => o.push([b, ax, a]), p);
      return o;
    }
    cue() {
      const r = this.routine(); if (!r) return null;
      const p = (this.t % r.P) / r.P; let c = r.c[0]; r.c.forEach(x => { if (p >= x[0]) c = x; });
      return { text: c[1], arrow: c[2], rep: Math.floor(this.t / r.P) + 1, p };
    }
    loop() {
      requestAnimationFrame(this.loop);
      const dt = Math.min(0.05, this.clock.getDelta());
      if (!this.canvas.isConnected || this.offscreen || !this.canvas.offsetParent) return;
      this.resize();
      let st = this.paused ? 0 : dt * this.speed;
      if (this.scrubT != null) { const nt = this.t + (this.scrubT - this.t) * 0.25; st = dt; this.t = Math.max(0, nt); }
      else this.t += st;
      if (this.ready) {
        this.mixer.update(st || 0.0001);
        const target = {}; this.ops(this.t).forEach(([b, ax, a]) => { target[b + '|' + ax] = (target[b + '|' + ax] || 0) + a; });
        for (const k in this.cur) if (!(k in target)) target[k] = 0;
        for (const k in target) this.cur[k] = lerp(this.cur[k] || 0, target[k], 0.2);
        const byBone = {}; for (const k in this.cur) { const [b, ax] = k.split('|'); (byBone[b] = byBone[b] || []).push([ax, this.cur[k]]); }
        ORDER.forEach(b => { if (byBone[b]) byBone[b].forEach(([ax, a]) => rotWorld(this.B[b], ax, a)); });
        this.model.updateMatrixWorld(true);
      }
      this.yaw = lerp(this.yaw, this.yawT, 0.08); this.dist = lerp(this.dist, this.distT, 0.08); this.camY = lerp(this.camY, this.camYT, 0.08);
      const c = this.camera; c.position.set(S(this.yaw) * this.dist, this.camY + 0.22, Cc(this.yaw) * this.dist); c.lookAt(0, this.camY, 0);
      this.updateMarks(c);
      this.renderer.render(this.scene, c);
    }
    zonePoint(z) {
      const B = this.B, v = new T.Vector3();
      const map = { eyes: ['Head', [0, 0.1, 0.09]], neck: ['Neck', [0, 0.03, 0]], shoulders: ['Spine2', [0, 0.2, 0]], wrists: ['LeftHand', [0, 0, 0]], lumbar: ['Spine', [0, 0, -0.1]], legs: ['LeftLeg', [0, 0, 0.05]] };
      const e = map[z]; if (!e || !B[e[0]]) return null;
      B[e[0]].getWorldPosition(v); v.add(new T.Vector3(...e[1])); return v;
    }
    updateMarks(c) {
      const p = this.ready && this.active ? this.zonePoint(this.active) : null;
      if (p) { this.ring.position.copy(p); this.ring.lookAt(c.position); const s = 1 + S(this.t * 5) * 0.14; this.ring.scale.setScalar(s); this.glow.position.copy(p); this.ring.visible = this.glow.visible = true; }
      else this.ring.visible = this.glow.visible = false;
      const sel = [...this.selected].filter(z => z !== this.active);
      while (this.dots.length < sel.length) { const d = this.glow.clone(); d.material = this.glow.material.clone(); d.material.opacity = 0.5; this.scene.add(d); this.dots.push(d); }
      this.dots.forEach((d, i) => { const q = this.ready && sel[i] ? this.zonePoint(sel[i]) : null; d.visible = !!q; if (q) d.position.copy(q); });
    }
    resize() {
      const w = this.canvas.clientWidth | 0, h = this.canvas.clientHeight | 0; if (!w || !h) return;
      if (w !== this._w || h !== this._h) { this._w = w; this._h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    }
    bind() {
      const cv = this.canvas; let down = null;
      cv.addEventListener('pointerdown', e => { down = { x: e.clientX, yaw: this.yawT, moved: false }; });
      cv.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 4) down.moved = true; this.yawT = down.yaw - dx * 0.012; });
      cv.addEventListener('pointerup', e => { if (down && !down.moved) this.pick(e); down = null; });
      cv.addEventListener('pointerleave', () => { down = null; });
      cv.style.cursor = 'grab';
    }
    pick(e) {
      if (!this.onZone || !this.ready) return;
      const r = this.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = null;
      ['eyes', 'neck', 'shoulders', 'wrists', 'lumbar', 'legs'].forEach(z => {
        const p = this.zonePoint(z); if (!p) return; p.project(this.camera);
        const px = (p.x + 1) / 2 * r.width, py = (1 - p.y) / 2 * r.height, d = Math.hypot(px - x, py - y);
        if (!best || d < best.d) best = { z, d };
      });
      if (best && best.d < Math.max(70, r.width * 0.12)) this.onZone(best.z);
    }
    setMovement(m) { m = m || 'neutral'; if (m !== this.move) { this.move = m; this.t = 0; this.applyMove(); } }
    setPaused(v) { this.paused = !!v; }
    period() { const r = this.routine(); return r ? r.P : 0; }
    scrub(t) { this.scrubT = t; }
    setSpeed(v) { this.speed = v; }
    setSelected(a) { this.selected = new Set(a || []); }
    setActiveZone(z) { this.active = z || null; }
    setView(v) { const m = { front: 0, back: PI, left: -PI / 2, right: PI / 2, threequarter: 0.45 }; this.yawT = m[v] ?? 0.45; this.distT = 4.4; this.camYT = 0.95; }
    recommendedFor(m) {
      const v = { neck: [0, 3.0, 1.32], shoulders: [0.55, 2.9, 1.35], chest: [0, 3.9, 1.2], torso: [0.25, 3.7, 1.15], lumbar: [0, 3.9, 1.05], breath: [0, 3.6, 1.2], posture: [0.5, 3.5, 1.2], walk: [0.9, 4.6, 0.95], knees: [1.0, 4.5, 0.92], wrists: [0.85, 3.2, 1.2], eyes: [0, 3.1, 1.3], blink: [0, 3.1, 1.3], neutral: [0.45, 4.4, 0.95] }[m] || [0.45, 4.4, 0.95];
      this.yawT = v[0]; this.distT = v[1]; this.camYT = v[2];
    }
  }
  window.Coach3D = Coach3D;
  window.CoachReady = loadModel();
})();
