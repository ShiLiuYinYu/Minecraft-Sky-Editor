(() => {
  "use strict";

  const DEG = Math.PI / 180;
  const TAU = 2 * Math.PI;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wrap = (value, period) => ((value % period) + period) % period;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const position = (yaw, pitch, radius = 1) => [
    radius * Math.sin(yaw) * Math.cos(pitch), radius * Math.sin(pitch), -radius * Math.cos(yaw) * Math.cos(pitch)
  ];
  const fields = Object.freeze({
    yaw: [-180, 180, 0.1], pitch: [-90, 90, 0.1], roll: [-180, 180, 0.1],
    start: [-180, 180, 0.1], sweep: [0.1, 360, 0.1], inner: [0, 180, 0.1], outer: [0, 180, 0.1],
    radius: [0.25, 90, 0.05]
  });
  const sphere = Object.freeze({ yaw: 0, pitch: 90, roll: 0, start: 0, sweep: 360, inner: 0, outer: 180 });
  const stars = Object.freeze({ ...sphere, outer: Math.acos(-0.1) / DEG });
  const planet = Object.freeze({ ...sphere, yaw: 30, pitch: 25, outer: 8 });

  function normalize(input, fallback) {
    const range = Object.fromEntries(Object.entries(fallback).map(([key, initial]) => {
      const value = input?.[key];
      const [min, max] = fields[key];
      return [key, Number.isFinite(value) ? clamp(value, min, max) : initial];
    }));
    range.inner = Math.min(range.inner, range.outer);
    return range;
  }

  function frame(range) {
    const yaw = range.yaw * DEG;
    const pitch = range.pitch * DEG;
    const roll = range.roll * DEG;
    const axis = position(yaw, pitch);
    const side = [Math.cos(yaw), 0, Math.sin(yaw)];
    const down = position(yaw, pitch - Math.PI / 2);
    const north = down.map((value, i) => value * Math.cos(roll) + side[i] * Math.sin(roll));
    const east = side.map((value, i) => value * Math.cos(roll) - down[i] * Math.sin(roll));
    // At yaw 0°, pitch 90° and roll 0°, the local bearings match world bearings.
    return { axis, north, east };
  }

  function point({ axis, north, east }, angle, distance, radius = 1) {
    const y = Math.cos(distance);
    const horizontal = Math.sin(distance);
    const n = Math.cos(angle) * horizontal;
    const e = Math.sin(angle) * horizontal;
    return axis.map((value, i) => (value * y + north[i] * n + east[i] * e) * radius);
  }

  function region(range, offset = 0) {
    return { ...frame(range), start: (range.start + offset) * DEG, sweep: range.sweep * DEG,
      inner: range.inner * DEG, outer: range.outer * DEG };
  }

  function contains(area, direction) {
    const length = Math.hypot(...direction);
    if (!length || area.outer <= area.inner) return false;
    const distance = Math.acos(clamp(dot(direction, area.axis) / length, -1, 1));
    if (distance < area.inner - 1e-7 || distance > area.outer + 1e-7) return false;
    if (area.sweep >= TAU || Math.sin(distance) < 1e-7) return true;
    const angle = Math.atan2(dot(direction, area.east), dot(direction, area.north));
    const offset = wrap(angle - area.start, TAU);
    return offset <= area.sweep + 1e-7 || offset > TAU - 1e-7;
  }

  function sample(area, along, across) {
    const { axis, north, east, start, sweep, inner, outer } = area;
    const angle = start + along * sweep;
    const near = Math.cos(inner);
    const far = Math.cos(outer);
    const distance = Math.acos(clamp(far + (near - far) * across, -1, 1));
    const radial = north.map((n, i) => n * Math.cos(angle) + east[i] * Math.sin(angle));
    const side = east.map((e, i) => e * Math.cos(angle) - north[i] * Math.sin(angle));
    const inward = axis.map((y, i) => y * Math.sin(distance) - radial[i] * Math.cos(distance));
    let margin = Math.min(inner > 0 ? distance - inner : Math.PI, outer < Math.PI ? outer - distance : Math.PI);
    if (sweep < TAU) {
      const bearingMargin = Math.min(along * sweep, (1 - along) * sweep, Math.PI / 2);
      margin = Math.min(margin, Math.asin(Math.sin(distance) * Math.sin(bearingMargin)));
    }
    return { center: point(area, angle, distance), side, inward, margin };
  }

  function angles([x, y, z], fallbackYaw = 0) {
    const horizontal = Math.hypot(x, z);
    return { yaw: horizontal > 1e-9 ? Math.atan2(x, -z) / DEG : fallbackYaw,
      pitch: Math.atan2(y, horizontal) / DEG };
  }

  function rotate(direction, from, to) {
    const axis = dot(direction, from.axis);
    const north = dot(direction, from.north);
    const east = dot(direction, from.east);
    return to.axis.map((value, i) => axis * value + north * to.north[i] + east * to.east[i]);
  }

  function reorient(range, from, to) {
    const original = frame(range);
    const facing = angles(rotate(original.axis, from, to), range.yaw);
    const basis = frame({ ...facing, roll: 0 });
    const north = rotate(original.north, from, to);
    const roll = Math.atan2(dot(north, basis.east), dot(north, basis.north)) / DEG;
    return { ...range, ...facing, roll };
  }

  globalThis.SkyRange = Object.freeze({ DEG, TAU, fields, sphere, stars, planet, normalize, frame, region,
    point, contains, sample, angles, rotate, reorient, dot, position, wrap, clamp });
})();
