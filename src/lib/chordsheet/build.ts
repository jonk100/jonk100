/** Runs ChordSheet's chart reader while the site is being built. */
import { readFileSync } from 'node:fs';
import { chart, initSync } from './chordsheet_embed.js';
import type { Chart } from '../chart';

initSync({ module: readFileSync('src/lib/chordsheet/chordsheet_embed_bg.wasm') });

export const readChart = (source: string, key: string): Chart => JSON.parse(chart(source, key, 0, 'letters'));
