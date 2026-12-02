import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseFountain } from "../fountain.js";
import { messages } from "../messages.js";

const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("the demo links to all twenty Hamlet scenes and the final speech", () => {
  const { scripts } = JSON.parse(read("config.json"));
  const demo = scripts.find((entry) => entry.id === "hamlet");
  const { blocks } = parseFountain(read(demo.file));
  const scenes = blocks.filter((block) => block.type === "scene");
  const speeches = blocks.filter((block) => block.type === "speech");
  assert.equal(scenes.length, 20);
  assert.match(scenes.at(-1).text, /^Act 5, Scene 2/);
  assert.equal(speeches.length, 1138);
  assert.equal(blocks.filter((block) => block.type === "action").length, 89);
  assert.ok(
    speeches.some((block) => block.character === "Cornelius / Voltimand"),
  );
  assert.match(
    speeches.at(-1).lines.at(-1).text,
    /peal of ordnance is shot off/,
  );
});

test("both interface languages cover the page and its accessible names", () => {
  assert.deepEqual(
    Object.keys(messages.es).sort(),
    Object.keys(messages.en).sort(),
  );
  for (const [, key] of read("index.html").matchAll(
    /data-(?:text|label)="([^"]+)"/g,
  )) {
    assert.ok(messages.en[key], key);
  }
});
