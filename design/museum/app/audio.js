// Sound, synthesized with Web Audio (no sound files: none could be downloaded for this build; see audio/README.md).
// Outdoors: a light breeze and birdsong. Indoors: a soft room tone. Footsteps on stone or grass. Outdoors and
// indoors crossfade at the doors. Starts muted; turns on with the first click or tap (browsers require a gesture).
export function createAudio() {
  let ctx = null, master, outBus, inBus, on = false, armed = true, out = 1, nextBird = 0, ground = 'stone';

  function noiseBuffer(c, seconds, brown) {
    const b = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; d[i] = brown ? (last = (last + 0.02 * w) / 1.02) * 3.5 : w; }
    return b;
  }
  function loop(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    outBus = ctx.createGain(); inBus = ctx.createGain(); outBus.connect(master); inBus.connect(master);
    // breeze: noise through a slowly moving band-pass
    const breeze = loop(noiseBuffer(ctx, 4, false)), bp = ctx.createBiquadFilter(), bg = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.6; bg.gain.value = 0.05;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 0.035; lfo.connect(lg).connect(bg.gain); lfo.start();
    const lfo2 = ctx.createOscillator(), lg2 = ctx.createGain(); lfo2.frequency.value = 0.05; lg2.gain.value = 180; lfo2.connect(lg2).connect(bp.frequency); lfo2.start();
    breeze.connect(bp).connect(bg).connect(outBus);
    // room tone: deep, quiet brown noise
    const room = loop(noiseBuffer(ctx, 4, true)), lp = ctx.createBiquadFilter(), rg = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 220; rg.gain.value = 0.12;
    room.connect(lp).connect(rg).connect(inBus);
  }

  function chirp(t) {   // one small bird phrase: two to five quick rising/falling notes
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(outBus); }
    const n = 2 + Math.floor(Math.random() * 4), f0 = 2600 + Math.random() * 2400;
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * (0.09 + Math.random() * 0.05);
      o.type = 'sine';
      o.frequency.setValueAtTime(f0 * (0.9 + Math.random() * 0.2), s);
      o.frequency.exponentialRampToValueAtTime(f0 * (Math.random() < 0.5 ? 1.35 : 0.75), s + 0.07);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.03, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, s + 0.08);
      o.connect(g).connect(pan || outBus); o.start(s); o.stop(s + 0.1);
    }
  }

  function step(strength = 1) {
    if (!on || !ctx) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = stepBuf || (stepBuf = noiseBuffer(ctx, 0.2, false));
    f.type = 'bandpass'; f.frequency.value = ground === 'grass' ? 700 : 1500; f.Q.value = ground === 'grass' ? 0.5 : 1.4;
    const v = (ground === 'grass' ? 0.05 : 0.09) * Math.min(1.3, strength);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + (ground === 'grass' ? 0.12 : 0.07));
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 0.2);
  }
  let stepBuf = null;

  function setOn(v) {
    if (v && !ctx) init();
    on = v; armed = false;
    if (ctx) { if (v) ctx.resume(); master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.4); }
  }

  /** out: 0 (indoors) … 1 (outdoors); grass: walking on grass */
  function update(o, isGrass) {
    out = o; ground = isGrass ? 'grass' : 'stone';
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    outBus.gain.setTargetAtTime(out, t, 0.5); inBus.gain.setTargetAtTime(1 - out, t, 0.5);
    if (out > 0.2 && t > nextBird) { chirp(t + 0.05); nextBird = t + 0.8 + Math.random() * 2.6; }
  }

  return {
    setOn, update, step,
    get on() { return on; },
    /** the first click or tap anywhere turns the sound on (once) */
    firstGesture() { if (armed) setOn(true); },
  };
}
