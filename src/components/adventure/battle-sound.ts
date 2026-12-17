/**
 * Flock & Fangs: Battle's sound effects, made on the spot with the Web Audio
 * API (no sound files): a little chime for trophies, coins for gold, a thunk
 * for building, a fanfare for a level, booms, crackles, a horn for a great
 * wave and a roar for Old Tusk. Kept quiet, and off with the 🔇 button (the
 * choice is remembered on this device).
 */

export type BattleSound = "trophy" | "coin" | "buy" | "build" | "level" | "boom" | "zap" | "magic" | "horn" | "roar" | "crash" | "down" | "win" | "lose";

const KEY = "battle-sound-off";
let audio: AudioContext | null = null;
let master: GainNode | null = null;
let off: boolean | null = null;
const last: Partial<Record<BattleSound, number>> = {};
/** The shortest gap between two of the same sound (busy fights stay bearable). */
const GAP: Partial<Record<BattleSound, number>> = { zap: 0.12, magic: 0.15, boom: 0.15, coin: 0.07, trophy: 0.06, crash: 0.3 };

export function soundOn(): boolean {
  if (off === null) {
    try {
      off = window.localStorage.getItem(KEY) === "1";
    } catch {
      off = false;
    }
  }
  return !off;
}

export function setSoundOn(on: boolean) {
  off = !on;
  try {
    window.localStorage.setItem(KEY, on ? "0" : "1");
  } catch {
    // Not remembered, but it still takes effect now.
  }
  if (on) context();
}

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audio) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      audio = new AC();
      master = audio.createGain();
      master.gain.value = 0.6;
      master.connect(audio.destination);
    } catch {
      return null;
    }
  }
  if (audio.state === "suspended") void audio.resume().catch(() => {});
  return audio;
}

function tone(a: AudioContext, freq: number, start: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(master!);
  o.start(start);
  o.stop(start + dur + 0.02);
}

function noise(a: AudioContext, start: number, dur: number, vol: number, cutoff: number) {
  const n = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, n, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = cutoff;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(master!);
  src.start(start);
  src.stop(start + dur + 0.02);
}

/** Play a sound now (nothing if sound is off, or the same sound played a moment ago). */
export function playSound(kind: BattleSound) {
  if (!soundOn()) return;
  const a = context();
  if (!a || !master) return;
  const now = a.currentTime;
  if ((last[kind] ?? -9) > now - (GAP[kind] ?? 0.05)) return;
  last[kind] = now;
  switch (kind) {
    case "trophy":
      tone(a, 988, now, 0.07, "square", 0.04);
      tone(a, 1480, now + 0.06, 0.12, "square", 0.04);
      break;
    case "coin":
      tone(a, 1250, now, 0.05, "triangle", 0.06);
      tone(a, 1660, now + 0.05, 0.1, "triangle", 0.05);
      break;
    case "buy":
      tone(a, 660, now, 0.07, "square", 0.04);
      tone(a, 990, now + 0.07, 0.11, "square", 0.04);
      break;
    case "build":
      noise(a, now, 0.07, 0.1, 900);
      tone(a, 150, now, 0.1, "sine", 0.12, 90);
      break;
    case "level":
      [523, 659, 784, 1047].forEach((f, i) => tone(a, f, now + i * 0.08, 0.16, "square", 0.04));
      break;
    case "boom":
      noise(a, now, 0.45, 0.22, 500);
      tone(a, 90, now, 0.4, "sine", 0.18, 40);
      break;
    case "zap":
      tone(a, 1800, now, 0.08, "sawtooth", 0.025, 300);
      break;
    case "magic":
      tone(a, 900, now, 0.18, "sine", 0.045, 1800);
      tone(a, 1350, now + 0.04, 0.16, "sine", 0.03, 2400);
      break;
    case "horn":
      tone(a, 220, now, 0.55, "sawtooth", 0.04);
      tone(a, 330, now + 0.05, 0.5, "sawtooth", 0.03);
      break;
    case "roar":
      noise(a, now, 0.8, 0.1, 300);
      tone(a, 110, now, 0.8, "sawtooth", 0.05, 60);
      break;
    case "crash":
      noise(a, now, 0.6, 0.16, 1200);
      tone(a, 70, now, 0.5, "sine", 0.14, 35);
      break;
    case "down":
      tone(a, 400, now, 0.35, "triangle", 0.06, 120);
      break;
    case "win":
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(a, f, now + i * 0.11, 0.2, "square", 0.04));
      break;
    case "lose":
      [392, 330, 262].forEach((f, i) => tone(a, f, now + i * 0.18, 0.26, "triangle", 0.06));
      break;
  }
}
