// Toon3D driver: the plain three.js replacement for the Remotion/R3F `Bridge.tsx` of claude-animated-shorts (MIT).
// Same scene, same post chain, same numbers; driven by Deno Studio's render contract (seek(t) paints frame t).
//
// Post chain (order matters): ink -> lens pre -> lens main -> bloom -> NEUTRAL tone map -> grade (MSAA 4).
// Effects next to each other share one EffectPass, except convolution effects, which get their own pass
// (the same grouping @react-three/postprocessing does, so the picture matches the Remotion original).
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, Effect, Pass, EffectAttribute, BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world.js";
import { InkPass, noInkFallback } from "./ink.js";
import { LensBlur, GrainEffect } from "./lensblur.js";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade.js";
import { FPS, TOTAL, FLASH_AT, SHOTS, layersAt, dofAt } from "./story.js";

/** Post switches for look tests: `?post=ink:0,lens:0` in the preview URL. Everything is on by default; grain off. */
const toggles = () => {
  const on = { ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false };
  const q = new URLSearchParams(location.search).get("post");
  for (const kv of (q || "").split(",").filter(Boolean)) { const [k, v] = kv.split(":"); if (k in on) on[k] = v !== "0"; }
  return on;
};

/** Bloom for emissive sources only. Its MIP chain always starts at 1920 px tall, so the glow keeps its size relative
 *  to the frame at any output size. ADD blend is HDR-safe. */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w, h) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const isConvolution = (e) => (e.getAttributes() & EffectAttribute.CONVOLUTION) === EffectAttribute.CONVOLUTION;

/** One camera view on one canvas: the base shot, or the incoming shot during a crossfade. */
class View {
  constructor(parent, kit, w, h, on) {
    this.canvas = document.createElement("canvas");
    this.canvas.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px`;
    parent.appendChild(this.canvas);
    // preserveDrawingBuffer: the renderer screenshots the page after seek(t) returns
    const gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, stencil: false, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
    gl.setPixelRatio(Math.max(1, window.devicePixelRatio || 1)); // R3F clamps dpr to >= 1, and so do we
    gl.setSize(w, h, false);
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap; // three r18x dropped PCFSoft (R3F falls back to this too)
    gl.toneMapping = THREE.NoToneMapping; // the composer's NEUTRAL tone map pass does it
    gl.toneMappingExposure = 1.0;
    this.gl = gl;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.2, 1500);
    this.world = new World(kit);
    this.scene.add(this.world.root);
    this.target = new THREE.Vector3();
    this.fwd = new THREE.Vector3();
    this.fpt = new THREE.Vector3();
    this.fx = {
      ink: new InkPass(this.scene, this.camera),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
      grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
    };
    const fx = this.fx;
    const chain = [
      [on.ink, fx.ink], [on.lens && on.pre, fx.lens.pre], [on.lens, fx.lens.main], [on.bloom, fx.bloom],
      [true, fx.tone], [on.grade, fx.grade], [on.grain, fx.grain],
    ].filter(([o]) => o).map(([, x]) => x);
    const composer = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    composer.addPass(new RenderPass(this.scene, this.camera));
    for (let i = 0; i < chain.length; i++) {
      const x = chain[i];
      if (x instanceof Effect) {
        const group = [x];
        if (!isConvolution(x)) while (chain[i + 1] instanceof Effect && !isConvolution(chain[i + 1])) group.push(chain[++i]);
        composer.addPass(new EffectPass(this.camera, ...group));
      } else if (x instanceof Pass) composer.addPass(x);
    }
    composer.setSize(w, h, false);
    this.composer = composer;
  }

  paint(id, f, alpha) {
    this.canvas.style.opacity = String(alpha);
    this.canvas.style.visibility = alpha > 0 ? "visible" : "hidden";
    const cam = this.camera;
    this.target.copy(this.world.update(id, f, cam, this.scene));
    noInkFallback(this.world.root);
    // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
    const d = dofAt(f);
    cam.getWorldDirection(this.fwd);
    if (d.focus) this.fpt.set(...d.focus(f)); else this.fpt.copy(this.target);
    this.fx.lens.focus = Math.max(0.3, this.fpt.sub(cam.position).dot(this.fwd));
    this.fx.lens.cInf = d.cInf;
    gradeFor(this.fx.grade, SHOTS[id - 1].light);
    this.fx.grain.seed = f;
    cam.updateProjectionMatrix();
    this.composer.render(1 / FPS);
  }
}

/** Mount the film in `box` (sized to the format). Returns { duration, seek, ready }. */
export function mountToon3D(box, { w, h, background = "#cfe3f2" } = {}) {
  box.style.background = background;
  const layer = document.createElement("div");
  layer.style.cssText = "position:absolute;inset:0";
  box.appendChild(layer);
  const flash = document.createElement("div");
  flash.style.cssText = "position:absolute;inset:0;background:#fff;opacity:0";
  box.appendChild(flash);
  const on = toggles();
  let views = null;
  const ready = loadKit().then((kit) => { views = [new View(layer, kit, w, h, on), new View(layer, kit, w, h, on)]; });
  const seek = async (t) => {
    await ready;
    const f = Math.min(TOTAL - 1, Math.max(0, Math.round(t * FPS)));
    const layers = layersAt(f);
    views.forEach((v, i) => (layers[i] ? v.paint(layers[i].id, f, layers[i].alpha) : (v.canvas.style.visibility = "hidden")));
    const k = f - FLASH_AT;
    flash.style.opacity = String(k >= 0 && k < 4 ? [1, 0.75, 0.45, 0.2][k] : 0);
  };
  return { duration: TOTAL / FPS, seek, ready };
}
