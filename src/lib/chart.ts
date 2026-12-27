/** Draws the JSON that ChordSheet's chart reader returns. Runs while building and in the browser. */

export interface Chord { root: string; quality: string; bass: string; known: boolean }
export type Mark = Chord | { sign: string } | { rest: number };
export interface Bar {
  chords: Mark[];
  open: boolean;
  close: boolean;
  times: number | null;
  /** Bars to play, each with its chords, each as MIDI notes */
  play: number[][][];
}
export interface Section { name: string; bars: Bar[] }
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

function drawBar(bar: Bar, last: boolean): string {
  const classes = ['bar', bar.open && 'open', bar.close && 'close', last && !bar.close && 'end', last && 'row-end', bar.chords.length > 1 && 'split'];
  const names = bar.chords.map(name).join(' ') || 'an empty bar';
  const times = bar.close && bar.times ? ` ×${bar.times}` : '';
  // The label starts with what the bar shows, so people can also say it to press it
  return `<button type="button" class="${classes.filter(Boolean).join(' ')}" aria-label="Play ${safe(names)}${times}" data-play="${safe(JSON.stringify(bar.play))}">`
    + `<span class="in-bar">${bar.chords.map(draw).join(' ')}</span>${times && ` <span class="times">${times.trim()}</span>`}</button>`;
}

/** A chart always has 4 bars on a line, on every screen. How often a repeat is played stands after
    its line, so then every line leaves room for it and the bars still line up. */
export function drawChart(chart: Chart): string {
  const room = chart.sections.some(({ bars }) => bars.some((bar) => bar.close && bar.times)) ? ' room' : '';
  return chart.sections.map(({ name, bars }) => {
    const row = bars.map((bar, i) => drawBar(bar, (i + 1) % 4 === 0 || i === bars.length - 1)).join('');
    const mark = name && `<span class="mark">${safe(name)}</span>`;
    return `<div class="part">${mark}<div class="bars${room}">${row}</div></div>`;
  }).join('');
}
