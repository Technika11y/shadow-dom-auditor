import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../src/index.js", import.meta.url));
const run = (...a) => spawnSync(process.execPath, [cli, ...a], { encoding: "utf8" });

// These are rejected before any browser starts, so they run without Playwright browsers installed.
test("an unknown --fail-on is a usage error, not 'never fail'", () => {
  assert.equal(run("https://example.com", "--fail-on", "eror").status, 2);
  assert.equal(run("https://example.com", "--fail-on").status, 2);
});

test("only http(s) URLs are scanned", () => {
  for (const u of ["file:///etc/passwd", "javascript:alert(1)", "example.com"]) {
    assert.equal(run(u).status, 2, u);
  }
});

test("no URL is a usage error", () => {
  assert.equal(run().status, 2);
});

test("unknown options, extra arguments and conflicting formats are usage errors", () => {
  assert.equal(run("https://example.com", "--sarf").status, 2);
  assert.equal(run("https://example.com", "https://example.org").status, 2);
  assert.equal(run("https://example.com", "--sarif", "--json").status, 2);
});
