# Jon Krause's developer site

The source of Jon's portfolio: songs, scripts, and the tools to write them with. It also holds a blog and a glossary of programming words.

- **Playable charts.** The chart on the front page, and the ones you can change on the chord sheet app and SlakTrak pages (on the first as cards or as a page, with names, numbers or numerals), are read by ChordSheet's own Rust code, compiled to WebAssembly. A small guitar written in JavaScript plays them.
- **Plain pages.** Built with [Astro](https://astro.build) into static files. Only the charts, the phone menu and the "Copy email" button need JavaScript.
- **The look** is shared with [jksongs.com](https://jksongs.com): its night sky at the top and bottom, and a white lead sheet between them.

## Run it

You need Node 22.12 or newer and [pnpm](https://pnpm.io).

| Command | What it does |
| :--- | :--- |
| `pnpm install` | Gets what the site needs |
| `pnpm dev` | Shows the site at `http://localhost:4321` and updates it as files change |
| `pnpm build` | Builds the site into `dist/` |
| `pnpm preview` | Shows the built site |
| `pnpm check` | Checks the code for mistakes |
| `pnpm test` | Checks the built site in Chrome: every page at four widths, accessibility, links, and the charts. Run `pnpm build` first |

## Where things are

| Path | What's there |
| :--- | :--- |
| `src/pages/` | The front page, project pages, "Other projects", blog, glossary, and the "not found" page |
| `src/content/` | Blog posts, glossary words and project write-ups, as MDX |
| `src/site.ts` | The contact address and the addresses of live apps. A page shows an app's "Open" button once it has an address here |
| `src/styles/` | `site.css` is the whole look; `article.css` is for reading pages |
| `src/lib/chart.ts`, `player.ts` | Draw a chart and play it |
| `src/lib/chordsheet/` | ChordSheet's chart reader. The `chordsheet_embed*` files are generated: don't edit them |
| `public/_redirects` | Where addresses from the earlier site lead |
| `public/robots.txt`, `public/llms.txt` | Crawler rules (listing both the portfolio and Resonance sitemaps) and a plain-text summary for AI assistants |
| `wrangler.jsonc` | Cloudflare settings for dev.jksongs.com. `pnpm build && wrangler deploy` publishes |
| `netlify.toml` | Sends the old address, jonk100.netlify.app, to dev.jksongs.com |

The chart reader comes from the private MusicRepos repository. To update it, run this there:

```bash
scripts/build-chordsheet-embed ../jonk100/src/lib/chordsheet
```
