"""Writes public/ink/edge.svg: a torn ink edge (filled below, ragged on top, a few splashes), used as a CSS mask so a
colour floods over the section before it. Deterministic (seeded), so re-running gives the same file."""
import math, random

random.seed(29)
W, H, BASE = 1600, 240, 150
phases = [random.random() * 6.283 for _ in range(6)]
freqs = [2, 5, 9, 17, 31, 57]
amps = [26, 14, 9, 6, 3.5, 2]

def edge(x):
    t = x / W
    y = BASE + sum(a * math.sin(6.283 * f * t + p) for a, f, p in zip(amps, freqs, phases))
    return y

pts = [(x, edge(x)) for x in range(0, W + 8, 8)]
# A few tongues of ink reaching up past the edge.
for _ in range(9):
    cx = random.uniform(60, W - 60)
    w = random.uniform(16, 46)
    h = random.uniform(30, 80)
    pts = [(x, y - h * math.exp(-((x - cx) / w) ** 2)) for x, y in pts]

d = f"M0 {H} L0 {pts[0][1]:.1f} " + " ".join(f"L{x} {y:.1f}" for x, y in pts) + f" L{W} {H} Z"
splash = []
for _ in range(26):
    x = random.uniform(10, W - 10)
    y = edge(x) - random.uniform(10, 95)
    r = random.uniform(1.5, 7.5)
    splash.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/>')
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="none"><path d="{d}"/>{"".join(splash)}</svg>\n'
open("public/ink/edge.svg", "w").write(svg)
print(len(svg), "bytes")
