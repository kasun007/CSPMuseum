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
      if (focus) setFocus(null);                    // and ends a close-up
      turnView = null;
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
    bodyYaw = yaw; heading.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    camInit = false; apply(0);
  }
  function face(p, now) {
    const e = new THREE.Vector3(feet.x, feet.y + eyeHeight, feet.z);
    const d = new THREE.Vector3().subVectors(p, e);
    const ty = Math.atan2(-d.x, -d.z), tp = -Math.atan2(d.y, Math.hypot(d.x, d.z));   // pitch: positive looks down
    if (now) { yaw = ty; pitch = tp; } return { ty, tp };
  }
  /**
   * Travel along points (feet positions, the last is the destination) the way a person walks there: following the
   * route, steering round anything in the way (tables, cases, benches), speeding up gently and slowing for the last
   * metres; at the end face lookAt. Short trips are at walking pace; long ones (Go to, the tour) cruise faster.
   * locked: dragging to look does not cancel it.
   */
  /** turn (view and body) smoothly to look towards p, without moving */
  function lookTowards(p) { const r = face(p); turnView = { ty: r.ty, tp: THREE.MathUtils.clamp(r.tp, -0.15, 0.25) }; }
  function travel(points, { lookAt = null, speed = 2, locked = false, done = null } = {}) {
    turnView = null;
    turnTo = null;
    const pts = [feet.clone(), ...points.map(p => p.clone())];
    const end = pts[pts.length - 1];
    if (reduced) {   // reduced motion: arrive at once
      feet.copy(end); const g = collision.groundAt(feet.x, feet.z, end.y, 0.8); if (g !== null && Math.abs(g - end.y) < 0.8) feet.y = g;
      eyeY = feet.y + eyeHeight; vel.set(0, 0); glide = null;
      if (lookAt) face(lookAt, true); bodyYaw = yaw;
      camInit = false; done && done(); return;
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.3);
    const len = curve.getLength();
    // short trips at walking pace; from 8 m on, faster (up to 4 m/s, or the caller's speed for long trips)
    const cruise = len > 8 ? THREE.MathUtils.clamp(len / 6, WALK, Math.max(4, speed)) : WALK;
    glide = { curve, len, u: 0, v: Math.hypot(vel.x, vel.y), cruise, end, lookAt, locked, done, stuck: 0,
      endFace: lookAt ? face(lookAt) : null };
    vel.set(0, 0);
  }
  const angDiff = (a, b) => ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  const angLerp = (a, b, k) => a + angDiff(a, b) * k;
  // the visitor never walks backwards or crabs: the body turns towards the way to go first, and only moves as far as
  // it faces that way (align: 1 facing it … 0 side-on or away)
  function faceWay(dx, dz, dt) {
    const t = Math.atan2(-dx, -dz);
    bodyYaw = reduced ? t : angLerp(bodyYaw, t, Math.min(1, dt * 10));
    return Math.max(0, Math.cos(angDiff(bodyYaw, t)));
  }
  const STEER = [0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75];

  /** one step of `len` along dir (unit), sliding or steering round obstacles; returns the distance actually moved */
  function stepAlong(d, len, steer) {
    let use = d;
    if (collision.blocked(feet, d, len)) {
      use = null;
      if (steer) for (const a of STEER) { const c = Math.cos(a), s2 = Math.sin(a); tmp.set(d.x * c - d.z * s2, 0, d.x * s2 + d.z * c); if (!collision.blocked(feet, tmp, len)) { use = tmp.clone(); break; } }
      else {   // keys: slide along the wall
        const ax = new THREE.Vector3(Math.sign(d.x) || 1, 0, 0), az = new THREE.Vector3(0, 0, Math.sign(d.z) || 1);
        const mx = Math.abs(d.x) * len, mz = Math.abs(d.z) * len;
        const okX = mx > 1e-4 && !collision.blocked(feet, ax, mx), okZ = mz > 1e-4 && !collision.blocked(feet, az, mz);
        if (okX || okZ) use = new THREE.Vector3(okX ? d.x : 0, 0, okZ ? d.z : 0).normalize();
      }
      if (!use) return 0;
    }
    const nx = feet.x + use.x * len, nz = feet.z + use.z * len;
    const g = collision.groundAt(nx, nz, feet.y);
    // no floor there, a step too high, a drop (keep visitors on the ground), or a hall that has not loaded yet
    if (g === null || g - feet.y > 0.55 || feet.y - g > 0.6 || !canEnter(nx, nz)) return 0;
    feet.set(nx, g, nz); heading.copy(use);
    return len;
  }

  const WALK = 2.6, RUN = 5;   // m/s: a fast walk, and Shift
  const dir = new THREE.Vector3(), tmp = new THREE.Vector3(), heading = new THREE.Vector3(0, 0, -1), last = new THREE.Vector3();
  let bodyYaw = 0, speed = 0, turnTo = null, flip = null, turned = false, turnView = null;   // turnView: a smooth turn of the view (and body) to {ty, tp}   // turnTo: the way to face once arrived (an exhibit, a book)
  function update(dt) {
    moving = 0;
    last.copy(feet);
    if (glide) {
      const G = glide;
      // a "carrot" on the route about 1.2 m ahead of the visitor
      let carrot = G.curve.getPointAt(G.u);
      while (G.u < 1 && Math.hypot(carrot.x - feet.x, carrot.z - feet.z) < 1.2) { G.u = Math.min(1, G.u + 0.3 / Math.max(1, G.len)); carrot = G.curve.getPointAt(G.u); }
      const toEnd = Math.hypot(G.end.x - feet.x, G.end.z - feet.z);
      const want = Math.min(G.cruise, Math.max(0.3, toEnd * 1.3));   // slow down over the last metres
      G.v += (want - G.v) * Math.min(1, dt * 2.2);                     // and speed up gently
      dir.set(carrot.x - feet.x, 0, carrot.z - feet.z);
      const dl = dir.length();
      let moved = 0;
      if (dl > 0.01) {
        dir.divideScalar(dl);
        const align = faceWay(dir.x, dir.z, dt);
        const len = Math.min(G.v * dt, G.u >= 1 ? toEnd : Infinity) * align * align;
        moved = stepAlong(dir, len, true);
        if (!moved && collision.groundAt(feet.x + dir.x * len, feet.z + dir.z * len, feet.y) === null) {   // the floor ahead is not loaded yet: follow the route's own height
          const nx = feet.x + dir.x * len, nz = feet.z + dir.z * len;
          feet.set(nx, carrot.y, nz); heading.copy(dir); moved = len;
        }
      }
      G.stuck = moved < G.v * dt * 0.2 && Math.abs(angDiff(bodyYaw, Math.atan2(-dir.x, -dir.z))) < 0.5 ? G.stuck + dt : 0;
      // turn towards the way ahead; near the end, towards what is being visited
      const near = THREE.MathUtils.smoothstep(2.5 - toEnd, 0, 2.5);
      const ahead = Math.atan2(-heading.x, -heading.z);
      const ty = G.endFace ? angLerp(ahead, G.endFace.ty, near) : ahead;
      yaw = angLerp(yaw, ty, Math.min(1, dt * 3.5));
      pitch += ((G.endFace ? G.endFace.tp * near : 0) - pitch) * Math.min(1, dt * 3);
      if ((G.u >= 1 && toEnd < 0.06) || G.stuck > 1.5) {
        const d = G.done; glide = null; if (G.lookAt) { face(G.lookAt, true); turnTo = yaw; }
        d && d();
      }
    } else if (enabled) {
      let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
      let s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
      if (turnView) {   // turning to look somewhere (after a card is closed): eased, and any walking takes over
        if (Math.abs(f) > 0.05 || Math.abs(s) > 0.05 || keys.ArrowLeft || keys.ArrowRight || keys.KeyQ || keys.KeyE) turnView = null;
        else {
          const k = reduced ? 1 : Math.min(1, dt * 3.2);
          yaw = angLerp(yaw, turnView.ty, k); pitch += (turnView.tp - pitch) * k;
          bodyYaw = reduced ? yaw : angLerp(bodyYaw, yaw, Math.min(1, dt * 6)); turnTo = null;
          if (Math.abs(angDiff(yaw, turnView.ty)) < 0.01) { yaw = turnView.ty; turnView = null; }
        }
      }
      yaw += ((keys.ArrowLeft || keys.KeyQ ? 1 : 0) - (keys.ArrowRight || keys.KeyE ? 1 : 0)) * 1.6 * dt;
      if (focus && (Math.abs(f) > 0.05 || Math.abs(s) > 0.05)) setFocus(null);   // walking ends a close-up
      // back (S, ↓, the joystick pulled down): no walking backwards — the visitor turns round (the view with them),
      // then walks forward that way for as long as it is held
      const back = f < -0.3 && Math.abs(f) >= Math.abs(s);
      if (!back) turned = false;
      else if (!turned && flip === null) flip = yaw + Math.PI;
      if (flip !== null) {
        yaw = reduced ? flip : angLerp(yaw, flip, Math.min(1, dt * 6));
        bodyYaw = reduced ? yaw : angLerp(bodyYaw, yaw, Math.min(1, dt * 8));
        if (Math.abs(angDiff(yaw, flip)) < 0.06) { yaw = flip; flip = null; turned = true; }
        f = 0; s = 0;
      } else if (back) f = -f;
      const sp = keys.ShiftLeft || keys.ShiftRight ? RUN : WALK;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      let tx = (fx * f - fz * s), tz = (fz * f + fx * s);
      const tl = Math.hypot(tx, tz); if (tl > 1) { tx /= tl; tz /= tl; }
      if (tl > 0.01) { const a = faceWay(tx, tz, dt); tx *= a * a; tz *= a * a; }
      const acc = tl > 0.01 ? 4.5 : 7;   // speed up gently, stop a little quicker
      vel.x += (tx * sp - vel.x) * Math.min(1, dt * acc);
      vel.y += (tz * sp - vel.y) * Math.min(1, dt * acc);
      const v = vel.length();
      if (v > 0.02) {
        dir.set(vel.x / v, 0, vel.y / v);
        if (!stepAlong(dir, v * dt, false)) vel.multiplyScalar(0.3);
      } else { const g = collision.groundAt(feet.x, feet.z, feet.y); if (g !== null && Math.abs(g - feet.y) < 0.6) feet.y = g; }
    }
    // the speed actually walked (for the legs), and the body turning to face the way it goes
    const walked = Math.hypot(feet.x - last.x, feet.z - last.z) / Math.max(dt, 1e-3);
    speed += (walked - speed) * Math.min(1, dt * 10);
    if (speed > 0.15) { bodyYaw = angLerp(bodyYaw, Math.atan2(-heading.x, -heading.z), Math.min(1, dt * 7)); if (!glide) turnTo = null; }
    else if (turnTo !== null) bodyYaw = reduced ? turnTo : angLerp(bodyYaw, turnTo, Math.min(1, dt * 5));   // arrived: turn to face what was visited
    moving = Math.min(1.6, speed / WALK);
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
  // focus: a close-up of something (a CSP book): the camera eases to `pos` looking at `look`, and lets go as soon as the
  // visitor walks, uses the joystick or drags to look
  let focus = null; const shoulder = new THREE.Vector3(), shoulderLook = new THREE.Vector3(), fPos = new THREE.Vector3(), fLook = new THREE.Vector3();
  // opts: raw (exactly pos/look, not over the visitor's shoulder), snap (go there at once), rate (how fast it eases);
  // release: setFocus(null, { smooth: true }) eases back to the usual view instead of cutting to it
  function setFocus(pos, look, opts = {}) {
    if (!pos) {
      if (focus) { focus = null; if (opts.smooth && third) { camPos.copy(camera.position); camLook.copy(fLook); camInit = true; } else camInit = false; }
      return;
    }
    if (!focus || opts.snap) {
      if (opts.snap) { fPos.copy(pos); fLook.copy(look); }
      else { fPos.copy(camera.position); fLook.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3())); }
    }
    focus = { pos: pos.clone(), look: look.clone(), raw: !!opts.raw, rate: opts.rate || 4, size: opts.size || 0 };
  }
  /** where the camera sits when following the visitor (or their eyes, in eye view) */
  function chasePose(pos, look) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), base = eyeY - eyeHeight;
    if (!third) { pos.set(feet.x, eyeY, feet.z); look.set(feet.x + fx * 3, eyeY - pitch * 3, feet.z + fz * 3); return; }
    const up = THREE.MathUtils.clamp(0.75 + pitch * 1.6, 0.1, 2.4);
    pos.set(feet.x - fx * 3.3, base + 1.55 + up, feet.z - fz * 3.3);
    look.set(feet.x + fx * 3, base + 1.35 - pitch * 3, feet.z + fz * 3);
  }
  // zoom: the close-up narrows the lens when the visitor had to stop further back (chairs in the way), so the book stays large
  const baseFov = camera.fov; let zoom = 1, zoomTo = 1;
  function applyZoom(dt) {
    const z = reduced || !dt ? zoomTo : zoom + (zoomTo - zoom) * Math.min(1, dt * 4);
    if (Math.abs(z - zoom) > 1e-4 || camera.fov !== baseFov * z) { zoom = z; camera.fov = baseFov * zoom; camera.updateProjectionMatrix(); }
  }
  function apply(dt = 0) {
    zoomTo = 1;
    if (focus) {
      let tp = focus.pos, tl = focus.look;
      if (third && !focus.raw) {   // just beside the visitor's head: they are seen turned to it, and it fills the view
        const L = focus.look, ux = L.x - feet.x, uz = L.z - feet.z, ul = Math.hypot(ux, uz) || 1, dx = ux / ul, dz = uz / ul;
        const hy = feet.y + 1.6;
        tp = shoulder.set(feet.x - dx * 0.55 - dz * 0.7, Math.max(hy + 0.35, L.y + 0.55), feet.z - dz * 0.55 + dx * 0.7);
        tl = shoulderLook.copy(L);
        if (focus.size) {   // the lens: the object about 45% of the view's height
          const D = tp.distanceTo(L), want = 2 * Math.atan(focus.size / 0.45 / 2 / D) * 180 / Math.PI;
          zoomTo = THREE.MathUtils.clamp(want / baseFov, 0.3, 1);
        }
      }
      if (reduced || !dt) { fPos.copy(tp); fLook.copy(tl); }
      else { fPos.lerp(tp, 1 - Math.exp(-focus.rate * dt)); fLook.lerp(tl, 1 - Math.exp(-focus.rate * 1.25 * dt)); }
      camera.position.copy(fPos); camera.lookAt(fLook);
      applyZoom(dt);
      return;
    }
    applyZoom(dt);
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
    setFocus, chasePose, lookTowards, get focused() { return !!focus; },
    get destination() { return glide ? glide.end : null; },
    get moving() { return moving; }, get eyeY() { return eyeY; }, get speed() { return speed; }, get bodyYaw() { return bodyYaw; },
    get yaw() { return yaw; },
    set enabled(v) { enabled = v; },
  };
}
