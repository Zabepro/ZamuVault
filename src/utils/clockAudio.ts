let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
}

export function unlockClockAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

/**
 * Synthesizes a realistic mechanical watch/clock tick-tock impulse using Web Audio API.
 * Requires no external audio assets. `delaySeconds` is when the tick must be heard: the time the sound
 * needs to reach the speakers is taken off, so it lands together with the movement on screen.
 */
export function playClockTick(remainingSeconds: number, delaySeconds = 0): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  if (ctx.state !== 'running') return;

  const now = ctx.currentTime + Math.max(0, delaySeconds - (ctx.outputLatency || ctx.baseLatency || 0));
  const isTick = remainingSeconds % 2 === 0;
  const isUrgent = remainingSeconds <= 5;

  // Sharp mechanical escapement click (short filtered noise burst)
  const bufferSize = Math.floor(ctx.sampleRate * 0.022);
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    const env = Math.exp(-i / (ctx.sampleRate * 0.004));
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(isTick ? 2400 : 1850, now);
  filter.Q.setValueAtTime(3.2, now);

  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(isUrgent ? 0.34 : 0.24, now);
  clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

  noise.connect(filter);
  filter.connect(clickGain);
  clickGain.connect(ctx.destination);
  noise.start(now);

  // Subtle resonant body pulse ("tick" vs lower "tock")
  const osc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(isTick ? 1180 : 860, now);
  osc.frequency.exponentialRampToValueAtTime(isTick ? 540 : 410, now + 0.028);

  bodyGain.gain.setValueAtTime(isUrgent ? 0.14 : 0.09, now);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

  osc.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.032);

  // Gentle alert chime on final 3 seconds
  if (remainingSeconds <= 3 && remainingSeconds > 0) {
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(remainingSeconds === 1 ? 1046.5 : 880, now + 0.04);
    chimeGain.gain.setValueAtTime(0.06, now + 0.04);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    chime.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chime.start(now + 0.04);
    chime.stop(now + 0.2);
  }
}
