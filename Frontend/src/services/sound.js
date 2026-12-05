export function playEmergencyChime(type = 'CRITICAL') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const phrase = [
      { freq: 987.77, offset: 0.0, duration: 0.095 },
      { freq: 987.77, offset: 0.18, duration: 0.095 },
      { freq: 987.77, offset: 0.36, duration: 0.095 },
      { freq: 987.77, offset: 0.54, duration: 0.095 },
      { freq: 1108.73, offset: 0.70, duration: 0.065 },
      { freq: 987.77, offset: 0.83, duration: 0.11 },
    ];
    const repeatCount = type === 'CRITICAL' ? 5 : 2;
    const phraseGap = 1.25;
    for (let rep = 0; rep < repeatCount; rep += 1) {
      const baseTime = now + rep * phraseGap;
      phrase.forEach(({ freq, offset, duration }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, baseTime + offset);
        gain.gain.setValueAtTime(0.0001, baseTime + offset);
        gain.gain.linearRampToValueAtTime(0.24, baseTime + offset + 0.01);
        gain.gain.setValueAtTime(0.24, baseTime + offset + duration - 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, baseTime + offset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(baseTime + offset);
        osc.stop(baseTime + offset + duration + 0.015);
      });
    }
  } catch (err) {
    console.warn('Audio blocked until interaction:', err);
  }
}
