// The hand on the record. While somebody holds a record, throws it back, runs it backwards or lets it run down, its sound comes from
// here instead of from the stretcher (js/vendor/stretch.js): a small copy of the recording, one channel at half the
// samples, read at whatever speed the record is moved, forwards or backwards, and as high or low as that makes it.
//
//   { load: Int16Array, rate }   the copy, and how many samples it has to a second
//   { more: Int16Array, at }     a further part of it, for a recording that is still being made
//   { hold: seconds }            a hand is on it, at this second of the recording
//   { to: seconds }              the hand has moved it there; the record follows as a heavy thing does
//   { go: speed, until }         let go: it runs at this speed until a moment of the clock, then the stretcher has it again
//   { run: speed, from, was, until }  turned round: after it ran at `was` it runs by itself from there, backwards below nought, until a moment of the clock or its end
//   { spin: seconds, from }      thrown backwards from there; it slows down and is gone after so many seconds
//   { brake: seconds, from, speed }  the motor is switched off: it runs down and stops
//   { loud: { drums, music } }   how loud the drums in it are, and everything else in it
//   { drums: Int16Array, from }  the drums of a part of it, as the copy itself is
//   { stop: true }
// It answers { at, speed } about thirty times a second while it sounds, so the page can draw the record where it is; `end` says
// that one that ran backwards is at its beginning.
class Platter extends AudioWorkletProcessor {
  constructor() {
    super();
    Object.assign(this, { data: null, beat: null, music: 1, over: 0, rate: 22050, mode: "", at: 0, to: 0, speed: 0, gain: 0, t0: 0, long: 1, from: 1, until: 0, told: 0 });
    this.port.onmessage = ({ data: m }) => {
      if (m.load) { this.data = m.load; this.beat = null; this.rate = m.rate; this.mode = ""; }
      else if (m.loud) { this.music = m.loud.music; this.over = m.loud.drums - m.loud.music; }
      else if (m.drums) { if (this.data) (this.beat ??= new Int16Array(this.data.length)).set(m.drums.subarray(0, Math.max(0, this.data.length - m.from)), m.from); }
      else if (m.more) this.data?.set(m.more, m.at);
      else if ("hold" in m) { this.at = this.to = m.hold; this.speed = 0; this.mode = "hold"; }
      else if ("to" in m) this.to = m.to;
      else if ("go" in m) { this.from = m.go; this.until = m.until; this.mode = "go"; }
      else if ("run" in m) { this.at = m.from; this.speed = m.was; this.from = m.run; this.until = m.until ?? Infinity; this.mode = "run"; }
      else if ("spin" in m) { this.at = m.from; this.t0 = currentTime; this.long = m.spin; this.mode = "spin"; }
      else if ("brake" in m) { this.at = m.from; this.t0 = currentTime; this.long = m.brake; this.from = m.speed; this.mode = "brake"; }
      else if (m.stop) this.mode = "";
    };
  }
  sample(x) {
    const d = this.data, i = Math.floor(x);
    if (i < 1 || i + 2 >= d.length) return 0;
    const f = x - i;
    let a = d[i - 1], b = d[i], c = d[i + 1], e = d[i + 2];
    if (this.beat && (this.over || this.music !== 1)) {
      const h = this.beat, m = this.music, o = this.over;
      a = m * a + o * h[i - 1]; b = m * b + o * h[i]; c = m * c + o * h[i + 1]; e = m * e + o * h[i + 2];
    }
    return (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a)))) / 32768;
  }
  process(_, [out]) {
    if (!this.data || (!this.mode && this.gain < 1e-4)) return true;
    const n = out[0].length, dt = 1 / sampleRate;
    for (let k = 0; k < n; k++) {
      const t = currentTime + k * dt;
      let want = 0, loud = 1;
      if (this.mode === "hold") want = Math.max(-14, Math.min(14, (this.to - this.at) / 0.03));
      else if (this.mode === "go") { want = this.from; if (t >= this.until) this.mode = ""; }
      else if (this.mode === "run") {
        want = this.from;
        if (t >= this.until) this.mode = "";
        else if (this.from < 0 && this.at <= 0) { this.mode = ""; this.port.postMessage({ at: 0, speed: 0, end: true }); }
      }
      else if (this.mode === "spin") { const p = (t - this.t0) / this.long; want = p < 0.06 ? 1 - p * 110 : -5.6 * Math.pow(Math.max(0, 1 - p), 1.6); loud = Math.min(1, (1 - p) * 3); if (p >= 1) this.mode = ""; }
      else if (this.mode === "brake") { const p = (t - this.t0) / this.long; want = this.from * Math.max(0, 1 - p); if (p >= 1) this.mode = ""; }
      // a heavy thing that is turned round takes a moment for it, and that is heard
      this.speed += (want - this.speed) * (this.mode === "hold" ? 0.0022 : this.mode === "run" ? 0.0004 : 0.004);
      this.at += this.speed * dt;
      // a record that stands still makes no sound, and one that is given back fades out under the stretcher
      const on = this.mode ? loud * Math.min(1, Math.abs(this.speed) * 6) : 0;
      this.gain += (on - this.gain) * 0.006;
      const v = this.sample(this.at * this.rate) * this.gain;
      for (const c of out) c[k] = v;
    }
    if (this.mode && currentTime - this.told > 0.03) { this.told = currentTime; this.port.postMessage({ at: this.at, speed: this.speed }); }
    return true;
  }
}
registerProcessor("klangy-platter", Platter);
