/** Runs ChordSheet's chart reader in the browser. It downloads the first time a chart is read. */
import wasm from './chordsheet_embed_bg.wasm?url';
import type { Chart, Names } from '../chart';

let ready: Promise<typeof import('./chordsheet_embed.js')> | undefined;

async function load() {
  const reader = await import('./chordsheet_embed.js');
  await reader.default({ module_or_path: wasm });
  return reader;
}

/** Starts the download early, such as when someone is about to type. */
export function warmUp() {
  // After a failed download the next call tries again
  ready ??= load().catch((error) => { ready = undefined; throw error; });
  return ready;
}

export async function readChart(source: string, key: string, semitones: number, names: Names): Promise<Chart> {
  const { chart } = await warmUp();
  return JSON.parse(chart(source, key, semitones, names));
}
