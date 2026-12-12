/**
 * The SC monogram as pen strokes: an S and a C, then a red underline flourish. Drawn with stroke-dashoffset (each
 * path has pathLength 1), so a loader can draw it to any progress.
 */
export const MONO_INK = "M80 26C70 13 41 10 30 23 18 37 33 50 53 58 75 67 84 81 72 97 60 112 28 111 17 96M186 33C176 18 150 12 131 23 107 37 104 80 124 100 141 116 171 112 186 95";
export const MONO_RULE = "M14 121C70 113 132 112 190 119";

export function Monogram({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 132" className={`mono ${className}`} aria-hidden="true" focusable="false">
      <path className="mono-ink" d={MONO_INK} pathLength={1} />
      <path className="mono-rule" d={MONO_RULE} pathLength={1} />
    </svg>
  );
}
