export function parseFountain(source) {
  const clean = source
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\[\[[\s\S]*?\]\]/g, "");
  const lines = clean.split("\n");
  const meta = [];
  const blocks = [];
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i++;
  // Only recognize a title page when it starts with a conventional title-page key.
  if (
    /^(title|credit|author|authors|source|draft date|date|contact|copyright|notes):/i.test(
      lines[i] || "",
    )
  ) {
    while (i < lines.length && lines[i].trim()) {
      const m = lines[i].match(/^([\w][\w -]*):\s*(.*)$/);
      if (m) meta.push({ key: m[1].toLowerCase(), value: m[2] });
      else if (/^\s/.test(lines[i]) && meta.length)
        meta.at(-1).value += "\n" + lines[i].trim();
      else break;
      i++;
    }
  }
  const heading =
    /^(?:INT\.?\/EXT\.?|EXT\.?\/INT\.?|I\.?\/E\.?|INT\.?|EXT\.?|EST\.?)(?:\s|[.-])/i;
  const transition = (s) =>
    s === s.toUpperCase() && /(?:\bTO:|^FADE IN:|^FADE OUT[.:]?)$/.test(s);
  const cue = (s) =>
    /^@\S/.test(s) ||
    (/[\p{Lu}]/u.test(s) &&
      s === s.toUpperCase() &&
      !/^[!.>#=~]/.test(s) &&
      !heading.test(s) &&
      !transition(s));
  while (i < lines.length) {
    const raw = lines[i++];
    const s = raw.trim();
    if (!s || /^#+(?:\s|$)/.test(s) || /^=(?!=)/.test(s)) continue;
    if (/^={3,}$/.test(s)) {
      blocks.push({ type: "break" });
      continue;
    }
    if (/^>.*<$/.test(s)) {
      blocks.push({ type: "center", text: s.slice(1, -1).trim() });
      continue;
    }
    if (/^>/.test(s) || transition(s)) {
      blocks.push({ type: "transition", text: s.replace(/^>\s*/, "") });
      continue;
    }
    if (heading.test(s) || /^\.[^.]/.test(s)) {
      const h = s.replace(/^\./, "").match(/^(.*?)(?:\s+#([^#]+)#)?$/);
      blocks.push({ type: "scene", text: h[1], number: h[2] || "" });
      continue;
    }
    if (/^~/.test(s)) {
      blocks.push({ type: "lyric", text: s.slice(1) });
      continue;
    }
    if (
      cue(s) &&
      i < lines.length &&
      lines[i].trim() &&
      (i < 2 || !lines[i - 2].trim() || s.startsWith("@"))
    ) {
      const speech = {
        type: "speech",
        character: s.replace(/^@/, "").replace(/\s*\^$/, ""),
        dual: /\^$/.test(s),
        lines: [],
      };
      while (
        i < lines.length &&
        (lines[i].trim() || /^ {2,}$/.test(lines[i]))
      ) {
        const d = lines[i++].trim();
        speech.lines.push({
          type: /^\(.*\)$/.test(d) ? "parenthetical" : "dialogue",
          text: d,
        });
      }
      if (speech.dual && blocks.at(-1)?.type === "speech")
        blocks.push({ type: "dual", speeches: [blocks.pop(), speech] });
      else blocks.push(speech);
      continue;
    }
    const action = [raw.replace(/^!/, "")];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !heading.test(lines[i].trim()) &&
      !/^[.#=>~!]/.test(lines[i].trim())
    )
      action.push(lines[i++]);
    blocks.push({ type: "action", text: action.join("\n") });
  }
  return { meta, blocks };
}
