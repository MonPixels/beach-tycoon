let actx: AudioContext | null = null;

export function beep(freq: number, dur = 0.07, muted = false): void {
  if (muted) return;
  try {
    actx = actx || new AudioContext();
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.value = 0.06;
    o.connect(g).connect(actx.destination);
    o.start();
    o.stop(actx.currentTime + dur);
  } catch { /* audio blocked or headless */ }
}
