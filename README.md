# Red Yarn Reader

Publish Fountain screenplays on your own site. Readers can open a script, jump to a scene, print it, or embed it in a blog post. The reader runs on a static web host.

<p align="center">
  <img src="docs/red-yarn-reader.png" width="800" alt="Red Yarn Reader in dark mode showing the opening scene of Hamlet, with scene navigation, embed, and print controls.">
</p>

## Publish

1. Upload `index.html`, `style.css`, `reader.js`, `fountain.js`, `messages.js`, `config.json`, and the `scripts/` directory to your static host (for example `https://example.com/reader/`). Use HTTPS. The reader works at a domain root or a subdirectory. A web server must serve `.js` as JavaScript; `.fountain` may be served as plain text.
2. Replace the example Fountain file with **a publication copy** of your screenplay. Remove private notes, boneyards, treatment material, contact information and anything else you do not intend readers to download. The original uploaded file is PUBLIC, even where material is hidden in the rendered page. Do not place private drafts on the server.
3. Edit `config.json`: set your portfolio title, description, and entries with unique `id`, `title`, optional `author`, `description`, and screenplay `language` (such as `en`), and `file` relative to the reader directory. Files must be under `scripts/` and end in `.fountain`. For example:

```json
{"title":"My screenplays","scripts":[{"id":"pilot","title":"My Pilot","author":"Writer Name","file":"scripts/pilot.fountain"}]}
```

4. Open the reader. Individual script links look like `https://example.com/reader/?script=pilot`. Click **Embed** on a script to generate its iframe HTML. Paste the HTML into a blog that permits iframes. The embed uses a compact view and provides a link to the full reader. If your host sets `X-Frame-Options` or CSP `frame-ancestors`, configure those headers to allow the desired blog origins; do not weaken unrelated pages. Some blogging platforms strip iframe markup.

```html
<iframe src="https://example.com/reader/?script=pilot&embed=1" title="My Pilot — screenplay" width="100%" height="700" loading="lazy" style="border:0;max-width:100%;" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>
```

The iframe is intended for a separate reader origin/subdomain when embedding in a site you do not control. The sandbox is not a security boundary against the reader's own origin. Only embed reader installations you trust. Do not serve private or privileged apps from the same origin as untrusted content.

## Preview locally

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. Opening index.html directly from disk does not work because browsers restrict fetch for local files. No build or package installation needed.

## Fountain support

The reader displays title pages, numbered scene headings, action, character cues, dialogue, parentheticals, transitions, lyrics, centered text, dual dialogue, basic emphasis, and page breaks. Sections, synopses, notes, and boneyards are hidden in the reading view but remain in the downloadable source. Support for nested emphasis and uncommon title-page formatting is limited. Printed pagination depends on the browser. [Fountain syntax](https://fountain.io/syntax/)

The interface follows the browser’s preferred supported language (English or Spanish). Catalogue descriptions and screenplay text appear as published.

## Demo and verification

The demo uses William Shakespeare’s *Hamlet* from the [Standard Ebooks edition](https://standardebooks.org/ebooks/william-shakespeare/hamlet). All five acts and twenty scenes are present. The Fountain conversion adds act and scene numbers to the location headings and joins shared speaker names with a slash. It includes the play text and stage directions.

Run `node --test` with Node 22.7 or newer. The tests cover the supported parser examples, the configured demo and catalogue key parity. For interface changes, serve the checkout and exercise the catalogue, direct script link, scene jump and the generated iframe.
