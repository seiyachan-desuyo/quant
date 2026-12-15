// Embedded unedited Kevin MacLeod recordings, CC BY 4.0. Credits in Settings.
export const tracks = ["Carefree", "Life of Riley", "Easy Lemon"].map(
  (name) => ({ name }),
);
let ctx,
  bus,
  player,
  lastTap = -Infinity,
  index = -1;
export function unlock() {
  try {
    if (!ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      ctx = new AudioContextClass();
      bus = ctx.createGain();
      bus.gain.value = 0.25;
      bus.connect(ctx.destination);
      player = new Audio();
      player.loop = true;
      player.preload = "none";
      ctx.createMediaElementSource(player).connect(bus);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  } catch {}
}
export function setVolume(v) {
  if (bus) bus.gain.setTargetAtTime(v / 120, ctx.currentTime, 0.06);
}
export function tune(track) {
  if (!player) return;
  if (track < 0) {
    player.pause();
    return;
  }
  if (track !== index) {
    index = track;
    player.src = musicFiles[index];
  }
  player.play().catch(() => {});
}
export function note(hz = 440, duration = 0.08, vol = 0.022, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay,
    osc = ctx.createOscillator(),
    amp = ctx.createGain();
  osc.frequency.value = hz;
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(vol * 0.7, t + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.00001, t + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration);
}

export function buttonSound(kind) {
  if (!ctx || ctx.currentTime - lastTap < 0.045) return;
  lastTap = ctx.currentTime;
  const pitch = kind === "confirm" ? 510 : kind === "close" ? 300 : 390;
  // A low wooden body with a brief, quieter strike above it.
  note(pitch, 0.072, 0.058);
  note(pitch * 2.41, 0.025, 0.017);
  if (kind === "confirm") note(680, 0.095, 0.028, 0.027);
}
