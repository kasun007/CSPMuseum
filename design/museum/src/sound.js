// Sound for the museum walk — Web Audio, generated in the page (no audio files), first written for the earlier walkthrough. Off until the visitor turns it on; muted while the tab is hidden.
// Room tone and a reverb for each space (long in the rotunda and vestibule, short in the library, open outside),
// footsteps that match the floor, murmurs where other visitors are, a distant door now and then, a guard's steps,
// crickets and distant traffic outside (fading as the visitor goes in), and rain when it rains.
//
//   const snd = createSound({ space: () => 'hall', floor: () => 'stone', people: () => 3, doors: () => 1, rain: () => false });
//   snd.setOn(true); snd.tick(dt); snd.footstep(rate);

const SPACES = {
  outside: { ir: 'open', wet: 0.06, room: [600, 0.02], out: 1 },
  vestibule: { ir: 'long', wet: 0.38, room: [350, 0.03], out: 0 },
  rotunda: { ir: 'long', wet: 0.4, room: [420, 0.032], out: 0.1 },
  hall: { ir: 'hall', wet: 0.28, room: [300, 0.028], out: 0 },
  library: { ir: 'short', wet: 0.14, room: [220, 0.02], out: 0 },
};

function noiseBuf(c, sec, type) {
  const n = c.sampleRate * sec, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  let last = 0, b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    else if (type === 'pink') { b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
    else d[i] = w;
  }
  return b;
}
function makeIR(c, sec, pow) {
  const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, pow); }
  return b;
}
function cricketBuf(c) {
  const sr = c.sampleRate, n = sr * 4, b = c.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let t = Math.random() * 0.3;
    while (t < 3.8) {
      const f = 4300 + Math.random() * 600, pulses = 3 + Math.floor(Math.random() * 3), amp = 0.15 + Math.random() * 0.25;
      for (let p = 0; p < pulses; p++) { const s0 = Math.floor((t + p * 0.035) * sr), len = Math.floor(0.02 * sr); for (let i = 0; i < len && s0 + i < n; i++) d[s0 + i] += Math.sin(2 * Math.PI * f * i / sr) * Math.sin(Math.PI * i / len) * amp; }
      t += 0.25 + Math.random() * 0.6;
    }
  }
  return b;
}

export function createSound(src) {
  const A = { ctx: null, on: false, vol: 0.7, space: '', useA: true, L: {}, irs: {}, nextDoor: 18, nextGuard: 28 };
  try { const v = localStorage.getItem('csp-volume'); if (v !== null) A.vol = Math.max(0, Math.min(1, +v)); } catch (e) {}

  function layer(buf, type, freq, q = 0.7, toSend = false) {
    const c = A.ctx, s = c.createBufferSource(); s.buffer = buf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = 0; s.connect(f).connect(g); g.connect(A.bus); if (toSend) g.connect(A.send);
    s.start(0, Math.random() * buf.duration); return { s, f, g };
  }
  function wobble(L, rate, depth) {
    const c = A.ctx, am = c.createGain(); am.gain.value = 1 - depth; L.f.disconnect(); L.f.connect(am).connect(L.g);
    const o = c.createOscillator(); o.frequency.value = rate; const og = c.createGain(); og.gain.value = depth; o.connect(og).connect(am.gain); o.start(); return L;
  }
  function init() {
    if (A.ctx) return true;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    const c = A.ctx = new C();
    A.master = c.createGain(); A.master.gain.value = 0; A.master.connect(c.destination);
    A.bus = c.createGain(); A.bus.connect(A.master); A.send = c.createGain();
    A.convA = c.createConvolver(); A.convB = c.createConvolver(); A.wetA = c.createGain(); A.wetB = c.createGain(); A.wetA.gain.value = A.wetB.gain.value = 0;
    A.send.connect(A.convA); A.send.connect(A.convB); A.convA.connect(A.wetA).connect(A.master); A.convB.connect(A.wetB).connect(A.master);
    A.irs = { long: makeIR(c, 3.4, 2.2), hall: makeIR(c, 1.7, 2.6), short: makeIR(c, 0.55, 3), open: makeIR(c, 0.3, 4) };
    A.white = noiseBuf(c, 2, 'white'); A.brown = noiseBuf(c, 4, 'brown'); A.pink = noiseBuf(c, 4, 'pink');
    const L = A.L;
    L.room = layer(A.brown, 'lowpass', 300); L.traffic = wobble(layer(A.brown, 'lowpass', 170), 0.06, 0.5); L.crickets = layer(cricketBuf(c), 'highpass', 2000);
    L.mur1 = wobble(layer(A.pink, 'bandpass', 460, 0.9, true), 3.1, 0.6); L.mur2 = wobble(layer(A.pink, 'bandpass', 950, 1.2, true), 4.3, 0.6);
    L.rainOut = layer(A.pink, 'highpass', 420); L.rainIn = layer(A.pink, 'lowpass', 750, 0.7, true);
    return true;
  }
  function setIR(kind, wet) {
    const c = A.ctx, t = c.currentTime; A.useA = !A.useA;
    const [conv, wg, old] = A.useA ? [A.convA, A.wetA, A.wetB] : [A.convB, A.wetB, A.wetA];
    conv.buffer = A.irs[kind]; wg.gain.setTargetAtTime(wet, t, 0.25); old.gain.setTargetAtTime(0, t, 0.25);
  }
  // one footstep: a filtered click for the sole and a low thump for the heel (and a splash on wet paving)
  function footstep(rate, o = {}) {
    if (!A.on || !A.ctx) return;
    const c = A.ctx, t = c.currentTime, m = o.mat || src.floor(), P = { stone: [2100, 0.9, 0.085, 0.55], wood: [700, 1.3, 0.11, 0.6], carpet: [380, 0.7, 0.07, 0.32], wet: [1800, 0.8, 0.09, 0.5] }[m];
    const v = (0.35 + 0.4 * Math.min(1, rate / 1.5)) * P[3] * (0.85 + Math.random() * 0.3) * (o.gain || 1);
    let out = A.bus;
    if (o.pan !== undefined) { const pn = c.createStereoPanner(); pn.pan.value = o.pan; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(pn).connect(A.bus); out = lp; }
    const s = c.createBufferSource(); s.buffer = A.white; const bp = c.createBiquadFilter(); bp.type = m === 'carpet' ? 'lowpass' : 'bandpass'; bp.frequency.value = P[0] * (0.9 + Math.random() * 0.2); bp.Q.value = P[1];
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + P[2]);
    s.connect(bp).connect(g); g.connect(out); g.connect(A.send); s.start(t, Math.random() * 1.5, P[2] + 0.05);
    const th = c.createBufferSource(); th.buffer = A.brown; const lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = m === 'wood' ? 160 : 120;
    const g2 = c.createGain(); g2.gain.setValueAtTime(v * 0.9, t); g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.07); th.connect(lp2).connect(g2).connect(out); th.start(t, Math.random() * 3, 0.1);
    if (m === 'wet') {
      const sp = c.createBufferSource(); sp.buffer = A.white; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3500;
      const g3 = c.createGain(); g3.gain.setValueAtTime(0, t + 0.01); g3.gain.linearRampToValueAtTime(v * 0.35, t + 0.02); g3.gain.exponentialRampToValueAtTime(0.0005, t + 0.16);
      sp.connect(hp).connect(g3).connect(out); sp.start(t, Math.random(), 0.2);
    }
  }
  function distantDoor() {
    const c = A.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = A.brown;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.7);
    const pn = c.createStereoPanner(); pn.pan.value = Math.random() * 1.6 - 0.8; s.connect(lp).connect(g).connect(pn); pn.connect(A.send);
    const d = c.createGain(); d.gain.value = 0.25; pn.connect(d).connect(A.bus); s.start(t, Math.random() * 3, 0.8);
  }
  function guardSteps() { const pan = Math.random() * 1.6 - 0.8; for (let i = 0; i < 8; i++) setTimeout(() => footstep(0.8, { mat: 'stone', gain: 0.28, pan }), i * 850); }

  function tick(dt) {
    if (!A.on || !A.ctx || A.ctx.state !== 'running') return;
    const c = A.ctx, t = c.currentTime, sp = src.space(), S = SPACES[sp], L = A.L, set = (pr, v, tc = 0.4) => pr.setTargetAtTime(v, t, tc);
    if (sp !== A.space) { A.space = sp; setIR(S.ir, S.wet); }
    set(L.room.f.frequency, S.room[0], 0.8); set(L.room.g.gain, S.room[1], 0.8);
    const out = sp === 'vestibule' ? src.doors() * 0.35 : S.out;   // the forecourt fades as the doors close behind the visitor
    set(L.crickets.g.gain, out * 0.05 * src.night(), 0.6); set(L.traffic.g.gain, out * 0.06, 0.6);
    const n = sp === 'outside' ? 0 : src.people();
    set(L.mur1.g.gain, Math.min(1, n / 5) * 0.035, 1); set(L.mur2.g.gain, Math.min(1, n / 5) * 0.025, 1);
    const r = src.rain();
    set(L.rainOut.g.gain, r ? (sp === 'outside' ? 0.09 : sp === 'vestibule' ? 0.03 : 0) : 0, 0.8);
    set(L.rainIn.g.gain, r && ['hall', 'rotunda', 'library'].includes(sp) ? 0.05 : 0, 0.8);
    if (sp !== 'outside') {
      A.nextDoor -= dt; A.nextGuard -= dt;
      if (A.nextDoor <= 0) { A.nextDoor = 25 + Math.random() * 35; distantDoor(); }
      if (A.nextGuard <= 0) { A.nextGuard = 30 + Math.random() * 40; if (sp === 'hall') guardSteps(); }
    }
    set(A.master.gain, A.vol * 0.9, 0.1);
  }
  function setOn(on) {
    A.on = on;
    if (on) { if (!init()) { A.on = false; return false; } A.space = ''; A.ctx.resume(); A.master.gain.setTargetAtTime(A.vol * 0.9, A.ctx.currentTime, 0.1); }
    else if (A.ctx) { A.master.gain.setTargetAtTime(0, A.ctx.currentTime, 0.08); setTimeout(() => { if (!A.on && A.ctx) A.ctx.suspend(); }, 400); }
    return A.on;
  }
  function setVolume(v) { A.vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('csp-volume', String(A.vol)); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (!A.ctx) return; if (document.hidden) A.ctx.suspend(); else if (A.on) A.ctx.resume(); });
  return {
    tick, footstep, setOn, setVolume,
    get on() { return A.on; }, get volume() { return A.vol; },
    get state() { return A.ctx ? A.ctx.state : 'none'; },
  };
}
