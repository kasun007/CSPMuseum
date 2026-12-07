// First-person movement: smooth acceleration and deceleration, a gentle head-bob, collisions, smooth step-up
// (the entrance steps), the eye at eyeHeight above the ground. Desktop: W A S D / arrows, drag to look.
// Touch: a joystick on the left, drag to look on the right. A click or tap without dragging is passed to onTap.
// travel(): glide along an eased path (no jumps), turning to face a target.
import * as THREE from 'three';

export function createControls({ camera, canvas, collision, eyeHeight = 1.6, touch, reduced, onTap, onStep, canEnter = () => true }) {
  const feet = new THREE.Vector3();            // the visitor's feet
  let yaw = 0, pitch = 0, eyeY = 0, bob = 0, bobAmt = 0, stride = 0;
  const vel = new THREE.Vector2();             // m/s on the ground (x, z)
  const keys = {};
  const joy = { x: 0, y: 0 };
  let glide = null, enabled = true, third = true, moving = 0;   // third: the camera follows the visitor from behind
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(); let camInit = false;

  // ---- input ----
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea')) return; keys[e.code] = true; if (/Arrow|Space/.test(e.code) && e.target === canvas) e.preventDefault(); });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    if (touch && e.pointerType === 'touch' && e.clientX < innerWidth * 0.35 && e.clientY > innerHeight * 0.55) return;   // the joystick side
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 6) {
      const k = e.pointerType === 'touch' ? 0.006 : 0.0042;
      yaw += dx * k; pitch = THREE.MathUtils.clamp(pitch + dy * k, -1.1, 1.1);
      if (glide && !glide.locked) glide = null;   // looking around stops a floor glide
    }
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = drag.moved < 8;
    drag = null;
    if (tap && onTap) onTap(e.clientX, e.clientY);
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { drag = null; });

  // touch joystick
  const joyEl = document.getElementById('joy'), knob = joyEl && joyEl.firstElementChild;
  if (touch && joyEl) {
    joyEl.hidden = false;
    let jid = null;
    const set = e => {
      const r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let x = (e.clientX - cx) / (r.width / 2), y = (e.clientY - cy) / (r.height / 2);
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      joy.x = x; joy.y = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`;
    };
    joyEl.addEventListener('pointerdown', e => { jid = e.pointerId; joyEl.setPointerCapture(jid); set(e); glide = null; });
    joyEl.addEventListener('pointermove', e => { if (e.pointerId === jid) set(e); });
    const off = e => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; knob.style.transform = ''; };
    joyEl.addEventListener('pointerup', off); joyEl.addEventListener('pointercancel', off);
  }

  // ---- placing and travelling ----
  function place(pos, lookAt) {   // pos: an eye position (as in the content file) or feet
    feet.set(pos.x, pos.y - eyeHeight, pos.z);
    const g = collision.groundAt(feet.x, feet.z, feet.y + 0.3, 1.2);
    if (g !== null && Math.abs(g - feet.y) < 0.8) feet.y = g;
    eyeY = feet.y + eyeHeight; vel.set(0, 0); glide = null;
    if (lookAt) face(lookAt, true);
    camInit = false; apply(0);
  }
  function face(p, now) {
    const e = new THREE.Vector3(feet.x, feet.y + eyeHeight, feet.z);
    const d = new THREE.Vector3().subVectors(p, e);
    const ty = Math.atan2(-d.x, -d.z), tp = -Math.atan2(d.y, Math.hypot(d.x, d.z));   // pitch: positive looks down
    if (now) { yaw = ty; pitch = tp; } return { ty, tp };
  }
  /**
   * Glide along points (feet positions, the last is the destination), easing in and out; at the end face lookAt.
   * locked: dragging to look does not cancel it (the tour and Go to).
   */
  function travel(points, { lookAt = null, speed = 4, locked = false, done = null } = {}) {
    const pts = [feet.clone(), ...points.map(p => p.clone())];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.3);
    const len = curve.getLength();
    const dur = reduced ? 0.01 : THREE.MathUtils.clamp(len / speed, 0.6, 9);
    const start = face(lookAt || pts[pts.length - 1].clone().setY(feet.y + eyeHeight));
    glide = { curve, t: 0, dur, lookAt, locked, done, yaw0: yaw, pitch0: pitch, end: start };
  }
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const angLerp = (a, b, k) => { const d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };

  const WALK = 2.2, RUN = 4.2;
  const dir = new THREE.Vector3(), tmp = new THREE.Vector3();
  function update(dt) {
    moving = 0;
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / glide.dur);
      const k = ease(glide.t), p = glide.curve.getPointAt(k);
      const g = collision.groundAt(p.x, p.z, p.y, 0.7);
      feet.set(p.x, g !== null && Math.abs(g - p.y) < 0.8 ? g : p.y, p.z);   // the floor may not be loaded yet: keep the path's height
      // turn: towards the way ahead, then (in the second half) towards the target
      const ahead = glide.curve.getPointAt(Math.min(1, k + 0.05));
      const along = glide.t < 0.98 && ahead.distanceTo(p) > 0.05 ? Math.atan2(-(ahead.x - p.x), -(ahead.z - p.z)) : glide.end.ty;
      const w = THREE.MathUtils.smoothstep(glide.t, 0.45, 1);
      yaw = angLerp(yaw, angLerp(along, glide.end.ty, w), Math.min(1, dt * 5));
      pitch += ((glide.lookAt ? glide.end.tp * w : 0) - pitch) * Math.min(1, dt * 4);
      moving = glide.t < 1 ? Math.min(1, glide.curve.getLength() / glide.dur / WALK) : 0;
      if (glide.t >= 1) { const d = glide.done; if (glide.lookAt) face(glide.lookAt, true); glide = null; d && d(); }
    } else if (enabled) {
      const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
      const s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
      yaw += ((keys.ArrowLeft || keys.KeyQ ? 1 : 0) - (keys.ArrowRight || keys.KeyE ? 1 : 0)) * 1.7 * dt;
      const sp = keys.ShiftLeft || keys.ShiftRight ? RUN : WALK;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      let tx = (fx * f - fz * s), tz = (fz * f + fx * s);
      const tl = Math.hypot(tx, tz); if (tl > 1) { tx /= tl; tz /= tl; }
      const acc = tl > 0.01 ? 7 : 9;   // speed up a little slower than slowing down
      vel.x += (tx * sp - vel.x) * Math.min(1, dt * acc);
      vel.y += (tz * sp - vel.y) * Math.min(1, dt * acc);
      const v = vel.length();
      if (v > 0.02) {
        const step = v * dt;
        dir.set(vel.x / v, 0, vel.y / v);
        let mx = dir.x * step, mz = dir.z * step;
        if (collision.blocked(feet, dir, step)) {   // slide along the wall
          const ax = tmp.set(Math.sign(dir.x) || 1, 0, 0), az = new THREE.Vector3(0, 0, Math.sign(dir.z) || 1);
          const okX = Math.abs(mx) > 1e-4 && !collision.blocked(feet, ax, Math.abs(mx));
          const okZ = Math.abs(mz) > 1e-4 && !collision.blocked(feet, az, Math.abs(mz));
          mx = okX ? mx : 0; mz = okZ ? mz : 0;
          if (!okX && !okZ) { vel.multiplyScalar(0.2); }
        }
        const g = collision.groundAt(feet.x + mx, feet.z + mz, feet.y);
        // no floor there, a step too high, a drop (keep visitors on the ground), or a hall that has not loaded yet
        if (g === null || g - feet.y > 0.55 || feet.y - g > 0.6 || !canEnter(feet.x + mx, feet.z + mz)) { mx = 0; mz = 0; vel.multiplyScalar(0.2); }
        else feet.y = g;
        feet.x += mx; feet.z += mz;
        moving = Math.min(1.6, Math.hypot(mx, mz) / dt / WALK);
      } else { const g = collision.groundAt(feet.x, feet.z, feet.y); if (g !== null && Math.abs(g - feet.y) < 0.6) feet.y = g; }
    }
    // smooth step-up / step-down and the head-bob
    const target = feet.y + eyeHeight;
    eyeY += (target - eyeY) * Math.min(1, dt * (target > eyeY ? 10 : 14));
    if (Math.abs(target - eyeY) > 1.5) eyeY = target;
    bobAmt += ((reduced || third ? 0 : moving) - bobAmt) * Math.min(1, dt * 6);
    const prev = bob; bob += dt * 8.5 * Math.max(0.6, moving);
    if (moving > 0.1) { stride += dt; if (Math.floor(bob / Math.PI) !== Math.floor(prev / Math.PI) && onStep) onStep(moving); }
    apply(dt);
    return moving;
  }
  const head = new THREE.Vector3(), want = new THREE.Vector3(), aim = new THREE.Vector3();
  function apply(dt = 0) {
    if (!third) {
      const by = Math.sin(bob * 2) * 0.035 * bobAmt, bx = Math.cos(bob) * 0.022 * bobAmt;
      camera.position.set(feet.x + Math.cos(yaw) * bx, eyeY + by, feet.z - Math.sin(yaw) * bx);
      camera.rotation.set(-pitch, yaw, 0, 'YXZ');
      camInit = false;
      return;
    }
    // behind and a little above the visitor; looking down (pitch > 0) raises the camera, looking up lowers it
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), base = eyeY - eyeHeight;
    head.set(feet.x, base + 1.55, feet.z);
    const back = 3.3, up = THREE.MathUtils.clamp(0.75 + pitch * 1.6, 0.1, 2.4);
    want.set(feet.x - fx * back, base + 1.55 + up, feet.z - fz * back);
    // never through a wall: pull in to just short of whatever is between the head and the camera
    const clip = collision.clearance ? collision.clearance(head, want) : null;
    if (clip !== null) want.lerpVectors(head, want, Math.max(0.15, clip - 0.25) / head.distanceTo(want));
    aim.set(feet.x + fx * 3, base + 1.35 - pitch * 3, feet.z + fz * 3);
    if (!camInit || reduced) { camPos.copy(want); camLook.copy(aim); camInit = true; }
    else { const k = 1 - Math.exp(-10 * dt); camPos.lerp(want, k); camLook.lerp(aim, 1 - Math.exp(-12 * dt)); if (clip !== null) camPos.copy(want); }
    camera.position.copy(camPos); camera.lookAt(camLook);
  }

  return {
    feet, place, travel, face, update,
    get gliding() { return !!glide; }, stop() { glide = null; },
    get third() { return third; }, set third(v) { third = v; camInit = false; apply(0); },
    get moving() { return moving; }, get eyeY() { return eyeY; },
    get yaw() { return yaw; },
    set enabled(v) { enabled = v; },
  };
}
