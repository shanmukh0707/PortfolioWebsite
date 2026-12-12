// Every studio shot: build(w) dresses the set, camera(w, t) frames it, update(w, t) changes materials per frame.
// t runs 0..1 across a sequence. Units are metres; the MacBook is a real-size 16-inch.
import { makeCipher } from "./models/cipher.js";
import { makeChip } from "./models/chip.js";

const P = "/public/projects";
const S = "/scripts/render/.cache/screens";
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

/** Floor, a long overhead softbox, two cool rims behind, a faint fill from the camera side. */
async function studio(w, { key = 6, rim = 8, fill = 0.25, keyW = 1.0, keyH = 0.45, keyZ = 0.1, env = 0.1, tint = 0x8d9196, gloss = 0.5 } = {}) {
  await w.floor({ tile: 0.42, tint, gloss });
  w.area({ width: keyW, height: keyH, pos: [0, 0.95, keyZ], target: [0, 0, keyZ], intensity: key });
  if (rim) {
    w.area({ width: 0.45, height: 0.9, pos: [-1.0, 0.32, -0.75], target: [0, 0.1, 0], intensity: rim, color: 0xdde6ff });
    w.area({ width: 0.45, height: 0.9, pos: [1.0, 0.32, -0.75], target: [0, 0.1, 0], intensity: rim, color: 0xdde6ff });
  }
  if (fill) w.area({ width: 2.2, height: 0.6, pos: [0, 0.3, 2.4], target: [0, 0.1, 0], intensity: fill });
  w.env(env);
}

function stand(w, x, z, ry) {
  const T = w.THREE;
  const base = new T.Mesh(new T.BoxGeometry(0.058, 0.006, 0.038), new T.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.42 }));
  base.position.set(x, 0.003, z);
  base.rotation.y = ry;
  w.set.add(base);
}

/** A phone standing on a low plinth, leaning back `lean` radians, turned `ry` toward the camera. */
function standPhone(w, p, x, z, ry, lean = 0.2) {
  p.position.set(x, 0.006 + 0.0738 * Math.cos(lean) + 0.0012, z);
  p.rotation.set(-lean, ry, 0, "YXZ");
  stand(w, x, z + 0.004, ry);
}

async function lineup(w, { rear = false, screen = `${P}/hush/laptop.webp`, brightness = 0.7 } = {}) {
  await studio(w);
  const mac = await w.macbook({ screen: rear ? null : screen, open: 1, brightness });
  const left = await w.phone({ screen: rear ? null : `${P}/saathifly/phone.webp`, finish: "natural", brightness: 0.9 });
  const right = await w.phone({ screen: rear ? null : `${P}/alivio/phone.webp`, finish: "black", brightness: 0.9 });
  standPhone(w, left, -0.248, 0.07, 0.36);
  standPhone(w, right, 0.248, 0.07, -0.36);
  if (rear) {
    mac.rotation.y = Math.PI;
    left.rotation.y += Math.PI;
    right.rotation.y += Math.PI;
  }
  return { mac, left, right };
}

/** Camera path from the lineup into the MacBook's screen. */
function pushIn(w, rig, t, start) {
  const k = ease(clamp01(t / 0.92));
  const f = w.screenFrame(rig.mac);
  const c = f.center.toArray();
  const end = f.center.clone().addScaledVector(f.normal, 0.21).toArray();
  const pos = lerp3(start.pos, end, k);
  // Aim drifts from the lineup's centre onto the screen centre a little ahead of the dolly.
  const aim = lerp3(start.target, c, ease(clamp01(t / 0.7)));
  w.view({ pos, target: aim, fov: lerp(start.fov, 26, k), fStop: lerp(11, 5.6, k) });
}

const screenFade = (rig, t) => {
  const scr = rig.mac.getObjectByName("Screen");
  scr.material.emissiveIntensity = lerp(0.7, 0.03, ease(clamp01((t - 0.62) / 0.38)));
};

export const SHOTS = {
  hero: {
    exposure: 1.2,
    async build(w) {
      this.rig = await lineup(w);
    },
    camera(w, t) {
      pushIn(w, this.rig, t, { pos: [0, 0.118, 1.04], target: [0, 0.19, 0], fov: 24 });
    },
    update(w, t) {
      screenFade(this.rig, t);
    },
  },
  heroMobile: {
    exposure: 1.2,
    async build(w) {
      this.rig = await lineup(w);
    },
    camera(w, t) {
      pushIn(w, this.rig, t, { pos: [0, 0.16, 1.2], target: [0, 0.165, 0], fov: 40 });
    },
    update(w, t) {
      screenFade(this.rig, t);
    },
  },
  rear: {
    exposure: 1.25,
    async build(w) {
      this.rig = await lineup(w, { rear: true });
    },
    camera(w) {
      w.view({ pos: [0, 0.13, 1.0], target: [0, 0.17, 0], fov: 24, fStop: 11 });
    },
  },
  manifesto: {
    exposure: 1.35,
    async build(w) {
      await studio(w, { key: 3, rim: 10, fill: 0.08 });
      this.mac = await w.macbook({ screen: `${P}/hush/laptop.webp`, brightness: 0.55 });
    },
    camera(w) {
      w.view({ pos: [0.07, 0.085, 0.17], target: [-0.005, 0.012, 0.025], fov: 34, fStop: 2.8, focus: 0.165 });
    },
  },
  stepAppsec: {
    tex: 2048,
    exposure: 1.25,
    async build(w) {
      await studio(w, { key: 4, rim: 9, fill: 0.15 });
      const mac = await w.macbook({ screen: `${S}/login.png`, brightness: 0.75 });
      mac.rotation.y = -0.55;
    },
    camera(w) {
      w.view({ pos: [0.16, 0.2, 0.48], target: [-0.01, 0.12, -0.02], fov: 34, fStop: 4, focus: 0.5 });
    },
  },
  stepCrypto: {
    tilePixels: 30000,
    exposure: 1.3,
    async build(w) {
      await studio(w, { key: 5, rim: 10, fill: 0.15, keyW: 0.6, keyH: 0.3 });
      const c = makeCipher();
      c.position.y = c.userData.radius + 0.0002;
      c.rotation.y = 0.35;
      w.set.add(c);
    },
    camera(w) {
      w.view({ pos: [0.12, 0.058, 0.115], target: [0.012, 0.033, 0], fov: 32, fStop: 3.5, focus: 0.145 });
    },
  },
  stepHardening: {
    tilePixels: 60000,
    exposure: 1.25,
    async build(w) {
      await studio(w, { key: 5, rim: 10, fill: 0.15, keyW: 0.5, keyH: 0.25, keyZ: -0.15 });
      // A low raking light so the gold traces and the tamper mesh catch it.
      w.area({ width: 0.3, height: 0.08, pos: [-0.45, 0.08, -0.2], target: [0, 0, 0], intensity: 11, color: 0xfff1dc });
      const chip = makeChip();
      chip.rotation.y = -0.35;
      w.set.add(chip);
    },
    camera(w) {
      w.view({ pos: [0.011, 0.031, 0.041], target: [-0.002, 0.0017, -0.001], fov: 36, fStop: 4, focus: 0.05 });
    },
  },
  stepThreat: {
    tex: 2048,
    exposure: 1.25,
    async build(w) {
      await studio(w, { key: 4.5, rim: 9, fill: 0.15 });
      const p = await w.phone({ screen: `${P}/saathifly/phone.webp`, finish: "desert", brightness: 0.85 });
      standPhone(w, p, 0, 0, -0.42, 0.24);
    },
    camera(w) {
      w.view({ pos: [0.05, 0.11, 0.3], target: [0, 0.075, 0], fov: 30, fStop: 3.5, focus: 0.3 });
    },
  },
  statement: {
    tilePixels: 30000,
    exposure: 1.3,
    async build(w) {
      await studio(w, { key: 4, rim: 11, fill: 0.1, keyW: 0.6, keyH: 0.3 });
      const c = makeCipher();
      c.position.y = c.userData.radius + 0.0002;
      c.rotation.y = 1.25;
      w.set.add(c);
    },
    camera(w) {
      w.view({ pos: [0.15, 0.062, 0.12], target: [0.012, 0.033, 0], fov: 34, fStop: 4, focus: 0.18 });
    },
  },
  projHush: {
    tex: 2048,
    exposure: 1.2,
    async build(w) {
      await studio(w, { key: 4, rim: 9 });
      const p = await w.phone({ screen: `${P}/hush/phone.webp`, finish: "black", brightness: 0.9 });
      standPhone(w, p, 0.02, 0.04, -0.3, 0.2);
      const mac = await w.macbook({ screen: `${P}/hush/laptop.webp`, brightness: 0.55 });
      mac.position.set(-0.08, 0, -0.32);
      mac.rotation.y = 0.35;
    },
    camera(w) {
      w.view({ pos: [0.07, 0.1, 0.42], target: [0.0, 0.08, 0], fov: 30, fStop: 2.8, focus: 0.42 });
    },
  },
  projAlivio: {
    tex: 2048,
    exposure: 1.2,
    async build(w) {
      await studio(w, { key: 5, rim: 9 });
      const mac = await w.macbook({ screen: `${P}/alivio/laptop.webp`, brightness: 0.75 });
      mac.rotation.y = 0.5;
    },
    camera(w) {
      w.view({ pos: [-0.2, 0.19, 0.5], target: [0.01, 0.11, 0], fov: 32, fStop: 5.6 });
    },
  },
  projSpatial: {
    exposure: 1.3,
    async build(w) {
      await studio(w, { key: 2.5, rim: 7, fill: 0.08 });
      const T = w.THREE;
      // A tall stack for the portrait frame: one panel up top, two flanking, the small one low and forward.
      const panels = [
        ["panel-2.webp", 0.0, 0.3, -0.05, 0, 0.16],
        ["panel-1.webp", -0.13, 0.16, 0.0, 0.38, 0.13],
        ["panel-3.webp", 0.125, 0.15, 0.0, -0.38, 0.13],
        ["panel-4.webp", 0.0, 0.045, 0.09, 0, 0.07],
      ];
      for (const [file, x, y, z, ry, h] of panels) {
        const map = await w.tex(`${P}/spatialsurge/${file}`);
        const ar = map.image.width / map.image.height;
        const wd = h * ar;
        const g = new T.Group();
        const screen = new T.Mesh(new T.PlaneGeometry(wd, h), new T.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.8, roughness: 0.2 }));
        g.add(screen);
        // The frosted glass plate sits behind the content, like a visionOS window.
        const glass = new T.Mesh(new T.BoxGeometry(wd + 0.014, h + 0.014, 0.003), new T.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.22, thickness: 0.003, ior: 1.45 }));
        glass.position.z = -0.0022;
        g.add(glass);
        g.position.set(x, y, z);
        g.rotation.y = ry;
        w.set.add(g);
      }
    },
    camera(w) {
      w.view({ pos: [0, 0.18, 0.78], target: [0, 0.17, 0], fov: 36, fStop: 8 });
    },
  },
  projSaathi: {
    tex: 2048,
    exposure: 1.2,
    async build(w) {
      await studio(w, { key: 4.5, rim: 9 });
      const a = await w.phone({ screen: `${P}/saathifly/phone.webp`, finish: "natural", brightness: 0.85 });
      standPhone(w, a, -0.045, 0.02, 0.28, 0.2);
      const b = await w.phone({ screen: `${P}/saathifly/phone.webp`, finish: "desert", brightness: 0.85 });
      b.rotation.set(-Math.PI / 2, 0, 0.5);
      b.position.set(0.075, 0.0042, 0.06);
    },
    camera(w) {
      w.view({ pos: [0.02, 0.12, 0.36], target: [0.01, 0.06, 0.02], fov: 32, fStop: 3.5, focus: 0.36 });
    },
  },
  experience: {
    tilePixels: 30000,
    exposure: 1.3,
    async build(w) {
      await studio(w, { key: 3, rim: 10, fill: 0.06, keyW: 0.8, keyH: 0.35 });
      const mac = await w.macbook({ open: 0 });
      mac.rotation.y = 0.25;
      const p = await w.phone({ finish: "black" });
      p.rotation.set(-Math.PI / 2, 0, -0.3);
      p.position.set(0.03, 0.0225, 0.03);
      const c = makeCipher();
      c.position.set(-0.27, c.userData.radius + 0.0002, 0.1);
      c.rotation.y = 0.8;
      w.set.add(c);
    },
    camera(w) {
      w.view({ pos: [-0.05, 0.16, 0.62], target: [-0.06, 0.04, 0.02], fov: 34, fStop: 4.5 });
    },
  },
  panelAvailable: {
    exposure: 1.25,
    async build(w) {
      // The path tracer mis-indexes textures when a scene carries too many: the lineup alone.
      this.rig = await lineup(w, { screen: `${P}/alivio/laptop.webp`, brightness: 0.6 });
    },
    camera(w) {
      w.view({ pos: [0.32, 0.25, 0.92], target: [0, 0.1, 0], fov: 27, fStop: 8 });
    },
  },
  panelSpecs: {
    exposure: 1.35,
    async build(w) {
      await studio(w, { key: 4, rim: 12, fill: 0.15, keyW: 0.65 });
      const mac = await w.macbook({ open: 0 });
      mac.rotation.y = 0.6;
    },
    camera(w) {
      w.view({ pos: [-0.18, 0.25, 0.38], target: [0, 0.015, 0], fov: 32, fStop: 8 });
    },
  },
  projPortfolio: {
    tex: 2048,
    exposure: 1.25,
    async build(w) {
      await studio(w, { key: 4.5, rim: 10, fill: 0.15 });
      const mac = await w.macbook({ screen: `${S}/login.png`, brightness: 0.65 });
      mac.rotation.y = -0.38;
    },
    camera(w) {
      w.view({ pos: [0.17, 0.2, 0.53], target: [0, 0.1, 0], fov: 32, fStop: 6.3 });
    },
  },
  contact: {
    exposure: 1.4,
    async build(w) {
      await studio(w, { key: 1.2, rim: 0, fill: 0.02, keyW: 0.5, keyH: 0.3 });
      // One hard rim from behind right: the lid's edge reads as a single line of light.
      w.area({ width: 0.12, height: 0.6, pos: [0.55, 0.12, -0.55], target: [0, 0.02, 0], intensity: 40, color: 0xe8eeff });
      const mac = await w.macbook({ open: 0 });
      mac.rotation.y = -0.6;
    },
    camera(w) {
      w.view({ pos: [0.18, 0.09, 0.42], target: [0, 0.02, 0], fov: 30, fStop: 3.2, focus: 0.45 });
    },
  },
};
