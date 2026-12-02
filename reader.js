import { parseFountain } from "./fountain.js";
import { messages } from "./messages.js";
const language =
  navigator.languages
    .map((code) => code.split("-")[0])
    .find((code) => Object.hasOwn(messages, code)) || "en";
const msg = messages[language];
document.documentElement.lang = language;
for (const node of document.querySelectorAll("[data-text]"))
  node.textContent = msg[node.dataset.text];
for (const node of document.querySelectorAll("[data-label]"))
  node.setAttribute("aria-label", msg[node.dataset.label]);
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const embedded = params.get("embed") === "1";
if (embedded) document.body.classList.add("embedded");
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
// Never use screenplay or configuration strings as HTML.
function inline(node, text) {
  const rx =
    /(\\[\\*_]|\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|\*[^*\n]+\*|_[^_\n]+_)/g;
  let pos = 0;
  for (const m of text.matchAll(rx)) {
    node.append(document.createTextNode(text.slice(pos, m.index)));
    const t = m[0];
    if (t[0] === "\\") node.append(document.createTextNode(t.slice(1)));
    else {
      const size = t.startsWith("***") ? 3 : t.startsWith("**") ? 2 : 1;
      const n = el(t[0] === "_" ? "u" : size === 1 ? "em" : "strong");
      if (size === 3) n.append(el("em", "", t.slice(size, -size)));
      else n.textContent = t.slice(size, -size);
      node.append(n);
    }
    pos = m.index + t.length;
  }
  node.append(document.createTextNode(text.slice(pos)));
}
const paragraph = (type, text) => {
  const p = el("p", type);
  inline(p, text);
  return p;
};
function speech(s) {
  const d = el("div", "speech");
  d.append(paragraph("character", s.character));
  for (const l of s.lines) d.append(paragraph(l.type, l.text));
  return d;
}
function render(doc, entry) {
  const a = $("screenplay");
  let index = 0;
  const meta = doc.meta;
  const title = meta.find((m) => m.key === "title")?.value || entry.title;
  const titlepage = el("div", "titlepage");
  const h = el("h1", "script-title");
  inline(h, title);
  titlepage.append(h);
  for (const m of meta.filter((m) =>
    [
      "credit",
      "author",
      "authors",
      "source",
      "draft date",
      "date",
      "copyright",
    ].includes(m.key),
  )) {
    titlepage.append(paragraph("title-meta", m.value));
  }
  if (!meta.some((m) => ["author", "authors"].includes(m.key)) && entry.author)
    titlepage.append(paragraph("title-meta", entry.author));
  a.append(titlepage);
  for (const b of doc.blocks) {
    let n;
    if (b.type === "speech") n = speech(b);
    else if (b.type === "dual") {
      n = el("div", "dual");
      n.append(...b.speeches.map(speech));
    } else if (b.type === "break") n = el("div", "pagebreak");
    else if (b.type === "scene") {
      n = el("h2", "scene");
      inline(n, b.text);
      n.id = `scene-${++index}`;
      if (b.number) n.append(el("span", "scene-number", b.number));
      const opt = el(
        "option",
        "",
        `${b.number ? b.number + " · " : ""}${b.text}`,
      );
      opt.value = n.id;
      $("scenes").append(opt);
    } else n = paragraph(b.type, b.text);
    a.append(n);
  }
  $("scene-control").hidden = index === 0;
  document.title = `${entry.title} · Red Yarn Reader`;
}
function safeFile(file) {
  if (
    typeof file !== "string" ||
    !/^scripts\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_. -]+\.fountain$/i.test(file) ||
    file.split("/").some((x) => x === ".." || x === ".")
  )
    throw new Error(msg.invalidPath);
  return new URL(file, location.href);
}
async function get(url) {
  const r = await fetch(url, { credentials: "omit", redirect: "error" });
  if (!r.ok)
    throw new Error(
      `${msg.fetchError} ${new URL(url, location.href).pathname} (${r.status}).`,
    );
  return r;
}
function scriptLink(id, embed = false) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("script", id);
  if (embed) url.searchParams.set("embed", "1");
  return url;
}
const themes = ["system", "light", "dark"];
let theme = "system";
try {
  const stored = localStorage.getItem("red-yarn-theme");
  if (themes.includes(stored)) theme = stored;
} catch {}
function setTheme() {
  document.documentElement.dataset.theme = theme;
  $("theme").textContent = msg[theme];
}
$("theme").addEventListener("click", () => {
  theme = themes[(themes.indexOf(theme) + 1) % themes.length];
  try {
    localStorage.setItem("red-yarn-theme", theme);
  } catch {}
  setTheme();
});
setTheme();
$("scenes").addEventListener("change", () => {
  const node = $($("scenes").value);
  if (node) {
    node.tabIndex = -1;
    node.focus();
    node.scrollIntoView();
  }
});
$("print").addEventListener("click", () => window.print());
$("close").addEventListener("click", () => {
  $("embed-panel").hidden = true;
  $("embed").focus();
});
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("embed-code").value);
    $("copy-status").textContent = msg.copied;
  } catch {
    $("embed-code").select();
    $("copy-status").textContent = msg.manual;
  }
});
try {
  const cfg = await (await get(new URL("config.json", location.href))).json();
  if (!Array.isArray(cfg?.scripts)) throw new Error(msg.invalidList);
  const ids = new Set();
  for (const e of cfg.scripts) {
    if (
      typeof e?.id !== "string" ||
      !/^[a-z0-9][a-z0-9_-]*$/i.test(e.id) ||
      ids.has(e.id) ||
      typeof e.title !== "string" ||
      !e.title.trim()
    )
      throw new Error(msg.invalid);
    ids.add(e.id);
    safeFile(e.file);
  }
  $("brand").textContent = cfg.title || "Red Yarn Reader";
  const selected = params.get("script");
  if (selected === null) {
    $("portfolio-title").textContent = cfg.title || msg.catalogue;
    $("intro").textContent = cfg.description || "";
    for (const e of cfg.scripts) {
      const card = el("article", "card");
      const heading = el("h2");
      const link = el("a", "", e.title);
      link.href = scriptLink(e.id);
      heading.append(link);
      card.append(heading);
      if (e.author) card.append(el("p", "author", e.author));
      if (e.description) card.append(el("p", "description", e.description));
      $("scripts").append(card);
    }
    if (!cfg.scripts.length) $("scripts").append(el("p", "", msg.empty));
    $("catalogue").hidden = false;
  } else {
    const entry = cfg.scripts.find((e) => e.id === selected);
    if (!entry) throw new Error(msg.missing);
    const source = await (await get(safeFile(entry.file))).text();
    $("screenplay").lang = entry.language || "";
    render(parseFountain(source), entry);
    $("reading").hidden = false;
    $("print").hidden = embedded;
    $("embed").hidden = embedded;
    $("back").hidden = embedded;
    $("full").hidden = !embedded;
    $("full").href = scriptLink(entry.id);
    $("embed").addEventListener("click", () => {
      const esc = (s) =>
        String(s)
          .replace(/&/g, "&amp;")
          .replace(/"/g, "&quot;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
      $("embed-code").value =
        `<iframe src="${esc(scriptLink(entry.id, true).href)}" title="${esc(entry.title)} — ${msg.screenplay}" width="100%" height="700" loading="lazy" style="border:0; max-width:100%;" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>`;
      $("copy-status").textContent = "";
      $("embed-panel").hidden = false;
      $("embed-code").focus();
      $("embed-panel").scrollIntoView();
    });
  }
  $("status").hidden = true;
} catch (error) {
  $("status").textContent = error.message || msg.load;
  $("status").setAttribute("role", "alert");
}
