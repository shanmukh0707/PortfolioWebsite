import path from "node:path";
import assert from "node:assert/strict";
import sharp from "./render/node_modules/sharp/dist/index.cjs";
import { STILLS, STILL_WIDTHS, FILM } from "../src/components/forge/studio.ts";

let count = 0;
for (const [name, asset] of Object.entries(STILLS)) {
  for (const width of STILL_WIDTHS[asset.shape]) {
    for (const extension of ["avif", "webp"]) {
      const file = path.join("public/studio", `${name}-${width}.${extension}`);
      const metadata = await sharp(file).metadata();
      assert.equal(metadata.width, width, `${file}: actual width must match the responsive descriptor`);
      count++;
    }
  }
}
for (const film of [FILM.desktop, FILM.mobile]) {
  const file = path.join("public", film.dir, "f000.webp");
  const metadata = await sharp(file).metadata();
  assert.equal(metadata.width, film.w);
  assert.equal(metadata.height, film.h);
  count++;
}
console.log(`PASS: ${count} studio assets have accurate native delivery dimensions.`);
