# TODO

## Repository

- [ ] Publish the site at dev.jksongs.com
  Why: it's the new home of the portfolio, next to jksongs.com.
  Done when: Cloudflare builds this repository on every push, https://dev.jksongs.com shows it, and `_redirects` works there.
  Blocked by: Jon's go-ahead ("not yet" on 2026-12-27), and a sign-in to Cloudflare.
- [ ] Send jonk100.netlify.app to the new address
  Why: old links should keep working, and pushing `base` publishes there until this is done.
  Done when: every old address leads to its new page.
  Depends on: Publish the site at dev.jksongs.com
- [ ] Move CSSMen to cssmen.jksongs.com and link to it
  Why: every app should live under jksongs.com. Jon agreed to the move on 2026-12-27.
  Done when: it opens at cssmen.jksongs.com, that address is in `src/site.ts`, and the old one is off.
  Blocked by: a sign-in to Cloudflare.
- [ ] Publish the chord sheet app at dev.jksongs.com/chordsheet
  Why: people can try it in a box today, but not use the whole app.
  Done when: it opens there, keeps songs in the visitor's browser, and `src/site.ts` has the address.
  Depends on: Publish the site at dev.jksongs.com
- [ ] Publish SlakTrak at dev.jksongs.com/slaktrak
  Why: same as the chord sheet app.
  Done when: it opens there and `src/site.ts` has the address.
  Depends on: Publish the site at dev.jksongs.com
- [ ] Publish Chordfinder at dev.jksongs.com/chordfinder
  Why: it has the shared look now and works on phones and computers, but only on Jon's computer.
  Done when: Jon is happy with it, it opens there, `src/site.ts` has the address, and the front page shows it with a picture instead of "Coming next".
  Depends on: Publish the site at dev.jksongs.com
- [ ] Publish Resonance at dev.jksongs.com/resonance
  Why: the front page says it opens soon.
  Done when: the course opens there and `src/site.ts` has the address.
  Depends on: Publish the site at dev.jksongs.com

- [ ] Show SovereignAmp, EmoAmp and JSynth100 with pictures on the plugins page
  Why: they're only listed by name, because their windows have wrong or overlapping labels (EmoAmp and SovereignAmp keep text in slots REAPER doesn't have, 1024 and up).
  Done when: the labels are fixed in the plugins and all three have a picture in `src/assets/plugins/`.
  Blocked by: Jon's go-ahead to change the plugins.
- [ ] Link to Niri Settings and Shell Telemetry
  Why: both lead "Other projects" but say "Not public yet".
  Done when: both repositories are public and the page links to them.
  Blocked by: Jon's go-ahead to make each one public.

## Done

- [x] Give the plugins their own page with pictures
- [x] Show chords as names, numbers or numerals, with colors by scale degree, on the chord sheet app page
- [x] Add a Cards | Page switch to the chart people can change on the chord sheet app page
- [x] Rebuild the portfolio in the jksongs.com look, music first
