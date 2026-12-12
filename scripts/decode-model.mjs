/**
 * Regenerates public/models/macbook-rigged.decoded.glb from public/models/macbook-rigged.glb.
 *
 * Why: the package's GLB is meshopt-compressed, and the meshopt decoder compiles WebAssembly.
 * The site's CSP has no 'wasm-unsafe-eval', so the browser would refuse it. This removes only the
 * meshopt layer; node names, the LidPivot rig extras, quantization and WebP textures are untouched.
 *
 * One-off tooling, deliberately not in package.json:
 *   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 meshoptimizer@0.22
 *   node scripts/decode-model.mjs
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";

const SRC = "public/models/macbook-rigged.glb";
const OUT = "public/models/macbook-rigged.decoded.glb";

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(SRC);
doc
  .getRoot()
  .listExtensionsUsed()
  .filter((e) => e.extensionName === EXTMeshoptCompression.EXTENSION_NAME)
  .forEach((e) => e.dispose());
await io.write(OUT, doc);

const check = await io.read(OUT);
const names = check.getRoot().listNodes().map((n) => n.getName());
for (const required of ["Base", "Lid", "Screen", "LidHolder", "LidPivot"]) {
  if (!names.includes(required)) throw new Error(`Rig node "${required}" missing from ${OUT}`);
}
console.log(`Wrote ${OUT}. Extensions: ${check.getRoot().listExtensionsUsed().map((e) => e.extensionName).join(", ")}`);
