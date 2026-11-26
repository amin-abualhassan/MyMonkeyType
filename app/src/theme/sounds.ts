/**
 * Typing sounds (§6.2): Monkeytype's click and error sets, played through
 * Web Audio (decoded once, low latency). Which sets play and how loud is
 * set by the appearance (configureSounds); "off" plays nothing.
 */
import { devHandle } from "../dev/handle.ts";
import manifest from "../assets/sounds/manifest.json";

export type SoundSet = {
  id: string;
  kind: "click" | "error";
  name: string;
  files: string[];
};

export const SOUND_SETS: readonly SoundSet[] = manifest as SoundSet[];
export const CLICK_SETS = SOUND_SETS.filter((s) => s.kind === "click");
export const ERROR_SETS = SOUND_SETS.filter((s) => s.kind === "error");

const urls = import.meta.glob<string>("../assets/sounds/*/*.wav", {
  query: "?url",
  import: "default",
  eager: true,
});

export function soundUrl(setId: string, file: string): string | undefined {
  return urls[`../assets/sounds/${setId}/${file}`];
}

export type SoundConfig = { click: string; error: string; volume: number };

let config: SoundConfig = { click: "off", error: "off", volume: 0.5 };
let ctx: AudioContext | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();

function audio(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null;
  ctx ??= new AudioContext();
  return ctx;
}

function buffer(url: string): Promise<AudioBuffer | null> {
  let b = buffers.get(url);
  if (!b) {
    const ac = audio();
    b = ac
      ? fetch(url)
          .then((r) => r.arrayBuffer())
          .then((data) => ac.decodeAudioData(data))
          .catch(() => null)
      : Promise.resolve(null);
    buffers.set(url, b);
  }
  return b;
}

function preload(setId: string): void {
  const set = SOUND_SETS.find((s) => s.id === setId);
  for (const f of set?.files ?? []) {
    const url = soundUrl(setId, f);
    if (url) void buffer(url);
  }
}

/** What the typing sounds are; decodes the chosen sets ahead of the first key. */
export function configureSounds(next: SoundConfig): void {
  config = next;
  if (next.volume > 0) {
    preload(next.click);
    preload(next.error);
  }
}

/** Plays a random file of a set (sets alternate files like Monkeytype's). */
export function playSound(
  setId: string,
  volume: number,
  rnd: () => number = Math.random,
): void {
  if (setId === "off" || volume <= 0) return;
  const set = SOUND_SETS.find((s) => s.id === setId);
  if (!set || set.files.length === 0) return;
  const file = set.files[Math.floor(rnd() * set.files.length)]!;
  const url = soundUrl(setId, file);
  if (!url) return;
  devHandle.sounds = [...devHandle.sounds.slice(-49), `${setId}/${file}`];
  const ac = audio();
  if (!ac) return;
  if (ac.state === "suspended") void ac.resume();
  void buffer(url).then((b) => {
    if (!b) return;
    const source = ac.createBufferSource();
    const gain = ac.createGain();
    gain.gain.value = volume;
    source.buffer = b;
    source.connect(gain).connect(ac.destination);
    source.start();
  });
}

export const playClick = () => playSound(config.click, config.volume);
export const playError = () => playSound(config.error, config.volume);
