/** Plays a drawn chart on a guitar made in code, and highlights each bar as it goes by. */

const BEAT = 0.5;
/** When to strum in a bar: beat, up or down, loudness */
const PATTERN: [number, boolean, number][] = [[0, false, 1], [1, false, .65], [1.5, true, .4], [2.5, true, .45], [3, false, .7], [3.5, true, .4]];
const icon = (path: string) => `<svg viewBox="0 0 18 18" aria-hidden="true"><path d="${path}"/></svg>`;
const PLAY = icon('M4 2l12 7-12 7z');
const STOP = icon('M3 3h12v12H3z');

let audio: AudioContext | undefined;
let out: GainNode;
const strings = new Map<number, AudioBuffer>();

function start(): AudioContext {
  if (!audio) {
    audio = new AudioContext();
    const body = audio.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = 3600;
    out = audio.createGain();
    out.gain.value = .5;
    out.connect(body).connect(audio.createDynamicsCompressor()).connect(audio.destination);
  }
  void audio.resume();
  return audio;
}

/** A plucked string: a burst of noise that keeps passing through a short delay. */
function pluck(audio: AudioContext, note: number): AudioBuffer {
  const made = strings.get(note);
  if (made) return made;
  const rate = audio.sampleRate;
  const size = Math.round(rate / (440 * 2 ** ((note - 69) / 12)));
  const buffer = audio.createBuffer(1, rate * 2.4, rate);
  const data = buffer.getChannelData(0);
  const loop = new Float32Array(size);
  let last = 0;
  for (let i = 0; i < size; i++) loop[i] = last = .55 * last + .45 * (Math.random() * 2 - 1);
  for (let i = 0, at = 0; i < data.length; i++) {
    const next = (at + 1) % size;
    data[i] = loop[at];
    loop[at] = .4982 * (loop[at] + loop[next]);
    at = next;
  }
  for (let i = 1; i <= 800; i++) data[data.length - i] *= i / 800;
  strings.set(note, buffer);
  return buffer;
}

const playOf = (bar: HTMLElement): number[][][] => JSON.parse(bar.dataset.play ?? '[]');

/** Makes the bars inside `sheet` playable, one at a time or all together with `button`. */
export function makePlayer(sheet: HTMLElement, button: HTMLButtonElement, label: string) {
  let timers: number[] = [];
  let sounding: AudioScheduledSourceNode[] = [];
  let playing = false;

  const bars = () => [...sheet.querySelectorAll<HTMLElement>('[data-play]')];
  const later = (what: () => void, seconds: number) => timers.push(window.setTimeout(what, seconds * 1000));
  const face = () => { button.innerHTML = playing ? `${STOP}Stop` : PLAY + label; };

  function strum(notes: number[], when: number, up: boolean, loud: number) {
    const audio = start();
    (up ? notes.slice(-3).reverse() : notes).forEach((note, i) => {
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = pluck(audio, note);
      gain.gain.value = loud * (.85 + Math.random() * .15);
      source.connect(gain).connect(out);
      source.start(when + i * (up ? .009 : .014));
      sounding.push(source);
      source.onended = () => { sounding = sounding.filter((other) => other !== source); };
    });
  }

  function light(bar: HTMLElement, seconds: number) {
    bar.style.setProperty('--len', `${seconds}s`);
    bar.classList.add('on');
  }

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    sounding.forEach((source) => source.stop());
    sounding = [];
    playing = false;
    bars().forEach((bar) => bar.classList.remove('on', 'done'));
    face();
  }

  function playAll() {
    stop();
    const audio = start();
    playing = true;
    face();
    const begin = audio.currentTime + .08;
    let at = 0;
    let before: HTMLElement | undefined;
    for (const bar of bars()) {
      const play = playOf(bar);
      if (!play.length) continue;
      const length = play.length * 4 * BEAT;
      const from = at;
      const previous = before;
      later(() => {
        previous?.classList.replace('on', 'done');
        light(bar, length);
        play.forEach((chords, i) => {
          for (const [beat, up, loud] of PATTERN) {
            const notes = chords[Math.floor(beat / 4 * chords.length)] ?? [];
            strum(notes, begin + from + (i * 4 + beat) * BEAT, up, loud * .5);
          }
        });
      }, from);
      at += length;
      before = bar;
    }
    later(stop, at + 1.2);
  }

  sheet.addEventListener('click', (event) => {
    const bar = (event.target as Element).closest<HTMLElement>('[data-play]');
    if (!bar) return;
    stop();
    strum(playOf(bar)[0]?.[0] ?? [], start().currentTime + .02, false, .6);
    light(bar, .25);
    later(() => bar.classList.remove('on'), 1.3);
  });
  button.addEventListener('click', () => (playing ? stop() : playAll()));
  face();
  return {
    stop,
    /** Call after drawing a new chart. */
    refresh() { stop(); button.disabled = !bars().some((bar) => playOf(bar).length); },
  };
}
