/**
 * Facts that more than one page needs.
 * An app without an address isn't published yet: pages leave its button out until it gets one.
 */
export const email = 'jk@jksongs.com';

export const apps: Record<'chordsheet' | 'slaktrak' | 'chordfinder' | 'resonance' | 'cssmen', string | undefined> = {
  chordsheet: 'https://dev.jksongs.com/chordsheet',
  slaktrak: 'https://dev.jksongs.com/slaktrak',
  chordfinder: 'https://dev.jksongs.com/chordfinder',
  resonance: 'https://dev.jksongs.com/resonance',
  cssmen: 'https://cssmen.jksongs.com',
};

/** Will move to hermajestysdispleasure.jksongs.com */
export const seriesBible = 'https://hmd-bible.netlify.app/';

export const day = (date: Date) =>
  date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
