(() => {
  "use strict";

  const { DEG, clamp, dot, wrap, position, angles } = SkyRange;
  const minPoints = 2;
  const maxPoints = 10;
  const subdivisions = 8;
  const maxSegments = (maxPoints - 1) * subdivisions;
  const edgeWidth = Math.tan(0.35 * DEG);
  const initial = [[-68, 11], [-35, 20], [0, 11], [31, 27], [66, 15]];
  const direction = ({ yaw, pitch }) => position(yaw * DEG, pitch * DEG);
  const minimumDot = Math.cos(0.25 * DEG);
  const cache = new WeakMap();

  function normalize(input, fallback = initial.map(([yaw, pitch]) => ({ yaw, pitch }))) {
    const points = [];
    if (Array.isArray(input)) {
      for (const point of input) {
        if (!Number.isFinite(point?.yaw) || !Number.isFinite(point?.pitch)) continue;
        const yaw = point.yaw >= -180 && point.yaw < 180 ? point.yaw : wrap(point.yaw + 180, 360) - 180;
        const next = { yaw, pitch: clamp(point.pitch, -90, 90) };
        if (points.length && dot(direction(points.at(-1)), direction(next)) > minimumDot) continue;
        points.push(next);
        if (points.length === maxPoints) break;
      }
    }
    return points.length >= minPoints ? points : fallback;
  }

  const unit = vector => {
    const length = Math.hypot(...vector);
    return vector.map(value => value / length);
  };
  const cross = ([ax, ay, az], [bx, by, bz]) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  const arcLength = (a, b) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));

  function midpoint(a, b) {
    const sum = a.map((value, i) => value + b[i]);
    if (Math.hypot(...sum) > 1e-8) return unit(sum);
    return SkyRange.frame({ ...angles(a), roll: 0 }).east;
  }

  function geometry(points) {
    if (cache.has(points)) return cache.get(points);
    const control = points.map(direction);
    const knots = [control[0]];
    const steps = [];
    for (let i = 1; i < control.length; i++) {
      const a = control[i - 1];
      const b = control[i];
      const split = dot(a, b) < -0.5;
      if (split) {
        knots.push(midpoint(a, b));
        steps.push(subdivisions / 2);
      }
      knots.push(b);
      steps.push(split ? subdivisions / 2 : subdivisions);
    }
    // Project the cubic tangents onto the sphere and limit them by the shorter adjacent arc.
    const tangents = knots.map((p, i) => {
      const a = knots[Math.max(0, i - 1)];
      const b = knots[Math.min(knots.length - 1, i + 1)];
      const delta = b.map((value, j) => value - a[j]);
      const radial = dot(delta, p);
      const tangent = delta.map((value, j) => value - radial * p[j]);
      const limit = Math.min(i > 0 ? arcLength(p, a) : Infinity,
        i < knots.length - 1 ? arcLength(p, b) : Infinity);
      const length = Math.hypot(...tangent);
      return length > limit ? tangent.map(value => value * limit / length) : tangent;
    });
    const samples = [knots[0]];
    for (let i = 1; i < knots.length; i++) {
      const a = knots[i - 1];
      const b = knots[i];
      const intervals = steps[i - 1];
      for (let step = 1; step <= intervals; step++) {
        const t = step / intervals;
        const blend = t * t * (3 - 2 * t);
        samples.push(unit(a.map((value, j) => (1 - blend) * value + blend * b[j]
          + t * (1 - t) * ((1 - t) * tangents[i - 1][j] - t * tangents[i][j]))));
      }
    }
    let length = 0;
    const segments = [];
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1];
      const b = samples[i];
      const arc = arcLength(a, b);
      if (arc < 1e-8) continue;
      segments.push({ a, b, start: length });
      length += arc;
    }
    const path = { samples, segments, length };
    cache.set(points, path);
    return path;
  }

  function contains(path, ray, [lower, upper], eye, baseOffset) {
    const horizontal = Math.hypot(ray[0], ray[2]);
    if (horizontal <= 1e-7) return false;
    const [x, z] = [ray[0] / horizontal, ray[2] / horizontal];
    const pitch = Math.atan2(ray[1], horizontal);
    const lateral = point => x * point[2] - z * point[0];
    for (const segment of path.segments) {
      const a = eye ? segment.a.map((value, i) => value - eye[i]) : segment.a;
      const b = eye ? segment.b.map((value, i) => value - eye[i]) : segment.b;
      const from = lateral(a);
      const to = lateral(b);
      const crossing = (from < 0) !== (to < 0);
      if (!crossing && Math.abs(a[0] * b[2] - a[2] * b[0]) >= edgeWidth * (a[0] * b[0] + a[2] * b[2])) continue;
      const t = crossing ? from / (from - to) : 0.5;
      const base = a.map((value, i) => value + (b[i] - value) * t);
      const forward = x * base[0] + z * base[2];
      if (forward <= 1e-7 || (!crossing && Math.abs(lateral(base)) >= edgeWidth * forward)) continue;
      const offset = eye ? forward * ray[1] / horizontal - base[1]
          - (baseOffset?.(segment.start + (segment.end - segment.start) * t) ?? 0)
        : pitch - Math.atan2(base[1], Math.hypot(base[0], base[2]));
      if (offset >= lower && offset <= upper) return true;
    }
    return false;
  }

  globalThis.SkyAuroraPath = Object.freeze({ normalize, direction, geometry, midpoint, contains, minPoints, maxPoints, maxSegments, edgeWidth });
})();
