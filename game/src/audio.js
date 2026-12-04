// STARFALL SURVEY — synthesised sound.
// Every sound is a small WebAudio oscillator phrase, no audio files: a low
// thrust hum while the engine burns, rising blips while scanning, a chime
// when a planet is charted and an arpeggio when the survey completes.
// Safe to call before any gesture: the context starts on first interaction.
export function createAudio() {
  return { context: null, thrustNodes: null, master: null, muted: false };
}

function ensureContext(audio) {
  if (audio.context) return audio.context;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audio.context = new Ctor();
  audio.master = audio.context.createGain();
  audio.master.gain.value = 0.5;
  audio.master.connect(audio.context.destination);
  return audio.context;
}

/** Start the engine hum (call every frame while thrusting; it self-manages). */
export function setThrustHum(audio, on) {
  if (audio.muted) on = false;
  const context = ensureContext(audio);
  if (!context) return;
  if (on && !audio.thrustNodes) {
    const osc = context.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 62;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = context.createGain();
    gain.gain.value = 0.0;
    gain.gain.linearRampToValueAtTime(0.12, context.currentTime + 0.15);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    osc.start();
    audio.thrustNodes = { osc, gain };
  } else if (!on && audio.thrustNodes) {
    const nodes = audio.thrustNodes;
    audio.thrustNodes = null;
    nodes.gain.gain.linearRampToValueAtTime(0.0, context.currentTime + 0.12);
    nodes.osc.stop(context.currentTime + 0.15);
  }
}

/** One short blip at a frequency, for scan ticks and interface sounds. */
export function playBlip(audio, frequency, duration, volume) {
  if (audio.muted) return;
  const context = ensureContext(audio);
  if (!context) return;
  const osc = context.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume || 0.18, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start();
  osc.stop(context.currentTime + duration + 0.02);
}

/** Two-note chime when a planet is charted or an anomaly surveyed. */
export function playDiscoveryChime(audio) {
  playBlip(audio, 523, 0.35, 0.22);
  window.setTimeout(() => playBlip(audio, 784, 0.5, 0.22), 120);
}

/** Rising arpeggio when the whole survey is complete. */
export function playMissionFanfare(audio) {
  [523, 659, 784, 1047].forEach((frequency, index) => {
    window.setTimeout(() => playBlip(audio, frequency, 0.5, 0.24), index * 140);
  });
}

/** Silence everything (M key). */
export function setMuted(audio, muted) {
  audio.muted = muted;
  if (muted) setThrustHum(audio, false);
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}
