# TODO

## Repository

- [ ] Publish the site at dev.jksongs.com
  Why: it's the new home of the portfolio, next to jksongs.com.
  Done when: Cloudflare builds this repository on every push, https://dev.jksongs.com shows it, and `_redirects` works there.
  Blocked by: Jon's go-ahead, and a sign-in to Cloudflare.
- [ ] Send jonk100.netlify.app to the new address
  Why: old links should keep working, and pushing `base` publishes there until this is done.
  Done when: every old address leads to its new page.
  Depends on: Publish the site at dev.jksongs.com
- [ ] Give CSSMen a new address and link to it
  Why: every app should live under jksongs.com. Jon agreed to the move on 2026-12-27.
  Done when: it opens at a jksongs.com address, that address is in `src/site.ts`, and the old one is off.
  Blocked by: a sign-in to Cloudflare.
- [ ] Publish ChordSheet at dev.jksongs.com/chordsheet
  Why: people can try it in a box today, but not use the whole app.
  Done when: it opens there, keeps songs in the visitor's browser, and `src/site.ts` has the address.
  Depends on: Publish the site at dev.jksongs.com
- [ ] Publish SlakTrak at dev.jksongs.com/slaktrak
  Why: same as ChordSheet.
  Done when: it opens there and `src/site.ts` has the address.
  Depends on: Publish the site at dev.jksongs.com
- [ ] Add "Why I made it" to the ChordSheet page
  Why: it's the part only Jon can tell.
  Done when: Jon's reason is on the page, in Jon's words.
  Blocked by: two or three sentences from Jon.
- [ ] Open the Her Majesty's Displeasure page with a scene
  Why: a few lines of the script show more than a description does.
  Done when: a scene Jon picked is at the top of the page.
  Blocked by: Jon picking the scene.
- [ ] Publish Resonance at dev.jksongs.com/resonance
  Why: the front page says it opens soon.
  Done when: the course opens there and `src/site.ts` has the address.
  Depends on: Publish the site at dev.jksongs.com

## Done

- [x] Rebuild the portfolio in the jksongs.com look, music first
