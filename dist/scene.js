(() => {
  "use strict";

  const MAX_STOPS = SkyAurora.maxStops;
  const stop = (at, color) => ({ at, color });
  const defaults = Object.freeze({
    ...SkyAuroraPath.defaults, ...SkyRing.defaults,
    followSky: false, displayPeriod: null, sunriseOffset: SkyDaylight.defaultSunriseOffset,
    aurora: true, gradient: [stop(0, "#14e48f"), stop(32, "#199c9f"), stop(100, "#34489d")],
    noiseType: "signed", auroraPath: SkyAuroraPath.normalize(), auroraCount: 1,
    auroraBase: "sphere", auroraBaseHeight: 18, auroraPlaneRadius: 480,
    lowerSoftness: 0.14, upperSoftness: 0.83, curtainDensity: 1,
    streakDensity: 16, gapDensity: 8, gapDepth: 0.48,
    opacity: 0.87, ribbons: 2, horizontalStretch: 1, verticalStretch: 1, wave: 0.72, speed: 0.55,
    stars: true, starColor: "#dceaff", count: 1800, brightness: 0.86, size: 0.10, twinkle: 0.48, seed: 2024,
    dayZenith: "#4b8df8", dayHorizon: "#a9d6ff", dayNadir: "#6e9cce",
    zenith: "#070d22", horizon: "#203a55", nadir: "#08121e",
    vanillaClouds: true, vanillaCelestials: false,
    planet: false, planetTexture: "", planetTextureScale: 1,
    constellation: true
  });
  const presets = [
    { name: "翡翠之夜", settings: defaults },
    { name: "紫雾天幕", settings: { ...defaults,
      gradient: [stop(0, "#eda58d"), stop(24, "#e396d5"), stop(58, "#8d79ed"), stop(100, "#426ce8")],
      zenith: "#111025", horizon: "#35263f", starColor: "#f1ddff", altitude: 5, height: 34,
      ribbons: 3, auroraCount: 2, streakDensity: 15, gapDensity: 12, gapDepth: 0.88,
      lowerSoftness: 0.11, upperSoftness: 0.69, brightness: 0.77 } },
    { name: "极地蓝光", settings: { ...defaults,
      gradient: [stop(0, "#5de8ff"), stop(42, "#a3dfff"), stop(100, "#7797ff")],
      zenith: "#071529", horizon: "#274965", starColor: "#d2faff", altitude: 6, height: 22,
      ribbons: 2, wave: 0.48, streakDensity: 19, gapDensity: 17, gapDepth: 0.61, count: 2350 } }
  ];

  const ranges = Object.freeze({
    ...SkyAuroraPath.ranges, ...SkyRing.ranges,
    auroraBaseHeight: [-96, 96, 1], auroraPlaneRadius: [48, 1920, 1],
    auroraCount: [1, 4, 1], lowerSoftness: [0, 1, 0.01], upperSoftness: [0, 1, 0.01],
    curtainDensity: [0.25, 4, 0.01], streakDensity: [0, 24, 1], gapDensity: [0, 24, 1], gapDepth: [0, 1, 0.01],
    horizontalStretch: [0.25, 4, 0.01], verticalStretch: [0.25, 4, 0.01],
    opacity: [0, 1, 0.01], ribbons: [1, 5, 1], wave: [0, 1.6, 0.01], speed: [0, 2, 0.01],
    count: [0, 4000, 50], brightness: [0, 1, 0.01], size: [0.03, 0.3, 0.01], twinkle: [0, 1, 0.01],
    seed: [0, 2147483647, 1], planetTextureScale: [0.1, 1, 0.01],
    sunriseOffset: [-SkyDaylight.maxSunriseOffset, SkyDaylight.maxSunriseOffset, 1 / SkyDaylight.ticksPerSecond]
  });
  const { clamp, position, dot, DEG, TAU } = SkyRange;
  const isColor = value => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
  function normalizeGradient(settings) {
    let gradient = defaults.gradient;
    if (isColor(settings?.low) || isColor(settings?.high)) {
      gradient = [stop(0, isColor(settings.low) ? settings.low : defaults.gradient[0].color),
        stop(100, isColor(settings.high) ? settings.high : defaults.gradient.at(-1).color)];
    }
    if (Array.isArray(settings?.gradient)) {
      const valid = settings.gradient.filter(entry => Number.isFinite(entry?.at) && isColor(entry.color));
      if (valid.length) gradient = valid;
    }
    const colors = new Map(gradient.map(({ at, color }) => [clamp(Math.round(at), 0, 100), color.toLowerCase()]));
    const sorted = [...colors].sort(([a], [b]) => a - b);
    const middle = sorted.filter(([at]) => at > 0 && at < 100).slice(0, MAX_STOPS - 2);
    return [stop(0, sorted[0][1]), ...middle.map(([at, color]) => stop(at, color)), stop(100, sorted.at(-1)[1])];
  }

  function normalize(settings) {
    settings = settings ?? {};
    const normalized = Object.fromEntries(Object.entries(defaults).map(([key, initial]) => {
      const value = settings[key];
      if (key === "gradient") return [key, normalizeGradient(settings)];
      if (key === "motionMode" || key === "flowMode") {
        const modes = key === "motionMode" ? SkyAuroraPath.motionModes : SkyAuroraPath.flowModes;
        return [key, typeof value === "string" && Object.hasOwn(modes, value) ? value : initial];
      }
      if (key === "noiseType") {
        return [key, typeof value === "string" && Object.hasOwn(SkyAurora.noiseTypes, value) ? value : initial];
      }
      if (key === "auroraBase") {
        return [key, typeof value === "string" && Object.hasOwn(SkyAurora.baseTypes, value) ? value : initial];
      }
      if (key === "auroraPath") return [key, SkyAuroraPath.normalize(value)];
      if (key === "ringTexture") return [key, SkyPlanet.textureSize(value) ? value : ""];
      if (key === "planetTexture") return [key, SkyPlanet.normalizeTexture(value)];
      if (key === "displayPeriod") {
        return [key, typeof value === "string" && Object.hasOwn(SkyDaylight.displayPeriods, value) ? value : initial];
      }
      if (typeof initial === "boolean" && typeof value === "boolean") return [key, value];
      if (typeof initial === "string" && isColor(value)) {
        return [key, value.toLowerCase()];
      }
      if (typeof initial === "number" && Number.isFinite(value)) {
        const [min, max, step] = ranges[key];
        return [key, Number(clamp(Math.round(value / step) * step, min, max).toFixed(2))];
      }
      return [key, initial];
    }));
    normalized.auroraRange = SkyRange.normalize(settings.auroraRange,
      SkyAurora.legacyRange({ ...settings, ribbons: normalized.ribbons }));
    normalized.starRange = SkyRange.normalize(settings.starRange, SkyRange.stars);
    // Saved free-form rings predate the symmetry option, even if their edges happen to match.
    const symmetric = settings.ringRange && settings.ringSymmetric === undefined ? false : normalized.ringSymmetric;
    Object.assign(normalized, SkyRing.editRange(SkyRing.range, settings.ringRange ?? {}, symmetric));
    normalized.ringCrop = SkyRing.crop(settings.ringCrop, normalized.ringTexture);
    normalized.planetRange = SkyRange.normalize({ ...settings.planetRange, start: 0, inner: 0, sweep: 360 }, SkyRange.planet);
    normalized.planetRange.outer = clamp(normalized.planetRange.outer, ...SkyRange.fields.radius.slice(0, 2));
    normalized.constellationRange = SkyConstellation.normalizeRange(settings.constellationRange);
    Object.assign(normalized, SkyConstellation.normalize(settings.constellationStars, settings.constellationLinks));
    return normalized;
  }

  function auroraFacing(settings) {
    if (settings.auroraPath && !settings.auroraRange) {
      const points = settings.auroraPath;
      return points[Math.floor(points.length / 2)].yaw;
    }
    const area = SkyRange.region(settings.auroraRange);
    return SkyRange.angles(SkyRange.point(area, area.start + area.sweep / 2, (area.inner + area.outer) / 2)).yaw;
  }

  const { sin, cos, PI } = Math;
  const SKY_BANDS = 24;
  const SKY_SLICES = 64;
  const SKY_RADIUS = 96;
  const CLOUD_BLOCK = SKY_RADIUS / 480;
  const CLOUD_CELL = 12 * CLOUD_BLOCK;
  // Map the player's eye to Y=64 in a clear Overworld.
  const CLOUD_BASE = (192 - 64 + 0.33) * CLOUD_BLOCK;
  const CLOUD_TOP = CLOUD_BASE + 4 * CLOUD_BLOCK;
  const CLOUD_TEXTURE_SIZE = 256;
  const mix = (a, b, t) => a + (b - a) * t;
  const rgb = hex => [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const tint = (a, b, t) => a.map((channel, i) => mix(channel, b[i], t));
  function gradientColor(stops, at) {
    const upper = stops.findIndex(entry => entry.at >= at);
    if (upper <= 0) return rgb(stops[upper < 0 ? stops.length - 1 : 0].color);
    const from = stops[upper - 1];
    const to = stops[upper];
    return tint(rgb(from.color), rgb(to.color), (at - from.at) / (to.at - from.at));
  }

  function gradientCss(stops) {
    return "linear-gradient(to right, " + stops.map(({ at, color }) => color + " " + at + "%").join(", ") + ")";
  }
  function cameraAxes({ yaw, pitch }) {
    const angle = yaw * DEG;
    const elevation = pitch * DEG;
    return {
      right: [cos(angle), 0, sin(angle)],
      up: position(angle, elevation + PI / 2, 1),
      forward: position(angle, elevation, 1)
    };
  }

  function eyeOnSphere(view, distance) {
    return cameraAxes(view).forward.map(axis => Math.abs(axis) < 1e-12 ? 0 : -axis * distance);
  }

  function frameSceneView(view, aspect) {
    const corner = Math.atan(Math.tan(view.fov * DEG / 2) * clamp(aspect, 0.25, 1) * 0.83);
    const distance = SKY_RADIUS / Math.sin(corner);
    return { ...view, position: eyeOnSphere(view, distance) };
  }

  function orbitAroundPlayer(view, yawDelta, pitchDelta) {
    // The player camera is at the world origin. Derive the orbit angles from the
    // eye position so switching modes also works after panning or free rotation.
    const [x, y, z] = view.position;
    const horizontal = Math.hypot(x, z);
    const distance = Math.hypot(horizontal, y);
    const yaw = (horizontal > 1e-9 ? Math.atan2(-x, z) / DEG : view.yaw) + yawDelta;
    const pitch = clamp((distance ? Math.atan2(-y, horizontal) / DEG : view.pitch) + pitchDelta, -90, 90);
    return { yaw, pitch, position: eyeOnSphere({ yaw, pitch }, distance || 1) };
  }

  const vertex = (point, color, alpha = 1) => [...point, ...color, alpha];

  class Mesh {
    constructor(capacity) {
      this.data = new Float32Array(capacity * 7);
      this.length = 0;
    }
    vertex(vertex) {
      this.data.set(vertex, this.length);
      this.length += 7;
    }
    line(a, b, color, alpha) {
      this.vertex(vertex(a, color, alpha));
      this.vertex(vertex(b, color, alpha));
    }
    triangle(a, b, c) {
      this.vertex(a);
      this.vertex(b);
      this.vertex(c);
    }
    quad(a, b, c, d) {
      this.triangle(a, b, c);
      this.triangle(a, c, d);
    }
  }

  function sky() {
    const mesh = new Mesh(SKY_BANDS * SKY_SLICES * 6);
    const bands = Array.from({ length: SKY_BANDS + 1 }, (_, row) => {
      const elevation = PI * (row / SKY_BANDS - 0.5);
      const y = sin(elevation);
      const zenith = Math.pow(Math.max(0, y), 0.56);
      const nadir = Math.pow(Math.max(0, -y), 0.35);
      // The sky shader applies the current palette to these fixed weights.
      const weights = [zenith, 1 - zenith - nadir, nadir];
      return Array.from({ length: SKY_SLICES + 1 }, (_, slice) =>
        vertex(position(TAU * slice / SKY_SLICES, elevation, SKY_RADIUS), weights));
    });
    for (let row = 0; row < SKY_BANDS; row++) {
      for (let slice = 0; slice < SKY_SLICES; slice++) {
        mesh.quad(bands[row][slice], bands[row][slice + 1], bands[row + 1][slice + 1], bands[row + 1][slice]);
      }
    }
    return mesh;
  }

  function celestialMesh() {
    const mesh = new Mesh(12);
    const distance = SKY_RADIUS * 0.9;
    for (const [side, halfWidth] of [[1, 0.3], [-1, 0.2]]) {
      const size = distance * halfWidth;
      const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => {
        const point = [(1 - 2 * v) * size, side * distance, (2 * u - 1) * size];
        return vertex(point, side > 0 ? [u, v, 0] : [(1 - u) / 4, v / 2, 0]);
      });
      mesh.quad(...corners);
    }
    return mesh;
  }

  function cloudMesh(pixels, column) {
    // Each texture pixel spans 12 blocks. The fancy cloud volume spans eight 8-pixel tiles.
    const first = -24;
    const end = 40;
    const pixelAt = (x, z) => {
      const size = CLOUD_TEXTURE_SIZE;
      return (((z + size) % size) * size + (x + column + size) % size) * 4;
    };
    const visible = (x, z) => x >= first && x < end && z >= first && z < end && pixels[pixelAt(x, z) + 3] > 0;
    let cells = 0;
    for (let z = first; z < end; z++) {
      for (let x = first; x < end; x++) {
        if (visible(x, z)) cells++;
      }
    }
    const mesh = new Mesh(cells * 36);
    for (let z = first; z < end; z++) {
      for (let x = first; x < end; x++) {
        if (!visible(x, z)) continue;
        const pixel = pixelAt(x, z);
        const opacity = pixels[pixel + 3] * 0.8 / 255;
        const corners = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
        const bottom = corners.map(([u, v]) => [u * CLOUD_CELL, CLOUD_BASE, (v - 0.33) * CLOUD_CELL]);
        const top = bottom.map(([u, , v]) => [u, CLOUD_TOP, v]);
        const face = (shade, points) => {
          const color = [pixels[pixel], pixels[pixel + 1], pixels[pixel + 2]].map(channel => channel * shade / 255);
          mesh.quad(...points.map(point => vertex(point, color, opacity)));
        };
        face(0.7, bottom);
        face(1, top);
        if (!visible(x - 1, z)) face(0.9, [bottom[0], bottom[3], top[3], top[0]]);
        if (!visible(x + 1, z)) face(0.9, [bottom[1], bottom[2], top[2], top[1]]);
        if (!visible(x, z - 1)) face(0.8, [bottom[0], bottom[1], top[1], top[0]]);
        if (!visible(x, z + 1)) face(0.8, [bottom[3], bottom[2], top[2], top[3]]);
      }
    }
    return mesh;
  }

  function seeded(seed) {
    let state = seed;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) | 0;
      return (state >>> 0) / 4294967296;
    };
  }

  function starField(settings) {
    const area = SkyRange.region(settings.starRange);
    if (area.inner >= area.outer) return [];
    const random = seeded(settings.seed);
    return Array.from({ length: settings.count }, () => {
      const { center: direction, side, inward, margin } = SkyRange.sample(area, random(), random());
      const scale = 0.38 + 1.5 * random() ** 3;
      const energy = 0.28 + 0.72 * random() ** 1.6;
      const phase = TAU * random();
      const radius = 94;
      const extent = radius * Math.min(settings.size * DEG * scale, Math.max(0, margin));
      const center = direction.map(value => value * radius);
      const rim = [inward, side, inward.map(x => -x), side.map(x => -x)].map(tangent =>
        tangent.map((value, i) => value * extent + center[i]));
      return { center, rim, energy, phase };
    });
  }

  function planetMesh(range, textureScale) {
    const grid = SkyPlanet.vertices(range, textureScale);
    const mesh = new Mesh(SkyPlanet.rings * SkyPlanet.slices * 6);
    for (let ring = 0; ring < SkyPlanet.rings; ring++) {
      for (let slice = 0; slice < SkyPlanet.slices; slice++) {
        mesh.quad(grid[ring][slice], grid[ring][slice + 1], grid[ring + 1][slice + 1], grid[ring + 1][slice]);
      }
    }
    return mesh;
  }

  function constellationMesh({ stars, links }) {
    const white = [1, 1, 1];
    const mesh = new Mesh(stars.length * 12 + links.length * 2);
    for (const [a, b] of links) mesh.line(stars[a].center, stars[b].center, white, SkyConstellation.lineOpacity);
    const lineEnd = mesh.length;
    const textureBatches = new Map();
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    function square({ center, right, down }, scale, color, alpha) {
      mesh.quad(...corners.map(([x, y]) => vertex(
        center.map((value, i) => value + (x * right[i] + y * down[i]) * scale), color(x, y), alpha)));
    }
    for (const star of stars) {
      if (!star) continue;
      if (star.texture) {
        if (!textureBatches.has(star.texture)) textureBatches.set(star.texture, []);
        textureBatches.get(star.texture).push(star);
      } else {
        const color = rgb(star.color);
        square(star, 1, () => color, SkyConstellation.haloOpacity);
        square(star, SkyConstellation.coreScale, () => color, 1);
      }
    }
    const colorEnd = mesh.length;
    const materials = [];
    for (const [texture, batch] of textureBatches) {
      const start = mesh.length;
      for (const star of batch) square(star, 1, (x, y) => [(x + 1) / 2, (y + 1) / 2, 0], 1);
      materials.push({ texture, start, end: mesh.length });
    }
    return { mesh, lineEnd, colorEnd, materials };
  }

  function drawStars(mesh, stars, settings, time) {
    mesh.length = 0;
    if (!settings.stars || !settings.brightness) return;
    const color = rgb(settings.starColor);
    for (const { center, rim, energy, phase } of stars) {
      const alpha = settings.brightness * energy * (1 - settings.twinkle * (0.5 + 0.5 * sin(time * 2.4 + phase)));
      const core = vertex(center, color, alpha);
      const corners = rim.map(point => vertex(point, color, 0));
      for (let i = 0; i < 4; i++) mesh.triangle(core, corners[i], corners[(i + 1) % 4]);
    }
  }

  function terrain() {
    const segments = 160;
    const mesh = new Mesh(segments * 6 * 3);
    const triangle = x => 1 - Math.abs(2 * (x - Math.floor(x)) - 1);
    const colors = ["#152536", "#0c1723", "#080d14"].map(rgb);
    const shades = ["#0c1925", "#09121b", "#080d14"].map(rgb);
    for (let layer = 0; layer < 3; layer++) {
      const ring = Array.from({ length: segments + 1 }, (_, i) => {
        const u = i / segments;
        const angle = TAU * u;
        const phase = u + layer * 0.173;
        const silhouette = -5 - 2.8 * layer
          + (5.7 + layer * 1.1) * triangle(5 * phase + 0.15) ** 1.45
          + 3.1 * triangle(9 * phase + 0.31) ** 1.7
          + 1.7 * triangle(19 * phase) + 0.8 * triangle(43 * phase);
        return [
          vertex(position(angle, silhouette * DEG, 65 - layer * 8), colors[layer]),
          vertex(position(angle, -PI * 0.499, 65 - layer * 8), shades[layer])
        ];
      });
      for (let i = 0; i < segments; i++) mesh.quad(ring[i][0], ring[i][1], ring[i + 1][1], ring[i + 1][0]);
    }
    return mesh;
  }

  function arc(mesh, steps, point, color, alpha) {
    let previous = point(0);
    for (let i = 1; i <= steps; i++) {
      const next = point(i / steps);
      mesh.line(previous, next, color, alpha);
      previous = next;
    }
  }

  function skyWireframe() {
    const mesh = new Mesh((5 * 64 + 8 * 32) * 2);
    const color = rgb("#8cb8cd");
    for (let latitude = -60; latitude <= 60; latitude += 30) {
      arc(mesh, 64, t => position(t * TAU, latitude * DEG, SKY_RADIUS), color, latitude ? 0.26 : 0.62);
    }
    for (let longitude = 0; longitude < 360; longitude += 45) {
      arc(mesh, 32, t => position(longitude * DEG, (t - 0.5) * PI, SKY_RADIUS), color, 0.27);
    }
    return mesh;
  }

  function floorGrid() {
    const mesh = new Mesh(13 * 2 * 2);
    const grid = rgb("#92a9b6");
    const radius = 54;
    const y = -3;
    for (let line = -48; line <= 48; line += 8) {
      const end = Math.sqrt(radius ** 2 - line ** 2);
      mesh.line([line, y, -end], [line, y, end], line ? grid : rgb("#6eb5f2"), line ? 0.17 : 0.6);
      mesh.line([-end, y, line], [end, y, line], line ? grid : rgb("#ed8791"), line ? 0.17 : 0.6);
    }
    return mesh;
  }

  function playerFrustum(mesh, view, aspect) {
    mesh.length = 0;
    const { right, up, forward } = cameraAxes(view);
    const color = rgb("#8cf7cf");
    const tangent = Math.tan(view.fov * DEG / 2);
    const corners = distance => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) =>
      forward.map((axis, i) => distance * (axis + (x * aspect * right[i] + y * up[i]) * tangent)));
    const near = corners(4);
    const far = corners(29);
    for (let i = 0; i < 4; i++) {
      mesh.line([0, 0, 0], near[i], color, 1);
      mesh.line(near[i], near[(i + 1) % 4], color, 0.95);
      mesh.line(near[i], far[i], color, 0.63);
      mesh.line(far[i], far[(i + 1) % 4], color, 0.79);
    }
    mesh.line([0, -3, 0], [0, 0, 0], color, 0.8);
  }

  function effectBounds(mesh, settings, layer, seconds, editing) {
    const radius = SKY_RADIUS - 0.5;
    const plane = SkyAurora.isType(layer) && SkyAurora.isPlane(settings);
    if (layer === "sine-aurora") {
      const { samples } = SkyAuroraMotion.path(settings, seconds);
      const points = plane ? samples : samples.map(point => point.map(value => value * SKY_RADIUS));
      const color = rgb("#ffca78");
      for (let i = 1; i < points.length; i++) mesh.line(points[i - 1], points[i], color, 1);
      const plan = editing && SkyAuroraMotion.plan(settings);
      if (plan) plan.anchors.forEach((anchor, i) => {
        const guide = rgb("#65edd6");
        const project = p => plane ? p : p.map(v => v * SKY_RADIUS);
        const center = points[i * SkyAuroraPath.subdivisions];
        arc(mesh, 40, t => project(SkyAuroraMotion.offset(anchor, cos(t * TAU), sin(t * TAU), plane)), guide, 0.75);
        mesh.line(project(anchor.origin), center, guide, 0.65);
      });
      return;
    }
    if (layer === "sky") {
      const color = rgb("#86d8ef");
      arc(mesh, 96, t => position(t * TAU, 0, SKY_RADIUS), color, 0.95);
      arc(mesh, 96, t => [0, cos(t * TAU) * SKY_RADIUS, sin(t * TAU) * SKY_RADIUS], color, 0.85);
    }
    const layers = {
      aurora: () => [SkyAurora.regions(settings), "#ffca78", radius],
      stars: () => [[SkyRange.region(settings.starRange)], "#aabaff", radius],
      ring: () => [[SkyRange.region(settings.ringRange)], "#ffd39b", radius],
      planet: () => [[SkyRange.region(settings.planetRange)], "#efc6a3", SkyPlanet.radius],
      constellation: () => [[SkyRange.region(settings.constellationRange)], "#d6c9ff", SkyConstellation.radius]
    };
    if (!layers[layer]) return;
    const [regions, hex, distance] = layers[layer]();
    const color = rgb(hex);
    for (const area of regions) {
      if (area.inner >= area.outer) continue;
      const point = (angle, distanceFromAxis) => plane
        ? SkyAurora.planePoint(SkyRange.point(area, angle, distanceFromAxis), settings)
        : SkyRange.point(area, angle, distanceFromAxis, distance);
      for (const edge of [area.inner, area.outer]) {
        if (edge > 0 && edge < PI) {
          arc(mesh, 96, t => point(area.start + area.sweep * t, edge), color, 0.94);
        }
      }
      if (area.sweep < TAU) {
        for (const angle of [area.start, area.start + area.sweep]) {
          arc(mesh, 24, t => point(angle, mix(area.inner, area.outer, t)), color, 0.94);
        }
      }
      if (plane && SkyRange.contains(area, [0, -1, 0])) {
        const limit = settings.auroraPlaneRadius;
        const edge = t => [limit * sin(t * TAU), settings.auroraBaseHeight, -limit * cos(t * TAU)];
        for (let i = 0; i < 96; i++) {
          const yaw = (i + 0.5) / 96 * TAU;
          if (SkyRange.contains(area, position(yaw, -PI / 2 + 1e-4))) {
            mesh.line(edge(i / 96), edge((i + 1) / 96), color, 0.94);
          }
        }
      }
    }
  }

  function sceneFrame(layers, view, aspect, height, stars, frustum, showSkybox, planetImages, daylight, rotations, animationSeconds,
      constellations, sharedImages) {
    const { right, up, forward } = cameraAxes(view);
    const eye = view.position;
    const width = height * aspect;
    const focalLength = height / (2 * Math.tan(view.fov * DEG / 2));
    const project = point => {
      const offset = point.map((value, i) => value - eye[i]);
      const depth = dot(offset, forward);
      if (depth <= 0.1) return null;
      return [width / 2 + dot(offset, right) * focalLength / depth,
        height / 2 - dot(offset, up) * focalLength / depth];
    };
    const areaCenter = (area, fraction) => SkyRange.point(area, area.start + area.sweep * fraction,
      (area.inner + area.outer) / 2, SKY_RADIUS - 0.5);
    function rotate(point, id, sign) {
      const rotation = rotations.get(id);
      if (!rotation) return point;
      const [x, y, z] = point;
      const [cos, sin] = rotation;
      return [x * cos - y * sin * sign, x * sin * sign + y * cos, z];
    }
    const toWorld = (point, id) => rotate(point, id, 1);
    const toLocal = (point, id) => rotate(point, id, -1);
    const projectLayer = (point, id) => project(toWorld(point, id));
    const layerById = new Map(layers.map(layer => [layer.id, layer]));
    const areas = new Map();
    const paths = new Map();
    for (const { id, type, properties } of layers) {
      if (type === "aurora") {
        areas.set(id, SkyAurora.regions(properties));
      } else if (type === "sine-aurora") {
        paths.set(id, SkyAuroraMotion.path(properties, animationSeconds));
      } else if (type === "ring") {
        areas.set(id, [SkyRange.region(properties.ringRange)]);
      } else if (type === "planet") {
        areas.set(id, [SkyRange.region(properties.planetRange)]);
      }
    }

    function pivot(layer, index, { yaw = 0, pitch = 0, lift = 0, rotatePoint } = {}) {
      const { id, type, properties } = layer;
      const offset = angles => ({ ...angles, yaw: angles.yaw + yaw, pitch: angles.pitch + pitch });
      let point;
      if (type === "sine-aurora") {
        point = SkyAuroraPath.direction(offset(properties.auroraPath[index])).map(value => value * SKY_RADIUS);
      } else if (type === "aurora") {
        const range = offset(properties.auroraRange);
        const area = { ...areas.get(id)[0], ...SkyRange.frame(range) };
        point = areaCenter(area, 0.5);
      } else if (type === "stars" || type === "ring") {
        const area = SkyRange.region(offset(type === "ring" ? properties.ringRange : properties.starRange));
        point = areaCenter(area, 0.82);
      } else if (type === "planet") {
        point = SkyRange.frame(offset(properties.planetRange)).axis.map(value => value * SkyPlanet.radius);
      } else if (type === "constellation") {
        point = SkyRange.frame(offset(properties.constellationRange)).axis.map(value => value * SkyConstellation.radius);
      } else {
        return null;
      }
      if (rotatePoint) point = rotatePoint(point);
      if (SkyAurora.isType(type) && SkyAurora.isPlane(properties)) {
        point = SkyAurora.planePoint(point, properties);
        point[1] += lift;
      }
      return projectLayer(point, id);
    }

    function gizmo(node, index, groupFacing) {
      const pixelsPerDegree = height / view.fov;
      const derivative = (a, b) => a && b ? [(a[0] - b[0]) / 2, (a[1] - b[1]) / 2] : null;
      if (node.type === "camera") return { origin: project([0, 0, 0]), pixelsPerDegree };
      if (node.type === "group") {
        const members = node.children.flatMap(child => {
          const layer = layerById.get(child.id);
          if (!layer) return [];
          const index = Math.floor((layer.properties.auroraPath?.length ?? 0) / 2);
          const point = pivot(layer, index);
          return point && point[0] >= 0 && point[0] <= width && point[1] >= 0 && point[1] <= height ? [{ layer, index }] : [];
        });
        const from = SkyRange.frame({ ...groupFacing, roll: 0 });
        const center = (yaw, pitch) => {
          const to = SkyRange.frame({ yaw: groupFacing.yaw + yaw, pitch: groupFacing.pitch + pitch, roll: 0 });
          const rotatePoint = point => SkyRange.rotate(point, from, to);
          const points = members.map(({ layer, index }) => pivot(layer, index, { rotatePoint })).filter(Boolean);
          return points.length ? [0, 1].map(i => points.reduce((sum, p) => sum + p[i], 0) / points.length) : null;
        };
        return { origin: center(0, 0), pixelsPerDegree,
          x: derivative(center(1, 0), center(-1, 0)), y: derivative(center(0, 1), center(0, -1)) };
      }
      const layer = layerById.get(node.id);
      if (!layer) return null;
      const origin = pivot(layer, index);
      return { origin, pixelsPerDegree,
        x: derivative(pivot(layer, index, { yaw: 1 }), pivot(layer, index, { yaw: -1 })),
        y: derivative(pivot(layer, index, { pitch: 1 }), pivot(layer, index, { pitch: -1 })),
        z: derivative(pivot(layer, index, { lift: 1 }), pivot(layer, index, { lift: -1 })) };
    }

    function screenRay(x, y) {
      return forward.map((axis, i) =>
        axis + ((x - width / 2) * right[i] - (y - height / 2) * up[i]) / focalLength);
    }

    function hitDirections(x, y, radius, clampToEdge = false) {
      const ray = screenRay(x, y);
      const lengthSquared = dot(ray, ray);
      const along = dot(eye, ray);
      const discriminant = along * along - lengthSquared * (dot(eye, eye) - radius ** 2);
      if (discriminant < 0 && !clampToEdge) return [];
      const root = Math.sqrt(Math.max(0, discriminant));
      return [-1, 1].flatMap(side => {
        const t = (-along + side * root) / lengthSquared;
        if (t <= 0.1) return [];
        const point = eye.map((value, i) => value + t * ray[i]);
        const length = Math.hypot(...point);
        return [{ side, direction: point.map(value => value / length) }];
      });
    }

    function planetDrag(id, x, y, tool) {
      const properties = layers.find(layer => layer.id === id)?.properties;
      if (!properties?.planet || !planetImages.get(id)) return null;
      const range = properties.planetRange;
      const [planet] = areas.get(id);
      const distance = direction => Math.acos(clamp(dot(direction, planet.axis), -1, 1)) / DEG;
      // Test the projected rim in pixels so small planets are also easy to resize.
      if (tool === "scale" && !Array.from({ length: SkyPlanet.slices }, (_, slice) =>
        projectLayer(SkyRange.point(planet, TAU * slice / SkyPlanet.slices, planet.outer, SkyPlanet.radius), id))
        .some(point => point && Math.hypot(x - point[0], y - point[1]) <= 7)) return null;
      const hits = hitDirections(x, y, SkyPlanet.radius, tool === "scale")
        .map(({ side, direction }) => ({ side, direction: toLocal(direction, id) }));
      const hit = tool === "move" ? hits.find(({ direction }) => SkyRange.contains(planet, direction))
        : hits.sort((a, b) => Math.abs(distance(a.direction) - range.outer)
          - Math.abs(distance(b.direction) - range.outer))[0];
      if (!hit) return null;
      const start = SkyRange.angles(hit.direction, range.yaw);
      return (nextX, nextY) => {
        const next = hitDirections(nextX, nextY, SkyPlanet.radius, true).find(candidate => candidate.side === hit.side);
        if (!next) return null;
        const direction = toLocal(next.direction, id);
        if (tool === "scale") return { outer: range.outer + distance(direction) - distance(hit.direction) };
        const current = SkyRange.angles(direction, start.yaw);
        return { yaw: SkyRange.wrap(range.yaw + current.yaw - start.yaw + 180, 360) - 180,
          pitch: range.pitch + current.pitch - start.pitch };
      };
    }

    function pathPoints(id, live = false) {
      const properties = layers.find(layer => layer.id === id)?.properties;
      return properties?.auroraPath.map((point, i) => {
        if (live) {
          const p = paths.get(id).samples[i * SkyAuroraPath.subdivisions];
          return projectLayer(SkyAurora.isPlane(properties) ? p : p.map(value => value * SKY_RADIUS), id);
        }
        const direction = SkyAuroraPath.direction(point);
        return projectLayer(SkyAurora.isPlane(properties) ? SkyAurora.planePoint(direction, properties)
          : direction.map(value => value * SKY_RADIUS), id);
      }) ?? [];
    }

    function pathDrag(id, index) {
      const { properties } = layers.find(layer => layer.id === id);
      const point = properties.auroraPath[index];
      if (SkyAurora.isPlane(properties)) {
        const localEye = toLocal(eye, id);
        return (x, y) => {
          const ray = toLocal(screenRay(x, y), id);
          if (Math.abs(ray[1]) <= 1e-7) return null;
          const t = (properties.auroraBaseHeight - localEye[1]) / ray[1];
          if (t <= 0.1) return null;
          const direction = SkyAurora.planeDirection(localEye[0] + t * ray[0], localEye[2] + t * ray[2], properties.auroraPlaneRadius);
          return SkyRange.angles(direction, point.yaw);
        };
      }
      const side = dot(eye, toWorld(SkyAuroraPath.direction(point), id)) > SKY_RADIUS ? -1 : 1;
      return (x, y) => {
        const hit = hitDirections(x, y, SKY_RADIUS, true).find(candidate => candidate.side === side);
        return hit ? SkyRange.angles(toLocal(hit.direction, id), point.yaw) : null;
      };
    }

    function nearSegment(a, b, x, y) {
      if (!a || !b) return false;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const lengthSquared = dx * dx + dy * dy;
      if (!lengthSquared) return false;
      const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / lengthSquared, 0, 1);
      return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) <= 5;
    }

    function pick(x, y) {
      // Match the visible frustum before testing the procedural layers behind it.
      for (let i = 0; i < frustum.length; i += 14) {
        const a = project(frustum.data.subarray(i, i + 3));
        const b = project(frustum.data.subarray(i + 7, i + 10));
        if (nearSegment(a, b, x, y)) return "camera-1";
      }

      const hits = hitDirections(x, y, SKY_RADIUS);
      const globeHits = hitDirections(x, y, SkyPlanet.radius);
      const ray = screenRay(x, y);
      const rayLength = Math.hypot(...ray);
      const unitRay = ray.map(value => value / rayLength);
      // Foreground instances take precedence where selectable geometry overlaps.
      for (let index = layers.length - 1; index >= 0; index--) {
        const { id, type, properties } = layers[index];
        if (SkyDaylight.opacity(properties.displayPeriod, daylight) === 0) continue;
        if (type === "ring" && properties.ring && properties.ringOpacity > 0 &&
            hits.some(({ direction }) => SkyRange.contains(areas.get(id)[0], toLocal(direction, id)))) return id;
        if (type === "planet" && properties.planet && planetImages.get(id) &&
            globeHits.some(({ direction }) => SkyRange.contains(areas.get(id)[0], toLocal(direction, id)))) return id;
        if (type === "constellation" && properties.constellation) {
          const geometry = constellations.get(id)?.geometry;
          if (!geometry) continue;
          const points = geometry.stars.map(star => star ? projectLayer(star.center, id) : null);
          if (points.some((point, i) => point && Math.hypot(x - point[0], y - point[1]) <= 6 &&
              (!geometry.stars[i].texture || sharedImages.get(geometry.stars[i].texture)?.image)) ||
              geometry.links.some(([a, b]) => nearSegment(points[a], points[b], x, y))) return id;
        }
        if (SkyAurora.isType(type) && SkyAurora.isPlane(properties)) {
          if (!properties.aurora || properties.opacity <= 0) continue;
          const localEye = toLocal(eye, id);
          const localRay = toLocal(unitRay, id);
          const time = animationSeconds * properties.speed;
          const hit = type === "aurora" ? SkyAurora.planeContains(properties, areas.get(id), localEye, localRay, time)
            : SkyAurora.planePathContains(properties, paths.get(id), localEye, localRay, time);
          if (hit) return id;
          continue;
        }
        if (type === "aurora" && properties.aurora && properties.opacity > 0 &&
            hits.some(({ direction }) => {
              const local = toLocal(direction, id);
              return areas.get(id).some(area => SkyRange.contains(area, local));
            })) return id;
        if (type === "sine-aurora" && properties.aurora && properties.opacity > 0 &&
            hits.some(({ direction }) => SkyAuroraPath.contains(paths.get(id), toLocal(direction, id),
              SkyAurora.pathLimits(properties)))) return id;
        if (type === "stars" && properties.stars && properties.brightness > 0 && stars.some(({ center }) => {
          const point = projectLayer(center, id);
          return point && Math.hypot(x - point[0], y - point[1]) <= 3;
        })) return id;
        if (type === "sky" && showSkybox && hits.length) return id;
      }
      return null;
    }

    return { gizmo, pick, planetDrag, pathPoints, pathDrag };
  }

  function createRenderer(canvas, { lightweight = false } = {}) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: !lightweight });
    if (!gl) throw new Error("WebGL 2 unavailable");
    const maxPixels = lightweight ? 480_000 : 1_000_000;
    const maxRatio = lightweight ? 1 : 2;
    const vertexSource = `#version 300 es
        layout(location = 0) in vec3 aPosition;
        layout(location = 1) in vec4 aColor;
        uniform vec3 uRight, uUp, uForward, uEye;
        uniform vec2 uScale, uRotation;
        out vec4 vColor;
        out vec3 vDirection;
        void main() {
          vec3 world = vec3(aPosition.x * uRotation.x - aPosition.y * uRotation.y,
                           aPosition.x * uRotation.y + aPosition.y * uRotation.x, aPosition.z);
          vec3 point = world - uEye;
          float depth = dot(point, uForward);
          gl_Position = vec4(dot(point, uRight) * uScale.x, dot(point, uUp) * uScale.y,
                             depth * 1.0001 - 0.2, depth);
          vColor = aColor;
          vDirection = aPosition;
        }`;

    function createProgram(fragmentSource, vertex = vertexSource) {
      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragmentSource]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          const error = gl.getShaderInfoLog(shader);
          gl.deleteShader(shader);
          gl.deleteProgram(program);
          throw new Error(error);
        }
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const error = gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        throw new Error(error);
      }
      const uniforms = ["uRight", "uUp", "uForward", "uEye", "uScale", "uRotation", "LayerOpacity"]
        .map(name => gl.getUniformLocation(program, name));
      return { program, uniforms };
    }

    const flat = createProgram(`#version 300 es
        precision highp float;
        in vec4 vColor;
        uniform float LayerOpacity;
        out vec4 fragColor;
        void main() { fragColor = vec4(vColor.rgb, vColor.a * LayerOpacity); }`);
    const skyGradient = createProgram(`#version 300 es
        precision highp float;
        in vec4 vColor;
        uniform vec3 uZenith, uHorizon, uNadir;
        out vec4 fragColor;
        void main() { fragColor = vec4(vColor.r * uZenith + vColor.g * uHorizon + vColor.b * uNadir, 1.0); }`);
    const skyColors = [
      ["uZenith", "dayZenith", "zenith"], ["uHorizon", "dayHorizon", "horizon"], ["uNadir", "dayNadir", "nadir"]
    ].map(([name, day, night]) => ({ location: gl.getUniformLocation(skyGradient.program, name), day, night }));
    const cloudSource = `#version 300 es
        precision highp float;
        in vec4 vColor;
        in vec3 vDirection;
        uniform vec3 uCloudColor;
        uniform vec2 uCloudClip;
        out vec4 fragColor;
        void main() {
          float opacity = vColor.a;
          if (uCloudClip.x > 0.0) {
            float radius = length(vDirection.xz - vec2(uCloudClip.y, 0.0)) / uCloudClip.x;
            if (radius >= 1.0) discard;
            opacity *= 1.0 - smoothstep(0.84, 1.0, radius);
          }
          fragColor = vec4(vColor.rgb * uCloudColor, opacity);
        }`;
    const planeVertexSource = `#version 300 es
        uniform vec3 uRight, uUp, uForward, uEye;
        uniform vec2 uScale, uRotation;
        out vec3 vDirection;
        flat out vec3 vAuroraEye;
        vec3 local(vec3 world) {
            return vec3(world.x * uRotation.x + world.y * uRotation.y,
                        world.y * uRotation.x - world.x * uRotation.y, world.z);
        }
        void main() {
            vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
            gl_Position = vec4(corner, 0.0, 1.0);
            vDirection = local(uForward + uRight * corner.x / uScale.x + uUp * corner.y / uScale.y);
            vAuroraEye = local(uEye);
        }`;
    const curtainProgram = (path, plane) => createProgram(`#version 300 es
        precision highp float;
        precision highp int;
        in vec3 vDirection;
        ${plane ? "flat in vec3 vAuroraEye;" : ""}
        uniform float LayerOpacity;
        out vec4 fragColor;
        ${SkyAurora.fragment(undefined, path, plane)}
        void main() { fragColor = vec4(aurora(vDirection${plane ? ", vAuroraEye" : ""}) * LayerOpacity, 0.0); }`,
      plane ? planeVertexSource : vertexSource);
    const auroras = new Map();
    function auroraEffect(type, plane) {
      const key = `${type}:${plane}`;
      let effect = auroras.get(key);
      if (!effect) {
        const path = type === "sine-aurora";
        const shader = curtainProgram(path, plane);
        effect = { shader, uniforms: SkyAurora.bind(gl, shader.program, path, plane) };
        auroras.set(key, effect);
      }
      return effect;
    }

    let ringEffect;
    function ringShader(properties) {
      if (!ringEffect) {
        const shader = createProgram(`#version 300 es
          precision highp float;
          precision highp int;
          ${SkyRing.fragment}`);
        const location = key => gl.getUniformLocation(shader.program, key);
        const uniforms = Object.keys(SkyRing.uniforms(properties)).map(key => [key, location(key)]);
        ringEffect = { shader, uniforms, phase: location("RingPhase") };
      }
      return ringEffect;
    }
    function setRingUniforms(properties, seconds) {
      if (ringEffect.settings !== properties) {
        const values = SkyRing.uniforms(properties);
        for (const [key, location] of ringEffect.uniforms) {
          if (values[key].length === 3) gl.uniform3fv(location, values[key]);
          else gl.uniform4fv(location, values[key]);
        }
        ringEffect.settings = properties;
      }
      gl.uniform1f(ringEffect.phase, SkyRing.phase(properties, seconds));
    }

    let textured;
    const texturedSource = `#version 300 es
        precision highp float;
        in vec4 vColor;
        uniform sampler2D uTexture;
        uniform float LayerOpacity;
        out vec4 fragColor;
        void main() {
          vec4 color = texture(uTexture, vColor.xy);
          fragColor = vec4(color.rgb, color.a * LayerOpacity);
        }`;
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    function upload(mesh, buffer, usage) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.data.subarray(0, mesh.length), usage);
    }
    function draw(mesh, buffer, mode = gl.TRIANGLES, start = 0, end = mesh.length) {
      if (start === end) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.drawArrays(mode, start / 7, (end - start) / 7);
    }

    const hillMesh = terrain();
    const gridMesh = floorGrid();
    const wireMesh = skyWireframe();
    const skyMesh = sky();
    const boundsCapacity = 4 * (96 * 3 + 24 * 2) * 2;
    let boundsMesh = new Mesh(boundsCapacity);
    const frustumMesh = new Mesh(34);
    const hillBuffer = gl.createBuffer();
    const gridBuffer = gl.createBuffer();
    const wireBuffer = gl.createBuffer();
    const boundsBuffer = gl.createBuffer();
    const frustumBuffer = gl.createBuffer();
    const skyBuffer = gl.createBuffer();
    const starBuffer = gl.createBuffer();
    let celestialPreview;
    let cloudPreview;
    const planets = new Map();
    const constellations = new Map();
    const sharedTextures = new Map();
    const starMesh = new Mesh(ranges.count[1] * 12);
    upload(hillMesh, hillBuffer, gl.STATIC_DRAW);
    upload(gridMesh, gridBuffer, gl.STATIC_DRAW);
    upload(wireMesh, wireBuffer, gl.STATIC_DRAW);
    upload(skyMesh, skyBuffer, gl.STATIC_DRAW);
    let stars;
    let starsKey;
    let lastStars;
    let lastAnimationSeconds;
    let boundsProperties = [];
    let boundsEnds = [];
    let frustumView;
    let frustumAspect;

    function bindImage(resource, image) {
      gl.bindTexture(gl.TEXTURE_2D, resource.texture);
      if (resource.image === image) return;
      resource.image = image;
      const side = Math.max(image.naturalWidth, image.naturalHeight);
      const filter = side <= SkyPlanet.pixelArtMaxSize ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    }

    function bindSharedImage(images, texture) {
      const image = images.get(texture)?.image;
      if (!image) return false;
      if (!sharedTextures.has(texture)) sharedTextures.set(texture, { texture: gl.createTexture() });
      bindImage(sharedTextures.get(texture), image);
      return true;
    }

    let fence;
    function ready() {
      if (gl.isContextLost()) return false;
      if (!fence) return true;
      const wait = gl.clientWaitSync(fence, 0, 0);
      if (wait === gl.TIMEOUT_EXPIRED) return false;
      gl.deleteSync(fence);
      fence = null;
      if (wait === gl.WAIT_FAILED) {
        if (gl.isContextLost()) return false;
        throw new Error("WebGL preview frame wait failed");
      }
      return true;
    }

    function finishFrame() {
      // Coalesce edits while the GPU is still drawing the previous frame.
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (fence) gl.flush();
      else if (!gl.isContextLost()) throw new Error("WebGL preview frame fence failed");
    }

    let sized = false;
    function render(layers, view, { animationSeconds, daylight }, options) {
      const { playerView, playerAspect, showTerrain, showSkybox, showBounds, selection, planetImages, sharedImages,
        skyReference, editPath, settledSize } = options;
      const { clientWidth, clientHeight } = canvas;
      const cssWidth = Math.max(1, clientWidth);
      const cssHeight = Math.max(1, clientHeight);
      if (!sized || (settledSize?.[0] === clientWidth && settledSize[1] === clientHeight)) {
        const ratio = Math.min(window.devicePixelRatio || 1, maxRatio, Math.sqrt(maxPixels / (cssWidth * cssHeight)));
        const width = Math.max(1, Math.floor(cssWidth * ratio));
        const height = Math.max(1, Math.floor(cssHeight * ratio));
        if (width !== canvas.width) canvas.width = width;
        if (height !== canvas.height) canvas.height = height;
        sized = true;
      }
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      const aspect = cssWidth / cssHeight;
      const eye = view.position ?? [0, 0, 0];
      const inScene = Boolean(view.position);
      const zoom = 1 / Math.tan(view.fov * DEG / 2);
      const { right, up, forward } = cameraAxes(view);
      function use(shader, layerRotation = [1, 0], opacity = 1, cameraPosition = eye) {
        const { program, uniforms: [rightUniform, upUniform, forwardUniform, eyeUniform, scale, rotation, alpha] } = shader;
        gl.useProgram(program);
        gl.uniform3fv(rightUniform, right);
        gl.uniform3fv(upUniform, up);
        gl.uniform3fv(forwardUniform, forward);
        gl.uniform3fv(eyeUniform, cameraPosition);
        gl.uniform2f(scale, zoom / aspect, zoom);
        gl.uniform2fv(rotation, layerRotation);
        gl.uniform1f(alpha, opacity);
      }

      const skyLayer = layers.find(layer => layer.type === "sky");
      const skySettings = skyLayer.properties;
      const starSettings = layers.find(layer => layer.type === "stars").properties;
      const starOptions = JSON.stringify([starSettings.count, starSettings.seed, starSettings.size, starSettings.starRange]);
      if (starsKey !== starOptions) {
        starsKey = starOptions;
        stars = starField(starSettings);
      }
      if (lastStars !== starSettings || (lastAnimationSeconds !== animationSeconds && starSettings.twinkle > 0)) {
        drawStars(starMesh, stars, starSettings, animationSeconds);
        upload(starMesh, starBuffer, gl.DYNAMIC_DRAW);
        lastStars = starSettings;
        lastAnimationSeconds = animationSeconds;
      }
      for (const [id, resource] of planets) {
        if (planetImages.get(id)) continue;
        gl.deleteTexture(resource.texture);
        gl.deleteBuffer(resource.buffer);
        planets.delete(id);
      }
      for (const [id, resource] of constellations) {
        if (layers.some(layer => layer.id === id)) continue;
        gl.deleteBuffer(resource.buffer);
        constellations.delete(id);
      }
      if (ringEffect?.settings && !sharedImages.has(SkyRing.texture(ringEffect.settings))) ringEffect.settings = null;
      for (const [key, resource] of sharedTextures) {
        if (sharedImages.has(key)) continue;
        gl.deleteTexture(resource.texture);
        sharedTextures.delete(key);
      }

      gl.clearColor(...(inScene ? [0.043, 0.061, 0.082, 1] : [0, 0, 0, 1]));
      gl.clear(gl.COLOR_BUFFER_BIT);
      const visibleLayers = layers.filter(layer => layer.previewVisible !== false);
      const rotations = new Map();
      for (const { id, type, properties, previewVisible } of layers) {
        if (type === "sky") {
          if (previewVisible !== false && (!inScene || showSkybox)) {
            use(skyGradient);
            for (const { location, day, night } of skyColors) {
              gl.uniform3fv(location, tint(rgb(properties[day]), rgb(properties[night]), daylight.nightOpacity));
            }
            // Keep the inward-facing surface visible so the scene can be inspected through the near side.
            if (inScene) gl.enable(gl.CULL_FACE);
            draw(skyMesh, skyBuffer);
            if (inScene) gl.disable(gl.CULL_FACE);
          }
          if (properties.vanillaCelestials && skyReference) {
            if (!celestialPreview) {
              celestialPreview = { mesh: celestialMesh(), buffer: gl.createBuffer(),
                sun: gl.createTexture(), moon: gl.createTexture() };
              upload(celestialPreview.mesh, celestialPreview.buffer, gl.STATIC_DRAW);
            }
            if (celestialPreview.assets !== skyReference) {
              for (const name of ["sun", "moon"]) {
                gl.bindTexture(gl.TEXTURE_2D, celestialPreview[name]);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skyReference[name]);
              }
              celestialPreview.assets = skyReference;
            }
            textured ??= createProgram(texturedSource);
            const angle = daylight.skyAngle * TAU;
            use(textured, [cos(angle), sin(angle)]);
            const { mesh, buffer, sun, moon } = celestialPreview;
            gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
            gl.bindTexture(gl.TEXTURE_2D, sun);
            draw(mesh, buffer, gl.TRIANGLES, 0, mesh.length / 2);
            gl.bindTexture(gl.TEXTURE_2D, moon);
            draw(mesh, buffer, gl.TRIANGLES, mesh.length / 2);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          }
          continue;
        }
        if (previewVisible === false) continue;
        const rotation = properties.followSky ? SkyDaylight.rotation(daylight.skyAngle, properties.sunriseOffset) : undefined;
        if (rotation) rotations.set(id, rotation);
        const opacity = SkyDaylight.opacity(properties.displayPeriod, daylight);
        if (opacity === 0) continue;
        if (type === "stars") {
          use(flat, rotation, opacity);
          draw(starMesh, starBuffer);
        } else if (SkyAurora.isType(type) && properties.aurora && properties.opacity > 0) {
          const plane = SkyAurora.isPlane(properties);
          const effect = auroraEffect(type, plane);
          use(effect.shader, rotation, opacity);
          if (effect.settings !== properties || (type === "sine-aurora" && SkyAuroraMotion.plan(properties))) {
            effect.uniforms.settings(properties, animationSeconds);
            effect.settings = properties;
          }
          effect.uniforms.time(animationSeconds * properties.speed, animationSeconds);
          gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
          if (plane) gl.drawArrays(gl.TRIANGLES, 0, 3);
          else draw(skyMesh, skyBuffer);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        } else if (type === "ring" && properties.ring && properties.ringOpacity > 0) {
          if (!bindSharedImage(sharedImages, SkyRing.texture(properties))) continue;
          use(ringShader(properties).shader, rotation, opacity);
          setRingUniforms(properties, animationSeconds);
          draw(skyMesh, skyBuffer);
        } else if (type === "constellation" && properties.constellation) {
          let resource = constellations.get(id);
          if (resource?.properties !== properties) {
            const geometry = SkyConstellation.geometry(properties);
            resource = { ...constellationMesh(geometry), properties, geometry, buffer: resource?.buffer ?? gl.createBuffer() };
            constellations.set(id, resource);
            upload(resource.mesh, resource.buffer, gl.STATIC_DRAW);
          }
          const { mesh, buffer, lineEnd, colorEnd, materials } = resource;
          use(flat, rotation, opacity);
          draw(mesh, buffer, gl.LINES, 0, lineEnd);
          draw(mesh, buffer, gl.TRIANGLES, lineEnd, colorEnd);
          for (const { texture, start, end } of materials) {
            if (!bindSharedImage(sharedImages, texture)) continue;
            textured ??= createProgram(texturedSource);
            use(textured, rotation, opacity);
            draw(mesh, buffer, gl.TRIANGLES, start, end);
          }
        } else if (type === "planet" && properties.planet) {
          const image = planetImages.get(id);
          if (!image) continue;
          textured ??= createProgram(texturedSource);
          let resource = planets.get(id);
          if (!resource) {
            resource = { texture: gl.createTexture(), buffer: gl.createBuffer() };
            planets.set(id, resource);
          }
          const { planetRange: range, planetTextureScale: textureScale } = properties;
          if (resource.range !== range || resource.textureScale !== textureScale) {
            resource.range = range;
            resource.textureScale = textureScale;
            resource.mesh = planetMesh(range, textureScale);
            upload(resource.mesh, resource.buffer, gl.STATIC_DRAW);
          }
          bindImage(resource, image);
          use(textured, rotation, opacity);
          draw(resource.mesh, resource.buffer);
        }
      }
      if (skySettings.vanillaClouds && skyReference) {
        if (!cloudPreview) {
          const shader = createProgram(cloudSource);
          cloudPreview = { shader, color: gl.getUniformLocation(shader.program, "uCloudColor"),
            clip: gl.getUniformLocation(shader.program, "uCloudClip"), buffer: gl.createBuffer() };
        }
        const scroll = (animationSeconds * SkyDaylight.ticksPerSecond * 0.03 / 12) % CLOUD_TEXTURE_SIZE;
        const column = Math.floor(scroll);
        if (cloudPreview.pixels !== skyReference.cloudPixels || cloudPreview.column !== column) {
          cloudPreview.pixels = skyReference.cloudPixels;
          cloudPreview.column = column;
          cloudPreview.mesh = cloudMesh(cloudPreview.pixels, column);
          upload(cloudPreview.mesh, cloudPreview.buffer, gl.DYNAMIC_DRAW);
        }
        const drift = (scroll - column) * CLOUD_CELL;
        use(cloudPreview.shader, [1, 0], 1, [eye[0] + drift, eye[1], eye[2]]);
        const sunlight = clamp(cos(daylight.skyAngle * TAU) * 2 + 0.5, 0, 1);
        gl.uniform3f(cloudPreview.color, 0.1 + 0.9 * sunlight, 0.1 + 0.9 * sunlight, 0.15 + 0.85 * sunlight);
        gl.uniform2f(cloudPreview.clip, inScene ? Math.sqrt(SKY_RADIUS ** 2 - CLOUD_TOP ** 2) : 0, drift);
        // Fill depth first so only the nearest translucent cloud face contributes color.
        gl.enable(gl.DEPTH_TEST);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.colorMask(false, false, false, false);
        draw(cloudPreview.mesh, cloudPreview.buffer);
        gl.colorMask(true, true, true, true);
        gl.depthFunc(gl.EQUAL);
        gl.depthMask(false);
        draw(cloudPreview.mesh, cloudPreview.buffer);
        gl.depthMask(true);
        gl.depthFunc(gl.LESS);
        gl.disable(gl.DEPTH_TEST);
      }
      use(flat);
      if (!inScene) {
        if (showTerrain) draw(hillMesh, hillBuffer);
        finishFrame();
        return null;
      }

      if (showSkybox && skyLayer.previewVisible !== false) draw(wireMesh, wireBuffer, gl.LINES);
      draw(gridMesh, gridBuffer, gl.LINES);
      if (showBounds || editPath) {
        const outlined = selection.filter(layer => layer.previewVisible !== false && (showBounds || layer.id === editPath));
        if (outlined.length !== boundsProperties.length || outlined.some((layer, i) =>
          layer.properties !== boundsProperties[i] || (layer.type === "sine-aurora" && SkyAuroraMotion.plan(layer.properties)))) {
          const capacity = outlined.length * boundsCapacity;
          if (capacity * 7 > boundsMesh.data.length) boundsMesh = new Mesh(capacity);
          boundsMesh.length = 0;
          boundsEnds = outlined.map(({ id, type, properties }) => {
            effectBounds(boundsMesh, properties, type, animationSeconds, id === editPath);
            return boundsMesh.length;
          });
          upload(boundsMesh, boundsBuffer, gl.DYNAMIC_DRAW);
          boundsProperties = outlined.map(layer => layer.properties);
        }
        outlined.forEach(({ id }, index) => {
          use(flat, rotations.get(id));
          draw(boundsMesh, boundsBuffer, gl.LINES, boundsEnds[index - 1] ?? 0, boundsEnds[index]);
        });
        use(flat);
      }
      const previewAspect = playerAspect ?? aspect;
      if (frustumView !== playerView || frustumAspect !== previewAspect) {
        playerFrustum(frustumMesh, playerView, previewAspect);
        upload(frustumMesh, frustumBuffer, gl.DYNAMIC_DRAW);
        frustumView = playerView;
        frustumAspect = previewAspect;
      }
      draw(frustumMesh, frustumBuffer, gl.LINES);

      finishFrame();
      return sceneFrame(visibleLayers, view, aspect, cssHeight, stars, frustumMesh, showSkybox, planetImages,
        daylight, rotations, animationSeconds, constellations, sharedImages);
    }
    return { ready, draw: render };
  }

  globalThis.SkyScene = Object.freeze({ defaults, presets, ranges, maxStops: MAX_STOPS,
    radius: SKY_RADIUS, normalize, clamp, createRenderer, cameraAxes, frameSceneView, orbitAroundPlayer, gradientColor, gradientCss,
    auroraFacing });
})();
