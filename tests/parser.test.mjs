import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFountain } from "../fountain.js";
test("title and common screenplay elements", () => {
  const d = parseFountain(
    "Title: Test\nAuthor: A\n\nINT. ROOM - DAY #4#\n\nMARA\n(softly)\nHello.\n\nCUT TO:\n\n.Elsewhere\n\n> centered <\n\n~ lyric\n\n===",
  );
  assert.equal(d.meta[0].value, "Test");
  assert.deepEqual(
    d.blocks.map((b) => b.type),
    ["scene", "speech", "transition", "scene", "center", "lyric", "break"],
  );
  assert.equal(d.blocks[0].number, "4");
  assert.equal(d.blocks[1].lines[0].type, "parenthetical");
});
test("dual dialogue", () => {
  const d = parseFountain("ONE\nHi.\n\nTWO ^\nHi.");
  assert.equal(d.blocks[0].type, "dual");
  assert.equal(d.blocks[0].speeches.length, 2);
});
test("nonprinting content excluded from parse", () => {
  const d = parseFountain(
    "# Section\n= synopsis\n\n/* hidden */\n\n[[note]]\n\nVisible.",
  );
  assert.deepEqual(d.blocks, [{ type: "action", text: "Visible." }]);
});
test("HTML is ordinary text", () => {
  const d = parseFountain("!<img src=x onerror=alert(1)>");
  assert.equal(d.blocks[0].text, "<img src=x onerror=alert(1)>");
});

test("a speaker name ending in TO is distinct from a transition", () => {
  const doc = parseFountain("OTTO:\nHello.\n\nCUT TO:");
  assert.deepEqual(
    doc.blocks.map((block) => block.type),
    ["speech", "transition"],
  );
});
