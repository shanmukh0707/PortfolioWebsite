// A Jefferson disk cipher (metres): gunmetal disks with engraved, bright-cut letters around each rim, brass spacer
// rings, a steel axle and hex nuts. One atlas canvas carries every disk's alphabet (colour, roughness, height).
import * as THREE from "three";

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function shuffled(seed) {
  let s = seed >>> 0;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const a = ABC.split("");
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Height (letters high), roughness and colour atlases, one band per disk, plus a normal map from the height. */
function atlas(disks, { width = 4096, band = 96, row = null } = {}) {
  const h = band * disks;
  const height = document.createElement("canvas");
  height.width = width;
  height.height = h;
  const g = height.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, width, h);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `600 ${Math.round(band * 0.8)}px "Times New Roman", serif`;
  for (let d = 0; d < disks; d++) {
    const letters = shuffled(9301 + d * 49297);
    // Optionally line one row up across the disks (the "message" row).
    if (row) {
      const want = row[d % row.length];
      const i = letters.indexOf(want);
      [letters[0], letters[i]] = [letters[i], letters[0]];
    }
    for (let k = 0; k < 26; k++) {
      const x = ((k + 0.5) / 26) * width;
      g.save();
      g.translate(x, d * band + band / 2);
      // Letters stand along the circumference (upright as the disk faces you, axle level).
      g.rotate(-Math.PI / 2);
      g.fillText(letters[k], 0, 2);
      g.restore();
    }
    // Fine knurl lines at both edges of the band.
    g.fillStyle = "rgba(255,255,255,0.35)";
    for (let x = 0; x < width; x += 6) {
      g.fillRect(x, d * band + 2, 2, 5);
      g.fillRect(x, d * band + band - 7, 2, 5);
    }
    g.fillStyle = "#fff";
  }
  const img = g.getImageData(0, 0, width, h).data;
  const nrm = new ImageData(width, h);
  const at = (x, y) => img[(Math.min(h - 1, Math.max(0, y)) * width + ((x + width) % width)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * 2.2;
      const dy = (at(x, y - 1) - at(x, y + 1)) * 2.2;
      const l = Math.hypot(dx, dy, 1);
      const o = (y * width + x) * 4;
      // Engraved: letters sit below the surface, so invert the slope.
      nrm.data[o] = ((-dx / l) * 0.5 + 0.5) * 255;
      nrm.data[o + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      nrm.data[o + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      nrm.data[o + 3] = 255;
    }
  }
  const normal = document.createElement("canvas");
  normal.width = width;
  normal.height = h;
  normal.getContext("2d").putImageData(nrm, 0, 0);
  const color = document.createElement("canvas");
  color.width = width;
  color.height = h;
  const c = color.getContext("2d");
  c.fillStyle = "#2b2c2f";
  c.fillRect(0, 0, width, h);
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = 0.75;
  c.drawImage(height, 0, 0);
  const rough = document.createElement("canvas");
  rough.width = width;
  rough.height = h;
  const r = rough.getContext("2d");
  r.fillStyle = "#7a7a7a";
  r.fillRect(0, 0, width, h);
  r.globalCompositeOperation = "difference";
  r.globalAlpha = 0.5;
  r.drawImage(height, 0, 0);
  const tex = (cv, srgb) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 16;
    return t;
  };
  return { map: tex(color, true), roughnessMap: tex(rough, false), normalMap: tex(normal, false) };
}

export function makeCipher({ disks = 22, radius = 0.033, thick = 0.0056, row = "SECUREBYDESIGN" } = {}) {
  const g = new THREE.Group();
  g.name = "Cipher";
  const maps = atlas(disks, { row });
  // Letters read through colour and roughness; a generated normal map made this path tracer drop frames.
  const rim = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: maps.map, roughnessMap: maps.roughnessMap, metalness: 1, roughness: 1 });
  const face = new THREE.MeshPhysicalMaterial({ color: 0x3a3b3f, metalness: 1, roughness: 0.28 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc9a25a, metalness: 1, roughness: 0.22 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd8dade, metalness: 1, roughness: 0.16 });
  const gap = 0.0011;
  const length = disks * thick + (disks - 1) * gap;
  for (let d = 0; d < disks; d++) {
    const geo = new THREE.CylinderGeometry(radius, radius, thick, 160, 1, false);
    // Side UVs: u around, v across; squeeze v into this disk's band of the atlas.
    const uv = geo.attributes.uv;
    const sideCount = (160 + 1) * 2;
    for (let i = 0; i < sideCount; i++) uv.setY(i, 1 - (d + (1 - uv.getY(i))) / disks);
    uv.needsUpdate = true;
    const disk = new THREE.Mesh(geo, [rim, face, face]);
    disk.rotation.z = Math.PI / 2;
    disk.position.x = -length / 2 + thick / 2 + d * (thick + gap);
    // Each disk turned a little, as if mid-alignment.
    disk.rotation.x = ((d * 7919) % 26) * 0.004;
    g.add(disk);
    // Chamfer ring on each face edge (a slightly smaller bright-cut lip).
    const lip = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.0004, 0.00045, 8, 160), steel);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = disk.position.x - thick / 2;
    g.add(lip);
    const lip2 = lip.clone();
    lip2.position.x = disk.position.x + thick / 2;
    g.add(lip2);
    if (d < disks - 1) {
      const spacer = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, gap, 64), brass);
      spacer.rotation.z = Math.PI / 2;
      spacer.position.x = disk.position.x + thick / 2 + gap / 2;
      g.add(spacer);
    }
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, length + 0.036, 48), steel);
  axle.rotation.z = Math.PI / 2;
  g.add(axle);
  for (const side of [-1, 1]) {
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 6), steel);
    nut.rotation.z = Math.PI / 2;
    nut.position.x = side * (length / 2 + 0.0055);
    g.add(nut);
    const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.0012, 64), brass);
    washer.rotation.z = Math.PI / 2;
    washer.position.x = side * (length / 2 + 0.0018);
    g.add(washer);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), steel);
    cap.rotation.z = -side * Math.PI / 2;
    cap.position.x = side * (length / 2 + 0.0175);
    g.add(cap);
  }
  g.userData.length = length;
  g.userData.radius = radius;
  return g;
}
