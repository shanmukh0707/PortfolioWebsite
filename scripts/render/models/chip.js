// A secure element on a matte-black board (metres): gold ENIG traces and pads, a serpentine tamper mesh round the
// chip, vias, white silkscreen, a laser-marked package, passives and a crystal can. Board art is drawn on canvases:
// colour, metalness, roughness and a height-derived normal map.
import * as THREE from "three";

const BOARD = { w: 0.072, h: 0.048, t: 0.0016 };
const PX = 4096 / BOARD.w; // texels per metre across the board

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function boardArt() {
  const W = 4096;
  const H = Math.round(W * (BOARD.h / BOARD.w));
  const col = canvas(W, H), met = canvas(W, H), rgh = canvas(W, H), hgt = canvas(W, H);
  const C = col.getContext("2d"), M = met.getContext("2d"), R = rgh.getContext("2d"), G = hgt.getContext("2d");
  C.fillStyle = "#0b0d0c"; C.fillRect(0, 0, W, H);
  M.fillStyle = "#000"; M.fillRect(0, 0, W, H);
  R.fillStyle = "#8c8c8c"; R.fillRect(0, 0, W, H);
  G.fillStyle = "#000"; G.fillRect(0, 0, W, H);
  // Soft solder-mask variation.
  for (let i = 0; i < 900; i++) {
    C.fillStyle = `rgba(255,255,255,${Math.random() * 0.012})`;
    const r = 20 + Math.random() * 120;
    C.beginPath(); C.arc(Math.random() * W, Math.random() * H, r, 0, 7); C.fill();
  }
  const gold = (draw) => {
    C.strokeStyle = C.fillStyle = "#c9a04a";
    M.strokeStyle = M.fillStyle = "#fff";
    R.strokeStyle = R.fillStyle = "#3a3a3a";
    G.strokeStyle = G.fillStyle = "#9a9a9a";
    for (const g of [C, M, R, G]) draw(g);
  };
  const cx = W * 0.47, cy = H * 0.5, chip = 0.011 * PX;
  // Tamper mesh: two interleaved serpentines framing the chip.
  gold((g) => {
    g.lineWidth = 7;
    for (let k = 0; k < 2; k++) {
      const inset = chip * 0.9 + k * 22;
      g.beginPath();
      const x0 = cx - inset, y0 = cy - inset, side = inset * 2;
      for (let s = 0; s <= side; s += 44) {
        g.moveTo(x0 + s, y0); g.lineTo(x0 + s, y0 - 70);
        g.moveTo(x0 + s, y0 + side); g.lineTo(x0 + s, y0 + side + 70);
        g.moveTo(x0, y0 + s); g.lineTo(x0 - 70, y0 + s);
        g.moveTo(x0 + side, y0 + s); g.lineTo(x0 + side + 70, y0 + s);
      }
      g.stroke();
    }
  });
  // Fan-out traces with 45° bends to the board edges and to the passives.
  const rand = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  gold((g) => {
    g.lineWidth = 9;
    g.lineCap = "round";
    g.lineJoin = "round";
    for (let i = 0; i < 46; i++) {
      const side = i % 4;
      const t = (Math.floor(i / 4) + 0.5) / 12;
      let x = cx, y = cy, dx = 0, dy = 0;
      if (side === 0) { x = cx - chip * 1.25; y = cy - chip + 2 * chip * t; dx = -1; }
      if (side === 1) { x = cx + chip * 1.25; y = cy - chip + 2 * chip * t; dx = 1; }
      if (side === 2) { y = cy - chip * 1.25; x = cx - chip + 2 * chip * t; dy = -1; }
      if (side === 3) { y = cy + chip * 1.25; x = cx - chip + 2 * chip * t; dy = 1; }
      g.beginPath(); g.moveTo(x, y);
      const run1 = 120 + rand() * 260;
      x += dx * run1; y += dy * run1; g.lineTo(x, y);
      const bend = (rand() > 0.5 ? 1 : -1) * (80 + rand() * 200);
      x += dx * bend * 0 + (dy ? bend : 0) * 0.7 + dx * Math.abs(bend) * 0.7; y += dy * Math.abs(bend) * 0.7 + (dx ? bend : 0) * 0.7; g.lineTo(x, y);
      const run2 = 300 + rand() * 900;
      x += dx * run2; y += dy * run2; g.lineTo(x, y);
      g.stroke();
      // a via at the end
      g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill();
    }
    // Edge-connector fingers along the bottom.
    for (let i = 0; i < 26; i++) g.fillRect(W * 0.12 + i * 120, H - 150, 64, 150);
    // Pads under the passives and the crystal.
    for (let i = 0; i < 9; i++) { g.fillRect(W * 0.78, H * 0.16 + i * 260, 54, 60); g.fillRect(W * 0.78 + 150, H * 0.16 + i * 260, 54, 60); }
    g.fillRect(W * 0.16, H * 0.18, 300, 90); g.fillRect(W * 0.16, H * 0.18 + 380, 300, 90);
  });
  // Drilled vias (dark holes with gold rings).
  for (let i = 0; i < 160; i++) {
    const x = rand() * W, y = rand() * H * 0.85;
    if (Math.abs(x - cx) < chip * 1.6 && Math.abs(y - cy) < chip * 1.6) continue;
    gold((g) => { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); });
    for (const [g, v] of [[C, "#050505"], [M, "#000"], [R, "#d0d0d0"], [G, "#000"]]) { g.fillStyle = v; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  }
  // Silkscreen.
  C.fillStyle = "#e9e6dc";
  R.fillStyle = "#bdbdbd";
  G.fillStyle = "#444";
  for (const g of [C, R, G]) {
    g.font = "600 64px Helvetica, Arial, sans-serif";
    g.fillText("U1", cx - chip * 1.2, cy - chip * 1.55);
    g.fillText("SE-1  REV 2.6", W * 0.06, H * 0.1);
    g.fillText("Y1", W * 0.16, H * 0.15);
    for (let i = 0; i < 9; i++) g.fillText((i % 2 ? "C" : "R") + (i + 3), W * 0.78 + 230, H * 0.16 + i * 260 + 52);
    g.strokeStyle = g.fillStyle;
    g.lineWidth = 6;
    g.strokeRect(cx - chip * 1.15, cy - chip * 1.15, chip * 2.3, chip * 2.3);
    g.beginPath(); g.arc(cx - chip * 1.3, cy - chip * 1.3, 14, 0, 7); g.fill();
    g.font = "500 44px Helvetica, Arial, sans-serif";
    g.fillText("TAMPER MESH ACTIVE", cx - chip * 1.0, cy + chip * 1.9);
  }
  // Height → normal.
  const hd = G.getImageData(0, 0, W, H).data;
  const nd = new ImageData(W, H);
  const at = (x, y) => hd[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * 1.6, dy = (at(x, y - 1) - at(x, y + 1)) * 1.6, l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4;
    nd.data[o] = (dx / l * 0.5 + 0.5) * 255; nd.data[o + 1] = (-dy / l * 0.5 + 0.5) * 255; nd.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; nd.data[o + 3] = 255;
  }
  const nrm = canvas(W, H);
  nrm.getContext("2d").putImageData(nd, 0, 0);
  const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; return t; };
  return { map: tex(col, true), metalnessMap: tex(met, false), roughnessMap: tex(rgh, false), normalMap: tex(nrm, false) };
}

function packageTop() {
  const c = canvas(1024, 1024), g = c.getContext("2d");
  g.fillStyle = "#151617"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2); }
  g.fillStyle = "#6d6e70";
  g.font = "600 92px Helvetica, Arial, sans-serif";
  g.fillText("SC-SE26", 120, 330);
  g.font = "500 58px Helvetica, Arial, sans-serif";
  g.fillText("SECURE ELEMENT", 120, 450);
  g.fillText("AES-256 · P-256", 120, 540);
  g.fillText("2643  GA  0A7", 120, 630);
  g.beginPath(); g.arc(140, 800, 34, 0, 7); g.fillStyle = "#0d0d0e"; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}

export function makeChip() {
  const g = new THREE.Group();
  g.name = "Chip";
  const art = boardArt();
  // Textured faces live on their own planes: this path tracer drops maps on multi-material boxes.
  const board = new THREE.Mesh(new THREE.BoxGeometry(BOARD.w, BOARD.t, BOARD.h), new THREE.MeshPhysicalMaterial({ color: 0x14140f, roughness: 0.7 }));
  board.position.y = BOARD.t / 2;
  g.add(board);
  const topGeo = new THREE.PlaneGeometry(BOARD.w, BOARD.h);
  topGeo.computeTangents();
  const top = new THREE.Mesh(topGeo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, ...art, metalness: 1, roughness: 1, normalScale: new THREE.Vector2(0.8, 0.8) }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = BOARD.t + 0.00002;
  g.add(top);
  // The package: chamfered black epoxy with a laser-marked top and exposed leads.
  const s = 0.0102;
  const pkg = new THREE.Mesh(new THREE.BoxGeometry(s, 0.0011, s), new THREE.MeshPhysicalMaterial({ color: 0x141516, roughness: 0.55 }));
  const cx = -BOARD.w / 2 + BOARD.w * 0.47;
  pkg.position.set(cx, BOARD.t + 0.00055, 0);
  g.add(pkg);
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.98, s * 0.98), new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: packageTop(), roughness: 0.62 }));
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(cx, BOARD.t + 0.00111, 0);
  g.add(mark);
  const lead = new THREE.MeshPhysicalMaterial({ color: 0xd7d9dc, metalness: 1, roughness: 0.25 });
  for (let i = 0; i < 16; i++) {
    const o = -s / 2 + (i + 0.5) * (s / 16);
    for (const [x, z, rx] of [[o, s / 2 + 0.0003, 0], [o, -s / 2 - 0.0003, 0], [s / 2 + 0.0003, o, 1], [-s / 2 - 0.0003, o, 1]]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(rx ? 0.0007 : 0.00022, 0.00018, rx ? 0.00022 : 0.0007), lead);
      l.position.set(cx + x, BOARD.t + 0.0001, z);
      g.add(l);
    }
  }
  // Passives: tiny ceramic bodies with tinned ends.
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0x6b5a45, roughness: 0.5 });
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0c, roughness: 0.4 });
  const tin = new THREE.MeshPhysicalMaterial({ color: 0xc8cbd0, metalness: 1, roughness: 0.3 });
  for (let i = 0; i < 9; i++) {
    const x = -BOARD.w / 2 + BOARD.w * 0.78 + 0.0012;
    const z = -BOARD.h / 2 + BOARD.h * 0.16 + i * 260 / PX + 0.0004;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.00055, 0.0008), i % 2 ? ceramic : black);
    body.position.set(x + 0.0008, BOARD.t + 0.00028, z);
    g.add(body);
    for (const e of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.0003, 0.0006, 0.00085), tin);
      cap.position.set(x + 0.0008 + e * 0.00075, BOARD.t + 0.0003, z);
      g.add(cap);
    }
  }
  // Crystal can.
  const can = new THREE.Mesh(new THREE.CapsuleGeometry(0.0016, 0.0048, 8, 24), new THREE.MeshPhysicalMaterial({ color: 0xe1e3e6, metalness: 1, roughness: 0.18 }));
  can.rotation.z = Math.PI / 2;
  can.scale.set(1, 1, 0.55);
  can.position.set(-BOARD.w / 2 + BOARD.w * 0.16 + 0.0037, BOARD.t + 0.0009, -BOARD.h / 2 + BOARD.h * 0.18 + 0.0045);
  g.add(can);
  g.userData.chipX = cx;
  return g;
}
