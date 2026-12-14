// The standalone Atlas preview carries its own Three.js files and MIT notice.
// Recheck these values against the reviewed source when updating that bundle.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const folder = new URL("../public/atlas/walk-preview/vendor/", import.meta.url);
const pinned = {
  "BufferGeometryUtils.js": "3de832095679e56578beddf70f3e90846a47ec8a886fa8eb21c973cdaef88922",
  "GLTFLoader.js": "458b025b12213713958b07012b48aa5e84aebb562c92cfe53ea82d41bda2fd42",
  "three.module.js": "ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb",
  "THREE-LICENSE.txt": "4c40a1ef62450b857c3b2aaf294936304cd552d965fbcd9d32d4c5bcf4ba4454",
};

for (const [file, expected] of Object.entries(pinned)) {
  const source = (await readFile(new URL(file, folder), "utf8")).replaceAll("\r\n", "\n");
  if (createHash("sha256").update(source).digest("hex") !== expected) {
    throw new Error("Atlas vendor file changed. Review " + file + " and its license before updating the pin.");
  }
  if (file.endsWith(".js")) {
    execFileSync(process.execPath, ["--check", "--input-type=module"], { input: source });
  }
}
console.log("Atlas preview modules and license verified.");
