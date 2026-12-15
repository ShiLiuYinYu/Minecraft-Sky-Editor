(() => {
  "use strict";

  const { subdivisions, geometry, isPlane, planePath } = SkyAuroraPath;
  const { DEG, dot } = SkyRange;
  const plans = new WeakMap();
  const frames = new WeakMap();
  const length = v => Math.hypot(...v);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const scale = (a, k) => a.map(v => v * k);
  const unit = a => scale(a, 1 / length(a));
  const smooth = t => t * t * (3 - 2 * t);

  // Bake the rest curve and tangent bases once. Forge receives the same samples and limits.
  function plan(settings) {
    if (!settings?.auroraPath || !settings.motionMode || settings.motionMode === "fixed") return null;
    if (plans.has(settings)) return plans.get(settings);
    const plane = isPlane(settings);
    const samples = plane ? planePath(settings).samples : geometry(settings.auroraPath).samples;
    const distances = [0];
    for (let i = 1; i < samples.length; i++) {
      distances.push(distances[i - 1] + length(sub(samples[i], samples[i - 1])));
    }
    const anchors = settings.auroraPath.map((point, i) => {
      const { driftX, driftY, driftSpeed, driftSeed, driftFollow } = { ...settings, ...point.motion };
      const index = i * subdivisions;
      const origin = samples[index];
      const gap = Math.min(...[index - subdivisions, index + subdivisions].filter(j => samples[j])
        .map(j => length(sub(origin, samples[j]))));
      // Disjoint disks keep neighbouring anchors ordered even at maximum excursion.
      const factor = point.locked ? 0 : Math.min(plane ? settings.auroraPlaneRadius / 180 : DEG,
        0.4 * gap / Math.max(driftX, driftY, 1e-8));
      const { east, north } = SkyRange.frame({ ...point, roll: 0 });
      const up = plane ? SkyRange.position(point.yaw * DEG, 0, -1) : scale(north, -1);
      return { origin, x: scale(east, driftX * factor), y: scale(up, driftY * factor),
        s: distances[index] / Math.max(distances.at(-1), 1e-8), speed: driftSpeed, seed: driftSeed, follow: driftFollow };
    });
    const result = { plane, samples, anchors, mode: settings.motionMode };
    plans.set(settings, result);
    return result;
  }

  function lattice(index, seed) {
    let n = Math.imul(index, 0x9e3779b1) ^ Math.imul(seed, 0x85ebca77);
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
  }

  function noise(t, seed) {
    const i = Math.floor(t);
    const a = lattice(i, seed);
    return a + (lattice(i + 1, seed) - a) * smooth(t - i);
  }

  function component(mode, anchor, i, channel, seconds) {
    const { s, speed, follow } = anchor;
    const seed = anchor.seed + channel * 10007;
    const t = seconds * speed;
    const local = noise(t * 0.17, seed + 31 * i + 11);
    if (mode === "free") return local;
    const wave = Math.sin(6.28318530718 * (1.35 * s - t * 0.064 + seed * 0.037));
    const shared = mode === "wave" ? wave : 0.6 * noise(s * 1.7 - t * 0.068, seed + 23) + 0.4 * wave;
    return local + follow * (shared - local);
  }

  function offset(anchor, x, y, plane) {
    const d = Math.max(1, Math.hypot(x, y));
    const p = anchor.origin.map((v, j) => v + (x * anchor.x[j] + y * anchor.y[j]) / d);
    return plane ? p : unit(p);
  }

  function evaluate(settings, seconds) {
    const rest = plan(settings);
    if (!rest) return null;
    const cached = frames.get(settings);
    if (cached?.seconds === seconds) return cached;
    const { anchors, plane, mode } = rest;
    const shifts = anchors.map((anchor, i) => sub(offset(anchor, component(mode, anchor, i, 0, seconds),
      component(mode, anchor, i, 1, seconds), plane), anchor.origin));
    const segments = [];
    const samples = [];
    let total = 0;
    // Blend displacements, preserving the original spherical spline even on split long arcs.
    rest.samples.forEach((p, i) => {
      const k = Math.min(Math.floor(i / subdivisions), shifts.length - 2);
      const t = smooth(i / subdivisions - k);
      const moved = p.map((v, j) => v + (1 - t) * shifts[k][j] + t * shifts[k + 1][j]);
      const b = plane ? moved : unit(moved);
      const a = samples.at(-1);
      if (a) {
        const chord = length(sub(b, a));
        const distance = plane ? chord * Math.PI / settings.auroraPlaneRadius : 2 * Math.asin(Math.min(1, chord / 2));
        const start = total;
        total += distance;
        segments.push({ a, b, start, end: total });
      }
      samples.push(b);
    });
    const result = { samples, segments, length: total, seconds };
    frames.set(settings, result);
    return result;
  }

  function path(settings, seconds = 0) {
    return evaluate(settings, seconds) ?? (isPlane(settings) ? planePath(settings) : geometry(settings.auroraPath));
  }

  function animated(settings) {
    if (!settings.auroraPath) return false;
    return (settings.flowMode !== "natural" && settings.currentSpeed > 0) ||
      Boolean(plan(settings)?.anchors.some(a => a.speed > 0 && (dot(a.x, a.x) > 0 || dot(a.y, a.y) > 0)));
  }

  globalThis.SkyAuroraMotion = Object.freeze({ plan, path, offset, animated });
})();
