import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// Blender emits a GLB 2.0 JSON chunk followed by one embedded BIN chunk.
// Only split this exact layout. In particular, never discard an extra chunk.
function readGlb(file) {
  const bytes = fs.readFileSync(file);
  const word = (offset) => bytes.readUInt32LE(offset);
  const invalid = () => { throw new Error(`Expected a single-buffer Blender GLB: ${file}`); };
  if (bytes.length < 28 || word(0) !== 0x46546c67 || word(4) !== 2 ||
      word(8) !== bytes.length || word(16) !== 0x4e4f534a) invalid();
  const end = 20 + word(12);
  if (end % 4 || end + 8 > bytes.length || word(end + 4) !== 0x004e4942 ||
      end + 8 + word(end) !== bytes.length) invalid();
  const json = JSON.parse(bytes.toString("utf8", 20, end));
  const bin = bytes.subarray(end + 8);
  if (json.buffers?.length !== 1 || json.buffers[0].uri !== undefined ||
      json.buffers[0].byteLength !== bin.length || !bin.length || bin.length % 4) invalid();
  return { json, bin };
}

function writeGlb(file, json, bin) {
  const text = Buffer.from(JSON.stringify(json));
  const padding = Buffer.alloc((4 - text.length % 4) % 4, 0x20);
  const header = Buffer.alloc(20);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + text.length + padding.length + bin.length, 8);
  header.writeUInt32LE(text.length + padding.length, 12);
  header.write("JSON", 16);
  const chunk = Buffer.alloc(8);
  chunk.writeUInt32LE(bin.length);
  chunk.write("BIN", 4);
  fs.writeFileSync(file, Buffer.concat([header, text, padding, chunk, bin]));
}

/** Stage a validated publication in an empty directory. Keep the authoring
 * GLBs standalone, and keep all animation data bit-for-bit unchanged. */
export function packWebAssets(bundle, dest) {
  const { manifest, assets } = bundle;
  const files = new Map(assets.map((asset) => [asset.relativePath, asset.localPath]));
  const { bin: body } = readGlb(files.get(manifest.base_figure));
  const hash = createHash("sha256").update(body).digest("hex");
  const filename = `geometry-${hash}.bin`;
  const shared_geometry = `motions/${filename}`;
  fs.mkdirSync(path.join(dest, "motions"));
  fs.writeFileSync(path.join(dest, shared_geometry), body);
  const posters = [...files.keys()].filter((rel) => rel.startsWith("posters/"));
  for (const rel of [manifest.base_figure, manifest.muscle_mask ?? "muscle-mask.png", ...posters]) {
    fs.mkdirSync(path.dirname(path.join(dest, rel)), { recursive: true });
    fs.copyFileSync(files.get(rel), path.join(dest, rel));
  }
  for (const { glb } of manifest.motions) {
    const { json, bin } = readGlb(files.get(glb));
    if (path.posix.dirname(glb) !== "motions" || bin.length <= body.length ||
        !bin.subarray(0, body.length).equals(body)) {
      throw new Error(`Cannot share base geometry for ${glb}`);
    }
    // GLB buffer zero remains the embedded animation. All accessor indices,
    // including sparse morph targets and inverse bind matrices, stay intact.
    for (const view of json.bufferViews) {
      const start = view.byteOffset ?? 0;
      const end = start + view.byteLength;
      if (view.buffer !== 0 || !Number.isInteger(start) || start < 0 ||
          !Number.isInteger(view.byteLength) || view.byteLength <= 0 || end > bin.length ||
          (start < body.length && end > body.length)) {
        throw new Error(`Cannot split buffer view in ${glb}`);
      }
      if (end <= body.length) view.buffer = 1;
      else view.byteOffset = start - body.length;
    }
    json.buffers[0].byteLength -= body.length;
    json.buffers.push({ uri: filename, byteLength: body.length });
    writeGlb(path.join(dest, glb), json, bin.subarray(body.length));
  }
  fs.writeFileSync(path.join(dest, "motions/manifest.json"), JSON.stringify({ ...manifest, shared_geometry }));
}
