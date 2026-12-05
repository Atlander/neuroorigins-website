import * as THREE from "three";
import gsap from "gsap";
import { GENERATORS, type Shape, type ShapeName } from "./shapes";
import { BG_FRAG, BG_VERT, FRAG, VERT } from "./shaders";
import { STOPS, type Stop } from "./stops";

type Mode = "intro" | "scroll" | "override" | "release";
type RGB = [number, number, number];

const hex = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const FOV = 35;
const CAM_Z = 7.5;
const HALF_H = Math.tan((FOV * Math.PI) / 360) * CAM_Z;

interface ScrollState {
  a: number;
  b: number;
  t: number;
  e: number;
}

/**
 * The organism: one particle system that is every 3D form on the site.
 * It morphs between morphologies as sections pass, bends around the cursor's
 * ray, carries shockwaves from clicks and can be taken over (menu previews,
 * the Lab) and then handed back to the scroll.
 */
export class Organism {
  readonly count: number;
  fps = 60;
  /** Lab controls — only applied while the Lab is the active stop. */
  params = { entropy: 0, flow: 1, aperture: 1 };
  /** morph progress; tweened by GSAP in intro / override / release modes */
  mix = 0;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  private group = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private mat: THREE.ShaderMaterial;
  private bg: THREE.ShaderMaterial;
  private u: Record<string, THREE.IUniform>;

  private shapes = new Map<ShapeName, Shape>();
  private rand: Float32Array;
  private from: Float32Array;
  private to: Float32Array;
  private fromV: Float32Array;
  private toV: Float32Array;
  private pair: [ShapeName | null, ShapeName | null] = [null, null];
  private mode: Mode = "intro";
  private stagger = 1.5;
  private releaseKey = "";

  private els: (HTMLElement | null)[] = [];
  private ranges: { hs: number; he: number }[] = [];
  private mobile: boolean;
  private reduced: boolean;
  private raf = 0;
  private running = false;
  private last = 0;
  private time = 0;
  private flowT = 0;
  private tick = 0;
  private lastY = 0;
  private turb = 0;
  private fade = 0;
  private flat = 0;
  private flatTarget = 0;
  private pulseT = 100;
  private dprCap: number;
  private quality = 0;
  private slowFrames = 0;
  private accentCss = "";
  private width = 1;
  private height = 1;

  private ptx = 0;
  private pty = 0;
  private px = 0;
  private py = 0;
  private force = 0;
  private ptrSeen = false;
  private touch = false;
  private lastMove = 0;
  private userRot = { x: 0, y: 0, tx: 0, ty: 0 };
  private entropy = 0;

  private ray = new THREE.Raycaster();
  private v2 = new THREE.Vector2();
  private inv = new THREE.Matrix4();
  private tmpO = new THREE.Vector3();
  private tmpD = new THREE.Vector3();

  static supported(): boolean {
    try {
      const c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      return false;
    }
  }

  constructor(private canvas: HTMLCanvasElement, opts: { reduced: boolean }) {
    this.reduced = opts.reduced;
    this.mobile = window.matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const mem = nav.deviceMemory ?? 8;
    const cores = navigator.hardwareConcurrency ?? 8;
    // progressive enhancement: scale the organism to the device
    this.count = this.mobile ? 26000 : mem <= 4 || cores <= 4 ? 42000 : 76000;
    this.dprCap = this.mobile ? 1.5 : 1.75;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x070708, 1);
    this.camera.position.set(0, 0, CAM_Z);

    const n = this.count;
    this.from = new Float32Array(n * 3);
    this.to = new Float32Array(n * 3);
    this.fromV = new Float32Array(n * 3);
    this.toV = new Float32Array(n * 3);
    this.rand = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) this.rand[i] = Math.random();

    const dyn = (arr: Float32Array, size: number) => {
      const a = new THREE.BufferAttribute(arr, size);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.geo.setAttribute("position", dyn(this.from, 3));
    this.geo.setAttribute("aTo", dyn(this.to, 3));
    this.geo.setAttribute("aFromV", dyn(this.fromV, 3));
    this.geo.setAttribute("aToV", dyn(this.toV, 3));
    this.geo.setAttribute("aRand", new THREE.BufferAttribute(this.rand, 4));

    this.u = {
      uTime: { value: 0 },
      uFlowT: { value: 0 },
      uMix: { value: 0 },
      uStagger: { value: this.stagger },
      uTurb: { value: 0 },
      uEntropy: { value: 0 },
      uSize: { value: 0.0125 },
      uPx: { value: 1 },
      uMaxPx: { value: 48 },
      uFocus: { value: CAM_Z },
      uAperture: { value: 0.012 },
      uAlpha: { value: 0 },
      uForce: { value: 0 },
      uPulseT: { value: 100 },
      uRayO: { value: new THREE.Vector3(0, 0, 50) },
      uRayD: { value: new THREE.Vector3(0, 0, -1) },
      uPulseO: { value: new THREE.Vector3() },
      uColA: { value: new THREE.Vector3(0.8, 0.78, 0.72) },
      uColB: { value: new THREE.Vector3(1, 0.3, 0.12) },
      uColC: { value: new THREE.Vector3(1, 0.95, 0.88) },
    };
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: this.u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(this.geo, this.mat);
    points.frustumCulled = false;
    points.renderOrder = 1;
    this.group.add(points);
    this.scene.add(this.group);

    this.bg = new THREE.ShaderMaterial({
      vertexShader: BG_VERT,
      fragmentShader: BG_FRAG,
      uniforms: {
        uCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uTint: { value: new THREE.Vector3(1, 0.3, 0.12) },
        uTime: { value: 0 },
        uAspect: { value: 1 },
        uGlow: { value: 1 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bg);
    quad.frustumCulled = false;
    quad.renderOrder = -1;
    this.scene.add(quad);

    this.resize();
    window.addEventListener("resize", this.resize);
    window.addEventListener("pointermove", this.onMove, { passive: true });
    window.addEventListener("pointerdown", this.onDown, { passive: true });
  }

  /* ------------------------------ lifecycle ----------------------------- */

  /** Grow every morphology, yielding between each so the loader stays live. */
  async generate(onProgress: (p: number, name: string) => void) {
    const names: ShapeName[] = ["dust"];
    STOPS.forEach((s) => !names.includes(s.shape) && names.push(s.shape));
    for (let i = 0; i < names.length; i++) {
      this.shapes.set(names[i], GENERATORS[names[i]](this.count));
      onProgress((i + 1) / names.length, names[i]);
      await new Promise((r) => setTimeout(r, 24));
      if (i === 0) {
        // dust is ready: start drawing while the rest assembles
        const d = this.shapes.get("dust")!;
        this.from.set(d.pos);
        this.fromV.set(d.vel);
        this.to.set(d.pos);
        this.toV.set(d.vel);
        this.touchAttrs(true, true);
        this.start();
      }
    }
    const first = this.shapes.get(STOPS[0].shape)!;
    this.to.set(first.pos);
    this.toV.set(first.vel);
    this.touchAttrs(false, true);
  }

  private start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.lastY = window.scrollY;
    this.raf = requestAnimationFrame(this.frame);
  }

  /** The opening: dust converges into the first form. */
  playIntro(duration: number) {
    this.mode = "intro";
    this.mix = 0;
    return gsap.to(this, {
      mix: 1,
      duration,
      ease: "power2.inOut",
      overwrite: true,
      onComplete: () => this.endIntro(),
    });
  }

  skipIntro() {
    gsap.killTweensOf(this);
    this.mix = 1;
    this.endIntro();
  }

  private endIntro() {
    this.mode = "scroll";
    this.stagger = 0.8;
    this.pair = [null, null];
  }

  setReduced(v: boolean) {
    this.reduced = v;
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.running = false;
    gsap.killTweensOf(this);
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("pointermove", this.onMove);
    window.removeEventListener("pointerdown", this.onDown);
    this.geo.dispose();
    this.mat.dispose();
    this.bg.dispose();
    this.renderer.dispose();
  }

  /* ----------------------------- interaction ---------------------------- */

  /**
   * Take the organism over (menu preview, Lab) or hand it back to the scroll
   * with `null`. Works mid-morph: the current state is baked first.
   */
  override(shape: ShapeName | Shape | null, opts: { flat?: boolean; duration?: number } = {}) {
    if (this.mode === "intro") return;
    const duration = this.reduced ? 0.01 : opts.duration ?? 1.5;
    if (shape === null) {
      if (this.mode !== "override") return;
      this.snapshot();
      const st = this.scrollState();
      this.writeResolved(st);
      this.releaseKey = this.key(st);
      this.mode = "release";
      this.flatTarget = 0;
      gsap.to(this, {
        mix: 1,
        duration: Math.min(duration, 1.3),
        ease: "power2.inOut",
        overwrite: true,
        onComplete: () => {
          this.mode = "scroll";
          this.pair = [null, null];
        },
      });
      return;
    }
    const s = typeof shape === "string" ? this.ensure(shape) : shape;
    this.snapshot();
    this.to.set(s.pos);
    this.toV.set(s.vel);
    this.touchAttrs(false, true);
    this.mode = "override";
    this.flatTarget = opts.flat ? 1 : 0;
    gsap.to(this, { mix: 1, duration, ease: "power2.inOut", overwrite: true });
  }

  /** Shockwave from a point on screen. */
  pulse(clientX: number, clientY: number) {
    this.v2.set((clientX / window.innerWidth) * 2 - 1, -((clientY / window.innerHeight) * 2 - 1));
    this.localRay(this.v2);
    const t = Math.max(0, -this.tmpO.dot(this.tmpD));
    (this.u.uPulseO.value as THREE.Vector3).copy(this.tmpO).addScaledVector(this.tmpD, t);
    this.pulseT = 0;
  }

  /** Shockwave from the organism's own centre. */
  pulseCenter() {
    (this.u.uPulseO.value as THREE.Vector3).set(0, 0, 0);
    this.pulseT = 0;
  }

  /** Drag-to-turn (Lab). */
  rotate(dx: number, dy: number) {
    this.userRot.ty += dx;
    this.userRot.tx = Math.max(-1.2, Math.min(1.2, this.userRot.tx + dy));
  }

  /* ------------------------------ internals ----------------------------- */

  private ensure(name: ShapeName): Shape {
    let s = this.shapes.get(name);
    if (!s) {
      s = GENERATORS[name](this.count);
      this.shapes.set(name, s);
    }
    return s;
  }

  private touchAttrs(from: boolean, to: boolean) {
    const a = this.geo.attributes;
    if (from) {
      a.position.needsUpdate = true;
      a.aFromV.needsUpdate = true;
    }
    if (to) {
      a.aTo.needsUpdate = true;
      a.aToV.needsUpdate = true;
    }
  }

  private bind(a: ShapeName, b: ShapeName) {
    if (this.pair[0] !== a) {
      const s = this.ensure(a);
      this.from.set(s.pos);
      this.fromV.set(s.vel);
      this.touchAttrs(true, false);
      this.pair[0] = a;
    }
    if (this.pair[1] !== b) {
      const s = this.ensure(b);
      this.to.set(s.pos);
      this.toV.set(s.vel);
      this.touchAttrs(false, true);
      this.pair[1] = b;
    }
  }

  /** Bake the currently displayed blend into the "from" buffers. */
  private snapshot() {
    gsap.killTweensOf(this);
    const { from, to, fromV, toV, rand, count } = this;
    const m = this.mix,
      S = this.stagger;
    for (let i = 0; i < count; i++) {
      let w = clamp01(m * (1 + S) - rand[i * 4] * S);
      w = w * w * (3 - 2 * w);
      const k = i * 3;
      from[k] += (to[k] - from[k]) * w;
      from[k + 1] += (to[k + 1] - from[k + 1]) * w;
      from[k + 2] += (to[k + 2] - from[k + 2]) * w;
      fromV[k] += (toV[k] - fromV[k]) * w;
      fromV[k + 1] += (toV[k + 1] - fromV[k + 1]) * w;
      fromV[k + 2] += (toV[k + 2] - fromV[k + 2]) * w;
    }
    this.touchAttrs(true, false);
    this.mix = 0;
    this.pair = [null, null];
  }

  /** Write what the scroll position *would* show into the "to" buffers. */
  private writeResolved(st: ScrollState) {
    const A = this.ensure(STOPS[st.a].shape),
      B = this.ensure(STOPS[st.b].shape);
    const { to, toV, rand, count } = this;
    const S = 0.8;
    for (let i = 0; i < count; i++) {
      let w = clamp01(st.e * (1 + S) - rand[i * 4] * S);
      w = w * w * (3 - 2 * w);
      const k = i * 3;
      to[k] = A.pos[k] + (B.pos[k] - A.pos[k]) * w;
      to[k + 1] = A.pos[k + 1] + (B.pos[k + 1] - A.pos[k + 1]) * w;
      to[k + 2] = A.pos[k + 2] + (B.pos[k + 2] - A.pos[k + 2]) * w;
      toV[k] = A.vel[k] + (B.vel[k] - A.vel[k]) * w;
      toV[k + 1] = A.vel[k + 1] + (B.vel[k + 1] - A.vel[k + 1]) * w;
      toV[k + 2] = A.vel[k + 2] + (B.vel[k + 2] - A.vel[k + 2]) * w;
    }
    this.touchAttrs(false, true);
  }

  private key(st: ScrollState) {
    return `${st.a}:${st.b}:${st.e.toFixed(3)}`;
  }

  private measure() {
    const vh = window.innerHeight;
    const pad = vh * 0.35;
    const y = window.scrollY;
    if (!this.els.length || this.els.some((e) => !e || !e.isConnected)) {
      this.els = STOPS.map((s) => document.querySelector<HTMLElement>(`[data-stop="${s.id}"]`));
    }
    this.ranges = this.els.map((el, i) => {
      if (!el) return this.ranges[i] ?? { hs: i * vh, he: i * vh };
      const r = el.getBoundingClientRect();
      const top = r.top + y,
        bottom = top + r.height,
        mid = (top + bottom) / 2;
      return { hs: Math.min(top + pad, mid), he: Math.max(bottom - pad, mid) };
    });
  }

  private scrollState(): ScrollState {
    const R = this.ranges;
    const last = R.length - 1;
    if (last < 1) return { a: 0, b: 1, t: 0, e: 0 };
    const c = window.scrollY + window.innerHeight * 0.5;
    let i = 0;
    for (let k = 0; k <= last; k++) if (c >= R[k].hs) i = k;
    if (i >= last) return { a: last - 1, b: last, t: 1, e: 1 };
    const he = R[i].he,
      hs2 = R[i + 1].hs;
    const t = clamp01(hs2 > he ? (c - he) / (hs2 - he) : c >= he ? 1 : 0);
    const e = t * t * t * (t * (6 * t - 15) + 10);
    return { a: i, b: i + 1, t, e };
  }

  private localRay(ndc: THREE.Vector2) {
    this.ray.setFromCamera(ndc, this.camera);
    this.group.updateMatrixWorld();
    this.inv.copy(this.group.matrixWorld).invert();
    this.tmpO.copy(this.ray.ray.origin).applyMatrix4(this.inv);
    this.tmpD.copy(this.ray.ray.direction).transformDirection(this.inv);
  }

  private onMove = (e: PointerEvent) => {
    this.ptx = (e.clientX / window.innerWidth) * 2 - 1;
    this.pty = -((e.clientY / window.innerHeight) * 2 - 1);
    this.touch = e.pointerType === "touch";
    this.lastMove = performance.now();
    if (!this.ptrSeen) {
      this.ptrSeen = true;
      this.px = this.ptx;
      this.py = this.pty;
    }
  };

  private onDown = (e: PointerEvent) => {
    this.onMove(e);
    this.px = this.ptx;
    this.py = this.pty;
    this.pulse(e.clientX, e.clientY);
  };

  private resize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.width = w;
    this.height = h;
    this.mobile = window.matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.u.uPx.value = (h * dpr) / (2 * Math.tan((FOV * Math.PI) / 360));
    this.u.uMaxPx.value = 30 * dpr;
    this.bg.uniforms.uAspect.value = w / h;
    this.measure();
  };

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    if (document.hidden) {
      this.last = now;
      return;
    }
    const rawDt = (now - this.last) / 1000;
    const dt = Math.min(rawDt, 0.05);
    this.last = now;
    if (rawDt > 0) this.fps += (1 / rawDt - this.fps) * 0.06;
    const k = (r: number) => Math.min(1, dt * r);
    const motion = this.reduced ? 0.2 : 1;
    this.time += dt * motion;

    if (this.canvas.clientHeight !== this.height || this.canvas.clientWidth !== this.width) this.resize();
    if (this.tick++ % 24 === 0) this.measure();

    const sy = window.scrollY;
    const vel = (sy - this.lastY) / Math.max(dt, 0.001) / window.innerHeight;
    this.lastY = sy;
    const st = this.scrollState();
    const A: Stop = STOPS[st.a],
      B: Stop = STOPS[st.b],
      e = st.e;

    /* shape */
    if (this.mode === "scroll") {
      this.bind(A.shape, B.shape);
      this.mix = e;
    } else if (this.mode === "release") {
      const key = this.key(st);
      if (key !== this.releaseKey) {
        this.writeResolved(st);
        this.releaseKey = key;
      }
    }
    const arc = Math.sin(Math.PI * clamp01(this.mix));
    let turbTarget = this.mode === "scroll" ? arc * 0.5 : arc * (this.mode === "intro" ? 0.9 : 0.65);
    turbTarget += Math.min(Math.abs(vel) * 0.05, 0.22);
    this.turb += (turbTarget * (this.reduced ? 0.25 : 1) - this.turb) * k(5);

    /* stop parameters */
    const m = this.mobile;
    const aspect = this.width / this.height;
    const fx = lerp(m ? A.mpos[0] : A.pos[0], m ? B.mpos[0] : B.pos[0], e);
    const fy = lerp(m ? A.mpos[1] : A.pos[1], m ? B.mpos[1] : B.pos[1], e);
    const scale = lerp(m ? A.mscale : A.scale, m ? B.mscale : B.scale, e);
    const alpha = lerp(m ? A.malpha : A.alpha, m ? B.malpha : B.alpha, e);
    const sway = lerp(A.sway, B.sway, e);
    const lab = (A.id === "lab" ? 1 - e : 0) + (B.id === "lab" ? e : 0);

    /* pointer */
    const speed = Math.hypot(this.ptx - this.px, this.pty - this.py);
    this.px += (this.ptx - this.px) * k(7);
    this.py += (this.pty - this.py) * k(7);
    const idle = now - this.lastMove;
    let forceTarget = 0;
    if (this.ptrSeen) forceTarget = this.touch ? (idle < 700 ? 1 : 0) : 0.45 + Math.min(0.55, speed * 3);
    this.force += (forceTarget - this.force) * k(4);

    /* transform */
    this.flat += (this.flatTarget - this.flat) * k(3);
    if (lab < 0.5) {
      this.userRot.tx *= 1 - k(3);
      this.userRot.ty *= 1 - k(3);
    }
    this.userRot.x += (this.userRot.tx - this.userRot.x) * k(6);
    this.userRot.y += (this.userRot.ty - this.userRot.y) * k(6);
    const keep = 1 - this.flat;
    const t = this.time;
    const scrollTurn = (sy / window.innerHeight) * 0.35 * sway;
    const par = this.touch ? 0 : 1;
    this.group.rotation.set(
      (lerp(A.rot[0], B.rot[0], e) + Math.sin(t * 0.11) * 0.14 * sway) * keep - this.py * 0.16 * par + this.userRot.x * keep,
      (lerp(A.rot[1], B.rot[1], e) + Math.sin(t * 0.13) * sway + scrollTurn) * keep + this.px * 0.26 * par + this.userRot.y * keep,
      lerp(A.rot[2], B.rot[2], e) * keep
    );
    this.group.position.set(fx * HALF_H * aspect, fy * HALF_H, 0);
    this.group.scale.setScalar(scale);

    /* uniforms */
    const u = this.u;
    this.fade += (1 - this.fade) * k(1.2);
    this.flowT += dt * motion * lerp(A.flow, B.flow, e) * lerp(1, this.params.flow, lab);
    this.entropy += (this.params.entropy * lab - this.entropy) * k(4);
    this.pulseT += dt;
    u.uTime.value = this.time;
    u.uFlowT.value = this.flowT;
    u.uMix.value = this.mix;
    u.uStagger.value = this.stagger;
    u.uTurb.value = this.turb;
    u.uEntropy.value = this.entropy * 0.5;
    // before the form exists, the dust itself is the picture: let it glow
    const introLift = this.mode === "intro" ? lerp(2.6, 1, clamp01(this.mix * 1.4)) : 1;
    u.uAlpha.value = alpha * this.fade * introLift;
    u.uForce.value = this.force;
    u.uPulseT.value = this.pulseT;
    u.uFocus.value = CAM_Z - lerp(A.focus, B.focus, e);
    u.uAperture.value = lerp(A.aperture, B.aperture, e) * lerp(1, this.params.aperture, lab);

    const cA = hex(A.colA),
      cA2 = hex(B.colA),
      cB = hex(A.colB),
      cB2 = hex(B.colB);
    (u.uColA.value as THREE.Vector3).set(lerp(cA[0], cA2[0], e), lerp(cA[1], cA2[1], e), lerp(cA[2], cA2[2], e));
    (u.uColB.value as THREE.Vector3).set(lerp(cB[0], cB2[0], e), lerp(cB[1], cB2[1], e), lerp(cB[2], cB2[2], e));

    const ac = hex(A.accent),
      ac2 = hex(B.accent);
    const ar = lerp(ac[0], ac2[0], e),
      ag = lerp(ac[1], ac2[1], e),
      ab = lerp(ac[2], ac2[2], e);
    const css = `rgb(${Math.round(ar * 255)} ${Math.round(ag * 255)} ${Math.round(ab * 255)})`;
    if (css !== this.accentCss) {
      this.accentCss = css;
      document.documentElement.style.setProperty("--accent", css);
    }

    const bu = this.bg.uniforms;
    (bu.uTint.value as THREE.Vector3).set(ar, ag, ab);
    (bu.uCenter.value as THREE.Vector2).set(0.5 + fx * 0.5, 0.5 + Math.max(-1.2, Math.min(1.2, fy)) * 0.5);
    bu.uTime.value = this.time;
    bu.uGlow.value = lerp(A.glow, B.glow, e) * this.fade;

    /* cursor ray, in the organism's own space */
    this.v2.set(this.px, this.py);
    this.localRay(this.v2);
    (u.uRayO.value as THREE.Vector3).copy(this.tmpO);
    (u.uRayD.value as THREE.Vector3).copy(this.tmpD);

    this.renderer.render(this.scene, this.camera);
    this.adapt(rawDt);
  };

  /** If the device struggles, quietly trade resolution, then density. */
  private adapt(rawDt: number) {
    if (this.mode === "intro" || this.quality >= 2 || this.tick < 150) return;
    if (rawDt > 1 / 38) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 2);
    if (this.slowFrames > 90) {
      this.slowFrames = 0;
      this.quality++;
      if (this.quality === 1) {
        this.dprCap = 1;
        this.resize();
      } else {
        this.geo.setDrawRange(0, Math.floor(this.count * 0.55));
      }
    }
  }

  /** Particles currently being drawn (after any adaptive reduction). */
  get drawn() {
    return this.quality >= 2 ? Math.floor(this.count * 0.55) : this.count;
  }
}
