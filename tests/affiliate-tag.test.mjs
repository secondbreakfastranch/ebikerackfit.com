import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AMAZON_TAG } from "../src/fitment.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, acc);
    else acc.push(path);
  }
  return acc;
}

describe("built affiliate tag", () => {
  it("rebuilds the site and leaves no smartdeskdojo-20 on any built page", () => {
    const build = spawnSync(process.execPath, [join(root, "src/build.mjs")], {
      cwd: root,
      encoding: "utf8",
    });
    assert.equal(build.status, 0, build.stderr || build.stdout);

    const files = walk(dist);
    assert.ok(files.length > 0, "dist/ is empty");
    const leftovers = [];
    let taggedLinks = 0;
    const pages = files.filter((file) => file.endsWith(".html"));
    assert.ok(pages.length > 0, "no built HTML pages");

    for (const file of files) {
      const text = readFileSync(file, "utf8");
      if (text.includes("smartdeskdojo-20")) {
        leftovers.push(relative(dist, file));
      }
    }

    for (const file of pages) {
      const text = readFileSync(file, "utf8");
      const matches = text.match(/https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]+\?tag=[^"'&\s]+/g) || [];
      for (const match of matches) {
        taggedLinks += 1;
        assert.equal(match.endsWith(`tag=${AMAZON_TAG}`), true, `${relative(dist, file)} has ${match}`);
      }
    }

    assert.deepEqual(leftovers, [], `old tag still present in: ${leftovers.join(", ")}`);
    assert.ok(taggedLinks > 0, "expected Amazon links in the built site");
    assert.equal(AMAZON_TAG, "ebikerackfit-20");
  });
});
