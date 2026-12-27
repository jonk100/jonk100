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
  times: number | null;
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

/** How wide a bar has to be for every chord to fit its part, in times the letter size. */
function room({ chords }: Bar): string {
  const whole = chords.reduce((sum, { share }) => sum + share, 0);
  const wide = chords.map((mark) => {
    if (!('root' in mark)) return 1;
    const letters = .72 * mark.root.length + .34 * mark.quality.length + (mark.bass ? .4 + .72 * mark.bass.length : 0);
    return letters * whole / mark.share;
  });
  return Math.max(1, ...wide).toFixed(2);
}

const playTimes = (bar: Bar) => (bar.close && bar.times ? `×${bar.times}` : '');
const hasRoom = (chart: Chart) => (chart.sections.some(({ lines }) => lines.some((line) => line.some(playTimes))) ? ' room' : '');
const isWide = ({ chords: [mark] }: Bar) => mark && 'sign' in mark && mark.sign === '%%';

function drawBar(bar: Bar, last: boolean): string {
  const classes = ['bar', bar.open && 'open', bar.close && 'close', last && !bar.close && 'end', last && 'row-end', bar.chords.length > 1 && 'split', isWide(bar) && 'wide'];
  const names = bar.chords.map(name).join(' ') || 'an empty bar';
  const times = playTimes(bar);
  const parts = bar.chords.map((mark) => `<span style="flex-grow:${mark.share}">${draw(mark)}</span>`);
  // The label starts with what the bar shows, so people can also say it to press it
  return `<button type="button" class="${classes.filter(Boolean).join(' ')}" aria-label="Play ${safe(names)}${times && ` ${times}`}" data-play="${safe(JSON.stringify(bar.play))}">`
    + `<span class="in-bar" style="--room:${room(bar)}">${parts.join(' ')}</span>${times && ` <span class="times">${times}</span>`}</button>`;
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

function drawCard(bar: Bar, last: boolean, numbers: boolean): string {
  const chords = bar.chords.map((mark) => {
    const fit = 'root' in mark ? mark.fit : null;
    // A number already says which step of the key it is
    return { mark, fit, badge: fit && !numbers ? fit.numeral : '' };
  });
  const names = chords.map(({ mark, badge }) => `${badge && `${badge} `}${name(mark)}`).join(' ') || 'an empty bar';
  const off = chords.filter(({ fit }) => fit && !fit.inKey).map(({ mark }) => name(mark));
  const meaning = off.length ? `, outside the key${chords.length > 1 ? `: ${off.join(' ')}` : ''}` : chords.some(({ fit }) => fit) ? ', in the key' : '';
  const times = playTimes(bar);
  const parts = chords.map(({ mark, fit, badge }) => {
    const color = fit ? `;--fit:var(--${fit.inKey ? 'in' : 'off'}-key);--degree:var(--degree-${fit.degree})` : '';
    const step = badge && `<span class="degree">${safe(badge)}</span> `;
    return `<span class="beat${fit ? ' fits' : ''}" style="flex-grow:${mark.share}${color}">${step}${draw(mark)}</span>`;
  });
  const classes = ['card', bar.open && 'from', bar.close && 'to', last && 'row-end', bar.chords.length > 1 && 'split', isWide(bar) && 'wide'];
  return `<button type="button" class="${classes.filter(Boolean).join(' ')}" aria-label="Play ${safe(names)}${times && ` ${times}`}${safe(meaning)}" data-play="${safe(JSON.stringify(bar.play))}">`
    + `<span class="inside" style="--room:${room(bar)}">${parts.join(' ')}</span>${times && ` <span class="times">${times}</span>`}</button>`;
}

/** The same chart as the app's Cards view: a card for every bar, colored by how it fits the key. */
export function drawCards(chart: Chart, numbers: boolean): string {
  const parts = chart.sections.map(({ name, lines }) => {
    const rows = lines.map((bars) => `<div class="card-row${hasRoom(chart)}">${bars.map((bar, i) => drawCard(bar, i === bars.length - 1, numbers)).join('')}</div>`);
    return `<p class="part-name">${safe(name)}</p>${rows.join('')}`;
  });
  return `<div class="cards"><p class="legend"><span style="--fit:var(--in-key)">In the key</span><span style="--fit:var(--off-key)">Outside the key</span></p>${parts.join('')}</div>`;
}
