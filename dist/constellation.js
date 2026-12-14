(() => {
  "use strict";

  const { DEG, TAU, clamp, dot } = SkyRange;
  const defaultRange = Object.freeze({ ...SkyRange.sphere, yaw: -14, pitch: 24, outer: 12 });
  const maxStars = 64;
  const radius = 94.5;
  const halfSide = Math.tan(0.42 * DEG);
  const defaultScale = 1.3;
  const scaleRange = Object.freeze([0.25, 3, 0.01]);
  const rotationRange = Object.freeze([0, 360, 1]);
  const normalizeScale = value => Number.isFinite(value) ? clamp(value, scaleRange[0], scaleRange[1]) : 1;
  const normalizeRotation = value => Number.isFinite(value) ? (value === 360 ? value : SkyRange.wrap(value, 360)) : 0;
  const cornerRadius = scale => Math.atan(Math.SQRT2 * halfSide * normalizeScale(scale));
  const haloOpacity = 0.28;
  const coreScale = 0.65;
  const lineOpacity = 0.48;
  const maxLinks = count => count * (count - 1) / 2;

  function normalizeRange(input) {
    return SkyRange.normalize({ ...input, start: 0, inner: 0, sweep: 360,
      outer: Number.isFinite(input?.outer) ? clamp(input.outer, 0, 90) : defaultRange.outer }, defaultRange);
  }

  function normalize(stars, links) {
    const points = [];
    const indices = new Map();
    if (Array.isArray(stars)) {
      for (const [index, star] of stars.slice(0, maxStars).entries()) {
        if (!Number.isFinite(star?.bearing) || !Number.isFinite(star.distance)) continue;
        indices.set(index, points.length);
        points.push({
          bearing: SkyRange.wrap(star.bearing, 360),
          distance: clamp(star.distance, 0, 90),
          scale: normalizeScale(star.scale),
          rotation: normalizeRotation(star.rotation),
          color: typeof star.color === "string" && /^#[0-9a-f]{6}$/i.test(star.color) ? star.color.toLowerCase() : "#ffffff",
          texture: SkyPlanet.normalizeTexture(star.texture)
        });
      }
    }
    const pairs = new Map();
    if (Array.isArray(links)) {
      for (const pair of links) {
        if (!Array.isArray(pair) || pair.length !== 2) continue;
        const a = indices.get(pair[0]);
        const b = indices.get(pair[1]);
        if (a === undefined || b === undefined || a === b) continue;
        const first = Math.min(a, b);
        const second = Math.max(a, b);
        pairs.set(first * maxStars + second, [first, second]);
      }
    }
    return { constellationStars: points, constellationLinks: [...pairs.values()] };
  }

  const fits = (star, range) => star.distance * DEG + cornerRadius(star.scale) <= range.outer * DEG + 1e-10;

  function* randomPositions(limit, random) {
    const depth = 1 - Math.cos(limit);
    for (let attempt = 0; attempt < 96; attempt++) {
      yield [random() * TAU, Math.acos(1 - depth * random())];
    }
  }

  function* ringPositions(limit, corner, offset) {
    const spacing = 2 * corner;
    const rings = Math.floor((limit + 1e-10) / spacing);
    const inset = Math.max(0, limit - rings * spacing);
    for (let ring = rings; ring >= 0; ring--) {
      const distance = inset + spacing * ring;
      const ratio = Math.sin(corner) / Math.sin(distance);
      const length = ratio > 1 + 1e-10 ? 1 : Math.floor(Math.PI / Math.asin(Math.min(1, ratio)) + 1e-10);
      for (let i = 0; i < length; i++) yield [offset + TAU * i / length, distance];
    }
  }

  function place(range, styles, occupied, random) {
    const outer = range.outer * DEG;
    const requests = styles.map((style, index) => ({ style, index, corner: cornerRadius(style.scale) }))
      .sort((a, b) => b.corner - a.corner);
    if (requests[0].corner > outer + 1e-10) return null;
    const area = SkyRange.region(range);
    const existing = occupied.filter(star => fits(star, range)).map(star => ({
      center: SkyRange.point(area, star.bearing * DEG, star.distance * DEG), corner: cornerRadius(star.scale)
    }));
    function layout(positions) {
      const points = [];
      const selected = [...existing];
      for (const { style, index, corner } of requests) {
        const limit = Math.max(0, outer - corner);
        for (const [bearing, distance] of positions(limit, corner)) {
          const center = SkyRange.point(area, bearing, distance);
          if (!selected.every(other => dot(center, other.center) <= Math.cos(corner + other.corner) + 1e-12)) continue;
          selected.push({ center, corner });
          points[index] = { ...style, bearing: SkyRange.wrap(bearing / DEG, 360), distance: distance / DEG };
          break;
        }
        if (!points[index]) return null;
      }
      return points;
    }
    let points = layout(limit => randomPositions(limit, random));
    // Retry with evenly spaced candidates if early random picks leave too little room.
    if (!points) {
      const offset = random() * TAU;
      points = layout((limit, corner) => ringPositions(limit, corner, offset));
    }
    return points?.map(star => ({ ...star, rotation: Math.floor(random() * 360) })) ?? null;
  }

  function starStyle(previous) {
    return { color: previous?.color ?? "#ffffff", texture: previous?.texture ?? "",
      scale: previous ? normalizeScale(previous.scale) : defaultScale };
  }

  function placeStar(range, occupied, random = Math.random) {
    return place(range, [starStyle()], occupied, random)?.[0] ?? null;
  }

  function pick(values, count, random) {
    for (let i = 0; i < count; i++) {
      const next = i + Math.floor(random() * (values.length - i));
      [values[i], values[next]] = [values[next], values[i]];
    }
    return values.slice(0, count);
  }

  function generate(range, count, linkCount, { previous = [], random = Math.random } = {}) {
    if (!Number.isInteger(count) || count < 1 || count > maxStars) {
      throw new RangeError(`星星个数须为 1–${maxStars} 的整数。`);
    }
    if (!Number.isInteger(linkCount) || linkCount < 0 || linkCount > maxLinks(count)) {
      throw new RangeError(`当前星星个数允许 0–${maxLinks(count)} 条连线。`);
    }
    const styles = Array.from({ length: count }, (_, index) => starStyle(previous[index]));
    const stars = place(range, styles, [], random);
    if (!stars) throw new RangeError("当前显示范围放不下这么多互不重叠的星星。请扩大范围或减少星星个数。");
    const pairs = [];
    for (let a = 0; a < count && linkCount; a++) {
      for (let b = a + 1; b < count; b++) pairs.push([a, b]);
    }
    return { stars, links: pick(pairs, linkCount, random) };
  }

  function geometry(properties) {
    const range = properties.constellationRange;
    const area = SkyRange.region(range);
    const stars = properties.constellationStars.map(star => {
      if (!fits(star, range)) return null;
      const direction = SkyRange.point(area, star.bearing * DEG, star.distance * DEG);
      // Rotate in the range frame and transport the axes to the star's tangent plane.
      const turn = normalizeRotation(star.rotation) * DEG;
      const cosine = Math.cos(turn);
      const sine = Math.sin(turn);
      const right = area.east.map((value, i) => value * cosine + area.north[i] * sine);
      const down = area.north.map((value, i) => value * cosine - area.east[i] * sine);
      const axisSum = area.axis.map((value, i) => value + direction[i]);
      const extent = radius * halfSide * normalizeScale(star.scale);
      const tangent = axis => {
        const shift = dot(axis, direction) / (1 + dot(area.axis, direction));
        return axis.map((value, i) => (value - shift * axisSum[i]) * extent);
      };
      return { ...star, center: direction.map(value => value * radius), right: tangent(right), down: tangent(down) };
    });
    const links = properties.constellationLinks.filter(([a, b]) => stars[a] && stars[b]);
    return { stars, links };
  }

  globalThis.SkyConstellation = Object.freeze({
    defaultRange, normalizeRange, normalize, maxStars, maxLinks, placeStar, generate, geometry, fits,
    defaultScale, scaleRange, rotationRange, normalizeScale, normalizeRotation,
    radius, haloOpacity, coreScale, lineOpacity
  });
})();
