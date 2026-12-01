export class OrchardSound {
  constructor() { this.context = null; this.muted = false; this.nextAmbient = 0; }
  wake() {
    if (!this.context) this.context = new AudioContext();
    if (this.context.state === 'suspended') this.context.resume();
  }
  tone(frequency, seconds, volume = 0.04, shape = 'sine', slide = 1) {
    if (this.muted || !this.context) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, frequency * slide), now + seconds);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.01);
  }
  play(event) {
    if (event === 'gather') { this.tone(570, 0.13, 0.035, 'triangle', 1.5); }
    if (event === 'build') { this.tone(220, 0.5, 0.045); setTimeout(() => this.tone(330, 0.6, 0.035), 100); }
    if (event === 'attack') this.tone(130, 0.15, 0.025, 'triangle', 0.35);
    if (event === 'hurt') this.tone(87, 0.22, 0.055, 'sawtooth', 0.45);
    if (event === 'eat') this.tone(390, 0.18, 0.025, 'triangle', 0.8);
    if (event === 'bell') { this.tone(440, 1.5, 0.055); this.tone(887, 0.8, 0.018); }
    if (event === 'crown-warning') { this.tone(110, 0.85, 0.055, 'triangle'); this.tone(221, 0.7, 0.028); }
    if (event === 'crown-stomp') { this.tone(73, 0.4, 0.05, 'triangle', 0.5); this.tone(146, 0.25, 0.024, 'triangle', 0.6); }
  }
  ambience(state) {
    if (!this.context || this.muted || state.time < this.nextAmbient) return;
    this.nextAmbient = state.time + 7;
    const notes = state.night > 0.5 ? [110, 165, 196] : [220, 293.66, 330];
    this.tone(notes[Math.floor(state.time / 7) % notes.length], 3.8, 0.012);
  }
}
