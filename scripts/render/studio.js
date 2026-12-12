// The offline studio: a dark set, your devices, path-traced. render.mjs drives it through window.studio.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { WebGLPathTracer, PhysicalCamera } from "three-gpu-pathtracer";
import { makePhone } from "./models/phone.js";
import { SHOTS } from "./shots.js";

const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, antialias: false });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

canvas.addEventListener("webglcontextlost", () => console.warn("CONTEXT LOST"));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new PhysicalCamera(30, 16 / 9, 0.005, 60);
const tracer = new WebGLPathTracer(renderer);
tracer.renderDelay = 0;

tracer.fadeDuration = 0;
tracer.minSamples = 1;
tracer.rasterizeScene = false;
tracer.dynamicLowRes = false;
const Q = new URLSearchParams(location.search);
if (!Q.has("defaults")) {
  tracer.bounces = 7;
  tracer.transmissiveBounces = 8;
  tracer.filterGlossyFactor = 0.35;
  tracer.tiles.set(2, 2);
}

const set = new THREE.Group();
scene.add(set);

const texLoader = new THREE.TextureLoader();
const texCache = new Map();
function tex(url, { srgb = true, repeat = null } = {}) {
  const key = url + (repeat ? `@${repeat}` : "");
  if (texCache.has(key)) return texCache.get(key);
  const p = new Promise((res, rej) =>
    texLoader.load(
      url,
      (t) => {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.anisotropy = 16;
        if (repeat) {
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(repeat, repeat);
        }
        res(t);
      },
      undefined,
      rej,
    ),
  );
  texCache.set(key, p);
  return p;
}

let macbookTemplate = null;
let hdr = null;

async function load() {
  const gltf = await new GLTFLoader().loadAsync("/public/models/macbook-rigged.decoded.glb");
  const root = gltf.scene;
  // The path tracer merges everything into one float geometry: the model ships interleaved, quantized attributes
  // (int16 positions, int8 normals), so rewrite each as plain float32.
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const [k, a] of Object.entries(o.geometry.attributes)) {
      if (!a.isInterleavedBufferAttribute && a.array instanceof Float32Array && !a.normalized) continue;
      const f = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j);
      o.geometry.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize, false));
    }
  });
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  // Sit it on the floor, centred, at real size (the 16-inch is 35.66 cm wide).
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box.min.y;
  const s = 0.3566 / size.x;
  const wrap = new THREE.Group();
  const scaled = new THREE.Group();
  scaled.scale.setScalar(s);
  scaled.add(root);
  wrap.add(scaled);
  wrap.updateMatrixWorld(true);
  const fit = new THREE.Box3().setFromObject(wrap);
  console.warn("macbook size", JSON.stringify(size), "fit", JSON.stringify(fit.min), JSON.stringify(fit.max));
  macbookTemplate = wrap;
  hdr = await new HDRLoader().setDataType(THREE.FloatType).loadAsync("/scripts/render/.cache/monochrome_studio_02.hdr");
  hdr.mapping = THREE.EquirectangularReflectionMapping;
}

/** Everything a shot needs to dress the set. */
const w = {
  THREE,
  set,
  scene,
  camera,
  tex,
  async macbook({ screen = null, open = 1, brightness = 1.15, lidAngle = null } = {}) {
    const m = macbookTemplate.clone(true);
    const pivot = m.getObjectByName("LidPivot");
    pivot.rotation.x = lidAngle ?? 1.94 * (1 - open);
    if (Q.has("notex")) m.traverse((o) => { if (o.isMesh && o.name !== "Screen") { const mm = o.material.clone(); for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap", "alphaMap"]) mm[k] = null; o.material = mm; } });
    const scr = m.getObjectByName("Screen");
    const map = screen ? await tex(screen) : null;
    scr.material = new THREE.MeshPhysicalMaterial({
      color: 0x000000,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: map ? brightness : 0,
      roughness: 0.06,
    });
    set.add(m);
    return m;
  },
  async phone(opts = {}) {
    const screen = opts.screen ? await tex(opts.screen) : null;
    const p = makePhone({ ...opts, screen });
    set.add(p);
    return p;
  },
  async floor({ tile = 0.4, tint = 0x4a4a4a, gloss = 0.3, size = 30 } = {}) {
    const rep = size / tile;
    const [map, nor, rough] = await Promise.all([
      tex("/scripts/render/.cache/asphalt_floor_diff.jpg", { repeat: rep }),
      tex("/scripts/render/.cache/asphalt_floor_nor.jpg", { srgb: false, repeat: rep }),
      tex("/scripts/render/.cache/asphalt_floor_rough.jpg", { srgb: false, repeat: rep }),
    ]);
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      // No clearcoat: in this path tracer it blacks out the surface. Gloss comes from the roughness map instead.
      new THREE.MeshPhysicalMaterial({ color: tint, map, normalMap: nor, normalScale: new THREE.Vector2(0.6, 0.6), roughnessMap: rough, roughness: gloss, specularIntensity: 1 }),
    );
    f.geometry.computeTangents();
    f.rotation.x = -Math.PI / 2;
    set.add(f);
    return f;
  },
  area({ width = 1, height = 0.5, pos = [0, 1, 0], target = [0, 0, 0], intensity = 6, color = 0xffffff } = {}) {
    const l = new THREE.RectAreaLight(color, intensity, width, height);
    l.position.set(...pos);
    l.lookAt(...target);
    set.add(l);
    return l;
  },
  env(intensity = 0.25, rotationY = 0) {
    scene.environment = intensity > 0 ? hdr : null;
    scene.environmentIntensity = intensity;
    scene.environmentRotation.set(0, rotationY, 0);
  },
  view({ pos, target, fov = 30, fStop = 16, focus = null, blades = 7 }) {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.lookAt(...target);
    // Screens must stay legible. The earlier very shallow focal plane blurred the entire project device.
    camera.fStop = Math.max(fStop, 32);
    camera.apertureBlades = blades;
    camera.focusDistance = focus ?? camera.position.distanceTo(new THREE.Vector3(...target));
    camera.updateProjectionMatrix();
  },
  /** The centre and outward normal of a MacBook's screen, in world space. */
  screenFrame(mac) {
    const scr = mac.getObjectByName("Screen");
    scr.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scr);
    const center = box.getCenter(new THREE.Vector3());
    const n = new THREE.Vector3();
    const pos = scr.geometry.attributes.position;
    const a = new THREE.Vector3().fromBufferAttribute(pos, 0).applyMatrix4(scr.matrixWorld);
    const b = new THREE.Vector3().fromBufferAttribute(pos, 1).applyMatrix4(scr.matrixWorld);
    const c = new THREE.Vector3().fromBufferAttribute(pos, 2).applyMatrix4(scr.matrixWorld);
    n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    if (n.z < 0) n.negate();
    return { center, normal: n, size: box.getSize(new THREE.Vector3()) };
  },
};

function clearSet() {
  for (const c of [...set.children]) set.remove(c);
}

async function frame(samples) {
  tracer.reset();
  let n = 0;
  while (tracer.samples < samples) {
    tracer.renderSample();
    if (Q.has("raf")) await new Promise((r) => requestAnimationFrame(r));
    else if (++n % 3 === 0) await new Promise((r) => setTimeout(r, 0));
  }
}

let current = null;

window.studio = {
  ready: load().then(() => true),
  /** Dress the set for a shot and path-trace it. `t` drives sequences (0..1). */
  async shot(name, { width, height, samples, t = 0, exposure = null, rebuild = true }) {
    const def = SHOTS[name];
    if (!def) throw new Error("no shot " + name);
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    // Big tiles are far faster (each tile is a dispatch); heavy scenes (the cipher's stacked metal disks) ask for
    // small ones, since one long dispatch gets the WebGL context killed.
    const per = Math.ceil(Math.sqrt((width * height) / (def.tilePixels ?? +(Q.get("tile") ?? 250000))));
    if (Q.has("bounces")) tracer.bounces = +Q.get("bounces");
    tracer.tiles.set(per, per);
    camera.aspect = width / height;
    if (rebuild || current !== name) {
      clearSet();
      renderer.toneMappingExposure = 1;
      w.env(0.25);
      current = name;
      await def.build(w);
    }
    def.camera(w, t);
    if (def.update) {
      def.update(w, t);
      if (!rebuild) tracer.updateMaterials();
    }
    if (exposure !== null) renderer.toneMappingExposure = exposure;
    else if (def.exposure) renderer.toneMappingExposure = def.exposure;
    camera.updateProjectionMatrix();
    if (rebuild) {
      // Screens carry real captures: close-ups ask for 2048 texels (GPU memory permitting), the rest 1024.
      tracer.textureSize.setScalar(def.tex ?? 1024);
      tracer.setScene(scene, camera);
    }
    else tracer.updateCamera();
    const t0 = performance.now();
    await frame(samples);
    if (renderer.getContext().isContextLost()) console.warn("context is lost after frame");
    return { ms: Math.round(performance.now() - t0), samples: tracer.samples };
  },
  png() {
    return canvas.toDataURL("image/png");
  },
  /** Encode the canvas off the DevTools channel and hand it to the local server. */
  save(name) {
    return new Promise((resolve, reject) =>
      canvas.toBlob(async (b) => {
        try {
          const r = await fetch("/__save?name=" + encodeURIComponent(name), { method: "POST", body: b });
          resolve(r.ok);
        } catch (e) {
          reject(e);
        }
      }, "image/png"),
    );
  },
  /** Plain rasterised preview of the current set (debugging framing and lights). */
  raster() {
    renderer.render(scene, camera);
    return canvas.toDataURL("image/png");
  },
  nanInfo() {
    const rows = [];
    macbookTemplate.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry;
      const r = { name: o.name };
      for (const [k, a] of Object.entries(g.attributes)) {
        let bad = 0;
        for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) { const v = a.getComponent(i, j); if (!Number.isFinite(v)) bad++; }
        r[k] = `${a.array.constructor.name}/${a.itemSize}${a.normalized ? "n" : ""}${bad ? " BAD" + bad : ""}`;
      }
      r.index = g.index ? g.index.array.constructor.name + "/" + g.index.count : "none";
      r.groups = g.groups.length;
      r.mat = Array.isArray(o.material) ? "ARRAY" + o.material.length : "single";
      rows.push(r);
    });
    return rows;
  },
  meshInfo() {
    const rows = [];
    macbookTemplate.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry;
      rows.push({ type: o.type, name: o.name, mat: o.material.type, tris: (g.index ? g.index.count : g.attributes.position.count) / 3, attrs: Object.keys(g.attributes).map((k) => k + (g.attributes[k].isInterleavedBufferAttribute ? "*" : "")), morph: Object.keys(g.morphAttributes).length, transparent: o.material.transparent, opacity: o.material.opacity, side: o.material.side, visible: o.visible });
    });
    return rows;
  },
  info() {
    const out = [];
    set.traverse((o) => { if (o.isLight) { const d = new THREE.Vector3(); o.getWorldDirection(d); out.push({ type: o.type, pos: o.position.toArray().map((v) => +v.toFixed(2)), dir: d.toArray().map((v) => +v.toFixed(2)) }); } });
    return { children: set.children.length, lights: out, bg: String(scene.background && scene.background.getHexString && scene.background.getHexString()) };
  },
  /** Linear depth (near = white) of the current shot, for the hero's cursor light. */
  depth(near, far) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { near: { value: near }, far: { value: far } },
      vertexShader: "varying float vz; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vz = -mv.z; gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform float near; uniform float far; varying float vz; void main(){ float d = clamp((vz - near) / (far - near), 0.0, 1.0); gl_FragColor = vec4(vec3(1.0 - d), 1.0); }",
    });
    const bg = scene.background;
    scene.background = new THREE.Color(0x000000);
    scene.overrideMaterial = mat;
    const tm = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.render(scene, camera);
    const url = canvas.toDataURL("image/png");
    scene.overrideMaterial = null;
    scene.background = bg;
    renderer.toneMapping = tm;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    return url;
  },
};
