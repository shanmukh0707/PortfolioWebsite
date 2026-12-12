"""Generates public/ink/brush.svg (seeded, so re-running gives the same file): a dry-brush sweep used as the mask that
frames each project's capture in the work scenes."""
import math, random

def noise(seed, n=5):
    r = random.Random(seed)
    ph = [r.random() * 6.283 for _ in range(n)]
    fr = [2, 3, 5, 8, 13][:n]
    am = [1, 0.6, 0.35, 0.2, 0.12][:n]
    return lambda t: sum(a * math.sin(6.283 * f * t + p) for a, f, p in zip(am, fr, ph)) / 2.27

def fmt(pts):
    return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + " Z"

# ---------- the dry-brush sweep mask (viewBox 1600 × 1000) ----------
rb = random.Random(23)
top, bot = noise(31), noise(37)
W, H = 1600, 1000
pts = []
for x in range(60, W - 40, 10):
    t = x / W
    y = 64 + 26 * top(t) + (rb.random() * 10 if rb.random() < 0.3 else 0)
    pts.append((x, y))
# Right end: frayed, bristles reaching out.
for k in range(14):
    y = 70 + k * (H - 140) / 13
    x = W - 30 - rb.uniform(0, 120) - (60 if k % 3 == 0 else 0)
    pts.append((x, y))
for x in range(W - 60, 40, -10):
    t = x / W
    y = H - 64 + 26 * bot(t) - (rb.random() * 10 if rb.random() < 0.3 else 0)
    pts.append((x, y))
# Left end: the loaded start, rounder, a few tongues.
for k in range(12):
    y = H - 80 - k * (H - 160) / 11
    x = 30 + rb.uniform(0, 50) + 26 * math.sin(k * 1.3)
    pts.append((x, y))
holes = []
for _ in range(26):
    x0 = rb.uniform(1150, 1560)
    y = rb.uniform(90, H - 90)
    holes.append(f'<path d="M{x0:.0f} {y:.0f}h{rb.uniform(60, 240):.0f}" stroke-width="{rb.uniform(2, 7):.1f}"/>')
for _ in range(8):
    x0 = rb.uniform(20, 160)
    y = rb.uniform(90, H - 90)
    holes.append(f'<path d="M{x0:.0f} {y:.0f}h{rb.uniform(30, 90):.0f}" stroke-width="{rb.uniform(2, 5):.1f}"/>')
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="none">'
    f'<defs><mask id="d"><rect width="{W}" height="{H}" fill="#fff"/><g stroke="#000" stroke-linecap="round">{"".join(holes)}</g></mask></defs>'
    f'<path d="{fmt(pts)}" mask="url(#d)"/></svg>\n'
)
open("public/ink/brush.svg", "w").write(svg)
print("brush", len(svg))
