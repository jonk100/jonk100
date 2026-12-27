/** Draws the JSON that ChordSheet's chart reader returns. Runs while building and in the browser. */

/** How a chord fits the key: its step from 1 to 7, and whether the key has all of its notes. */
export interface Fit { degree: number; numeral: string; inKey: boolean }
export interface Chord { root: string; quality: string; bass: string; known: boolean; fit: Fit | null }
/** What a bar shows, and how many of the bar's equal parts it lasts */
export type Mark = (Chord | { sign: string } | { rest: number }) & { share: number };
export interface Bar {
  chords: Mark[];
  open: boolean;
  close: boolean;
  /** How often to play the repeat. A page can put its own word here, such as N */
  times: number | string | null;
  /** Bars to play, each with its equal parts, each as MIDI notes */
  play: number[][][];
}
/** A line never has more than 4 bars */
export interface Section { name: string; lines: Bar[][] }
export interface Chart { key: string; sections: Section[] }

const safe = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const RESTS: Record<number, string> = { 1: 'whole', 2: 'half', 4: 'quarter', 8: 'eighth' };

function name(mark: Mark): string {
  if ('sign' in mark) return mark.sign === '/' ? 'again' : 'repeat';
  if ('rest' in mark) return `${RESTS[mark.rest]} rest`;
  return `${mark.root}${mark.quality}${mark.bass && `/${mark.bass}`}`;
}

function draw(mark: Mark): string {
  if ('sign' in mark) return `<span>${safe(mark.sign)}</span>`;
  if ('rest' in mark) return '<span class="rest">rest</span>';
  if (!mark.known) return `<span class="unknown">${safe(mark.root)}</span>`;
  const quality = mark.quality && `<sup>${safe(mark.quality)}</sup>`;
  return `<span>${safe(mark.root)}${quality}${mark.bass && `/${safe(mark.bass)}`}</span>`;
}

/** How chords can be named: Em, 6- or vi */
export type Names = 'letters' | 'numbers' | 'numerals';

/** One chord's part of a bar. A chord with at least half of the bar is as big as one alone, and none
    is wider than its part: --room is the width of its name in times the letter size. */
function drawPart({ chords }: Bar, at: number, classes: string[] = [], style = ''): string {
  const mark = chords[at];
  const total = (marks: Mark[]) => marks.reduce((sum, { share }) => sum + share, 0);
  // A chord lasts through the strums after it
  const next = chords.findIndex((other, i) => i > at && !('sign' in other));
  const lasts = total(chords.slice(at, next < 0 ? undefined : next));
  const known = 'root' in mark;
  const narrow = known ? mark.root.replace(/[^Ii]/g, '').length : 0;
  const letters = known ? .72 * mark.root.length - .36 * narrow + .34 * mark.quality.length + (mark.bass ? .4 + .72 * mark.bass.length : 0) : 1;
  const all = [...classes, known && lasts * 2 < total(chords) && 'short'].filter(Boolean).join(' ');
  const degree = known && mark.fit ? `;--degree:var(--degree-${mark.fit.degree})` : '';
  return `<span${all && ` class="${all}"`} style="flex-grow:${mark.share};--room:${letters.toFixed(2)}${degree}${style}">${draw(mark)}</span>`;
}

const playTimes = (bar: Bar) => (bar.close && bar.times ? `×${bar.times}` : '');
/** Room after every line for the longest ×6 or ×100 */
const hasRoom = (chart: Chart) => {
  const longest = Math.max(0, ...chart.sections.flatMap(({ lines }) => lines.flat().map((bar) => playTimes(bar).length)));
  return longest > 2 ? ' room more-room' : longest ? ' room' : '';
};
const isWide = ({ chords: [mark] }: Bar) => mark && 'sign' in mark && mark.sign === '%%';

function drawBar(bar: Bar, last: boolean): string {
  const classes = ['bar', bar.open && 'open', bar.close && 'close', last && !bar.close && 'end', last && 'row-end', bar.chords.length > 1 && 'split', isWide(bar) && 'wide'];
  const names = bar.chords.map(name).join(' ') || 'an empty bar';
  const times = playTimes(bar);
  const parts = bar.chords.map((_, i) => drawPart(bar, i));
  // The label starts with what the bar shows, so people can also say it to press it
  return `<button type="button" class="${classes.filter(Boolean).join(' ')}" aria-label="Play ${safe(names)}${times && ` ${times}`}" data-play="${safe(JSON.stringify(bar.play))}">`
    + `<span class="in-bar">${parts.join(' ')}</span>${times && ` <span class="times">${times}</span>`}</button>`;
}

/** A chart always has 4 bars on a line, on every screen. How often a repeat is played stands after
    its line, so then every line leaves room for it and the bars still line up. */
export function drawChart(chart: Chart): string {
  return chart.sections.map(({ name, lines }) => {
    const rows = lines.map((bars) => `<div class="bars${hasRoom(chart)}">${bars.map((bar, i) => drawBar(bar, i === bars.length - 1)).join('')}</div>`);
    const mark = name && `<span class="mark">${safe(name)}</span>`;
    return `<div class="part">${mark}<div class="lines">${rows.join('')}</div></div>`;
  }).join('');
}

function drawCard(bar: Bar, last: boolean): string {
  const fits = bar.chords.map((mark) => ('root' in mark ? mark.fit : null));
  const names = bar.chords.map(name).join(' ') || 'an empty bar';
  const off = bar.chords.filter((_, i) => fits[i] && !fits[i].inKey).map(name);
  const meaning = off.length ? `, outside the key${bar.chords.length > 1 ? `: ${off.join(' ')}` : ''}` : fits.some(Boolean) ? ', in the key' : '';
  const times = playTimes(bar);
  const parts = fits.map((fit, i) => {
    return drawPart(bar, i, fit ? ['beat', 'fits'] : ['beat'], fit ? `;--fit:var(--${fit.inKey ? 'in' : 'off'}-key)` : '');
  });
  const classes = ['card', bar.open && 'from', bar.close && 'to', last && 'row-end', bar.chords.length > 1 && 'split', isWide(bar) && 'wide'];
  return `<button type="button" class="${classes.filter(Boolean).join(' ')}" aria-label="Play ${safe(names)}${times && ` ${times}`}${safe(meaning)}" data-play="${safe(JSON.stringify(bar.play))}">`
    + `<span class="inside">${parts.join(' ')}</span>${times && ` <span class="times">${times}</span>`}</button>`;
}

/** The same chart as the app's Cards view: a card for every bar, colored by how it fits the key. */
export function drawCards(chart: Chart): string {
  const parts = chart.sections.map(({ name, lines }) => {
    const rows = lines.map((bars) => `<div class="card-row${hasRoom(chart)}">${bars.map((bar, i) => drawCard(bar, i === bars.length - 1)).join('')}</div>`);
    return `<p class="part-name">${safe(name)}</p>${rows.join('')}`;
  });
  return `<div class="cards"><p class="legend"><span style="--fit:var(--in-key)">In the key</span><span style="--fit:var(--off-key)">Outside the key</span></p>${parts.join('')}</div>`;
}
