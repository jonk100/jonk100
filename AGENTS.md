# Notes for AI agents

Jon isn't a programmer: explain what you did in plain words. `README.md` says how the site is built and where things are. `TODO.md` is the plan of work.

## Rules

- **This repository is public, and the site is live at https://dev.jksongs.com** (Cloudflare Worker `dev-jksongs`, since 2026-12-28). To publish: commit, `pnpm build && wrangler deploy`, push `base`, then look at the live page. Publish only what Jon has asked for or agreed to. jonk100.netlify.app only forwards there (`netlify.toml`).
- On the site, ChordSheet is called **"An untitled chord sheet app"** (Jon, 2026-12-27), or "the chord sheet app" inside a sentence. Code, folders and the address keep `chordsheet`.
- A chord sheet always has **4 bars on a line**, on every screen (Jon, 2026-12-27). A test checks this.
- The charts follow the app: a new line of text starts a new line, `_` or `|` splits a bar, and an extra `_` holds a chord longer (`G__D_Em`). `drawChart` is the app's Page view and `drawCards` its Cards view, with the app's own colors. A chord with at least half of its bar is as big as one alone. Chords are shown as names, numbers or numerals, one at a time, and `.sheet.colored` colors them by the step of the key.
- How often a repeat is played (×6) stands **after the line**, not above it (Jon, 2026-12-27).
- **Never put Jon's Gmail address on the site**, and link no `workers.dev` address. The contact address is in `src/site.ts`. A test checks this.
- **Ask Jon before anything that changes his Cloudflare account.**
- **Don't invent facts or feelings for Jon.** A project page gets a "Why I made it" section only when Jon has given the reason.
- **Say only what's true today.** An app that isn't published has no "Open" button (`src/site.ts`).

## The look

It comes from jksongs.com, so the two sites feel like one.

- **Sky** (`.sky`): deep navy, peach Shrikhand headlines, Nunito text. Only the top bar, page headers, the "Hi, I'm Jon" section and the footer.
- **The front page's hero has two kinds of text, no more:** the big sentence and one size of small text. It is wider than the rest of the page (`.sky.wide`) (Jon, 2026-12-27).
- **Page:** white with navy ink, set in Bricolage Grotesque. Section names sit in a box like a rehearsal mark. Peach is the highlighter.
- **Color bands** break up long pages. One idea per band.
- Reuse the classes in `site.css` before adding any. A style only one page needs goes in that page's `<style>`.

## Writing

- Blog posts: `docs/workflows/blog-generation-workflow.md`, when Jon types `/blogthat`. Agree on the title and outline first.
- Glossary words: `docs/workflows/glossary-entry.md`.
- Put pictures for write-ups in `src/assets/projects/` and use `<Image src="file.png" alt="…" />`; the page finds and shrinks them.

## Before you finish

`pnpm check`, then `pnpm build && pnpm test`. Look at the pages you changed at phone and computer width.
