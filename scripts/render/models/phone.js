// A detailed procedural phone (metres): titanium frame with bevels and antenna bands, glass front with a
// rounded display and island, frosted back, a raised camera plateau with three lenses, flash and sensor,
// side buttons, speaker holes and a USB-C port. Screen content is an emissive map on the display.
import * as THREE from "three";

export const PHONE = { w: 0.0715, h: 0.1476, d: 0.00825, r: 0.0105 };

function rounded(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI, false);
  return s;
}

/** A flat rounded rectangle whose UVs span 0..1 across its own bounds (so a screen image fills it). */
function roundedPlane(w, h, r, seg = 24) {
  const g = new THREE.ShapeGeometry(rounded(w, h, r), seg);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  uv.needsUpdate = true;
  return g;
}

function slab(w, h, r, depth, bevel, seg = 24) {
  const g = new THREE.ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, Math.max(0.0005, r - bevel)), {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: seg,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  g.computeVertexNormals();
  return g;
}

export function makePhone({ screen = null, finish = "black", brightness = 1.4 } = {}) {
  const { w, h, d, r } = PHONE;
  const g = new THREE.Group();
  g.name = "Phone";

  const titanium = new THREE.MeshPhysicalMaterial({
    color: finish === "natural" ? 0x9a978f : finish === "desert" ? 0xb3a08a : 0x3c3c3f,
    metalness: 1,
    roughness: 0.3,
  });
  const bandMat = new THREE.MeshPhysicalMaterial({ color: 0x1a1a1c, roughness: 0.6, metalness: 0 });
  const blackGlass = new THREE.MeshPhysicalMaterial({ color: 0x020203, roughness: 0.03, metalness: 0 });
  const backGlass = new THREE.MeshPhysicalMaterial({
    color: finish === "natural" ? 0x8e8b85 : finish === "desert" ? 0xa89683 : 0x2a2a2d,
    roughness: 0.36,
    metalness: 0,
  });

  // Frame: one bevelled slab; the glass sits proud of it front and back.
  const frame = new THREE.Mesh(slab(w, h, r, d, 0.0011), titanium);
  g.add(frame);

  // Antenna bands: thin dark strips across the frame near each corner.
  const bandGeo = new THREE.BoxGeometry(0.0009, 0.0011, d * 0.86);
  for (const [x, y, rot] of [
    [-w / 2 + 0.0002, h / 2 - 0.022, 0], [w / 2 - 0.0002, h / 2 - 0.022, 0],
    [-w / 2 + 0.0002, -h / 2 + 0.022, 0], [w / 2 - 0.0002, -h / 2 + 0.022, 0],
    [-w / 2 + 0.019, h / 2 - 0.0002, Math.PI / 2], [w / 2 - 0.019, -h / 2 + 0.0002, Math.PI / 2],
  ]) {
    const b = new THREE.Mesh(bandGeo, bandMat);
    b.position.set(x, y, 0);
    b.rotation.z = rot;
    g.add(b);
  }

  // Front: black glass with the display inset under it, and the island.
  const front = new THREE.Mesh(roundedPlane(w - 0.0016, h - 0.0016, r - 0.0008), blackGlass);
  front.position.z = d / 2 + 0.00005;
  g.add(front);
  const displayMat = new THREE.MeshPhysicalMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: screen,
    emissiveIntensity: screen ? brightness : 0,
    roughness: 0.04,
  });
  const display = new THREE.Mesh(roundedPlane(w - 0.0046, h - 0.0046, r - 0.0023), displayMat);
  display.name = "Display";
  display.position.z = d / 2 + 0.00009;
  g.add(display);
  const island = new THREE.Mesh(roundedPlane(0.0126, 0.0037, 0.00185), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.15 }));
  island.position.set(0, h / 2 - 0.0064, d / 2 + 0.00012);
  g.add(island);

  // Back: frosted glass.
  const back = new THREE.Mesh(roundedPlane(w - 0.0016, h - 0.0016, r - 0.0008), backGlass);
  back.position.z = -d / 2 - 0.00005;
  back.rotation.y = Math.PI;
  g.add(back);

  // Camera plateau, top left of the back (seen from behind it's the top right).
  const plateau = new THREE.Mesh(slab(0.0322, 0.0322, 0.0078, 0.0014, 0.00045), new THREE.MeshPhysicalMaterial({ color: backGlass.color, roughness: 0.06 }));
  const px = w / 2 - 0.0036 - 0.0161;
  const py = h / 2 - 0.0036 - 0.0161;
  plateau.position.set(px, py, -d / 2 - 0.0007);
  g.add(plateau);
  const ringGeo = new THREE.CylinderGeometry(0.0059, 0.0061, 0.0019, 48);
  const capGeo = new THREE.CylinderGeometry(0.0051, 0.0051, 0.0002, 48);
  const eyeGeo = new THREE.CylinderGeometry(0.0029, 0.0029, 0.0001, 32);
  const lensGlass = new THREE.MeshPhysicalMaterial({ color: 0x050608, roughness: 0.02, metalness: 0.2 });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1020, roughness: 0.05, metalness: 0.6, iridescence: 1, iridescenceIOR: 1.6 });
  for (const [lx, ly] of [[0.0078, 0.0078], [0.0078, -0.0078], [-0.0075, 0]]) {
    const lens = new THREE.Group();
    const ring = new THREE.Mesh(ringGeo, titanium);
    ring.rotation.x = Math.PI / 2;
    lens.add(ring);
    const cap = new THREE.Mesh(capGeo, lensGlass);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = -0.00098;
    lens.add(cap);
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.rotation.x = Math.PI / 2;
    eye.position.z = -0.00104;
    lens.add(eye);
    lens.position.set(px - lx, py + ly, -d / 2 - 0.0016);
    g.add(lens);
  }
  const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.0019, 0.0019, 0.0002, 32), new THREE.MeshPhysicalMaterial({ color: 0xe9e2cc, roughness: 0.35 }));
  flash.rotation.x = Math.PI / 2;
  flash.position.set(px + 0.0077, py + 0.0098, -d / 2 - 0.0015);
  g.add(flash);
  const sensor = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.0002, 32), lensGlass);
  sensor.rotation.x = Math.PI / 2;
  sensor.position.set(px + 0.0077, py - 0.0098, -d / 2 - 0.0015);
  g.add(sensor);

  // Side buttons (capsules standing proud of the frame).
  const btn = (len, x, y) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.0011, len, 6, 16), titanium);
    m.scale.set(0.55, 1, 1);
    m.position.set(x, y, 0);
    g.add(m);
  };
  btn(0.0052, -w / 2 - 0.0002, h / 2 - 0.0255);
  btn(0.0098, -w / 2 - 0.0002, h / 2 - 0.0405);
  btn(0.0098, -w / 2 - 0.0002, h / 2 - 0.0545);
  btn(0.0158, w / 2 + 0.0002, h / 2 - 0.047);

  // Bottom edge: USB-C port and speaker holes.
  const port = new THREE.Mesh(new THREE.CapsuleGeometry(0.0011, 0.0062, 6, 16), new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.8 }));
  port.rotation.z = Math.PI / 2;
  port.scale.set(1, 1, 0.3);
  port.position.set(0, -h / 2 - 0.00005, 0);
  g.add(port);
  const holeGeo = new THREE.CylinderGeometry(0.00042, 0.00042, 0.0003, 12);
  const holeMat = new THREE.MeshPhysicalMaterial({ color: 0x030303, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    for (const side of [-1, 1]) {
      const hole = new THREE.Mesh(holeGeo, holeMat);
      hole.position.set(side * (0.0085 + i * 0.0016), -h / 2 - 0.0001, 0);
      g.add(hole);
    }
  }
  return g;
}
