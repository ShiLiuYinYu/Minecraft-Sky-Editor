(() => {
  "use strict";

  const MAX_STOPS = 6;
  const curtainBottom = -0.88;
  const curtainRise = 1.18;
  const curtainTop = 0.85 + curtainRise;
  // Fractions of the emitting column. The two edge regions must not overlap.
  const lowerRadius = 0.30;
  const upperRadius = 0.70;
  const layerBase = 0.26;
  const layerRise = 0.20;
  const layerFall = 0.13;
  const layerScale = 0.73;
  const defaultSweep = 144;
  const defaultHeight = 30;
  const defaultAltitude = 10;
  const noiseTypes = Object.freeze({ signed: "有符号噪声", legacy: "旧版正弦波" });
  const baseTypes = Object.freeze({ sphere: "天空球面", plane: "等高平面" });
  const { isPlane, planePoint, planeDirection, planePath } = SkyAuroraPath;
  const planeHeight = settings => 32 * settings.verticalStretch;
  const planeWaveScale = 0.30;
  const planeHarmonics = [
    [13, 4, 0.48, 0.62],
    [-5, 17, -0.63, 0.26],
    [32, 10, 0.86, 0.12]
  ];
  const planeSamples = 18;
  const maxPlaneSteps = 64;
  const planeStepScale = 6;
  const parameters = {
    Orientation: "vec4", PatternScale: "vec2", OverheadNorth: "vec2",
    RangeAxis: "vec3", RangeNorth: "vec3", RangeEast: "vec3",
    Texture: "vec4", CurtainDensity: "float", NoiseType: "int",
    Light: "vec3",
    Layers: "vec2",
    Gradient: "vec4[6]"
  };

  function pathLimits(settings) {
    const excursion = 10.65 * settings.wave + 2.5 * (settings.ribbons - 1);
    const { DEG } = SkyRange;
    return [-excursion * DEG, (defaultHeight * settings.verticalStretch + excursion) * DEG];
  }

  const planeWaveHeight = settings => planeHeight(settings) * settings.wave * planeWaveScale;

  function planeBaseOffset(settings, x, z, seconds) {
    const wave = planeHarmonics.reduce((sum, [along, across, speed, weight]) =>
      sum + weight * Math.sin(x * along + z * across + speed * seconds), 0);
    return planeWaveHeight(settings) * wave;
  }

  function planeInterval(settings, eye, ray, minRise, maxRise) {
    const amplitude = planeWaveHeight(settings);
    const bottom = settings.auroraBaseHeight - amplitude + minRise;
    const top = settings.auroraBaseHeight + amplitude + maxRise;
    let near = 0;
    let far = Infinity;
    if (Math.abs(ray[1]) > 1e-7) {
      const a = (bottom - eye[1]) / ray[1];
      const b = (top - eye[1]) / ray[1];
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    } else if (eye[1] < bottom || eye[1] > top) return null;
    const a = ray[0] ** 2 + ray[2] ** 2;
    const c = eye[0] ** 2 + eye[2] ** 2 - settings.auroraPlaneRadius ** 2;
    if (a > 1e-10) {
      const b = eye[0] * ray[0] + eye[2] * ray[2];
      const discriminant = b * b - a * c;
      if (discriminant < 0) return null;
      const root = Math.sqrt(discriminant);
      near = Math.max(near, (-b - root) / a);
      far = Math.min(far, (-b + root) / a);
    } else if (c > 0) return null;
    return far > near ? [near, far] : null;
  }

  function planeContains(settings, areas, eye, ray, seconds) {
    const signed = settings.noiseType === "signed";
    const height = planeHeight(settings);
    const minRise = signed ? -lowerRadius * settings.lowerSoftness * height : 0;
    const maxRise = height * (1 + (signed ? upperRadius * settings.upperSoftness : 0));
    const interval = planeInterval(settings, eye, ray, minRise, maxRise);
    if (!interval) return false;
    const [near, far] = interval;
    const radius = settings.auroraPlaneRadius;
    const depth = height + 2 * planeWaveHeight(settings);
    const scale = defaultSweep / 2 * SkyRange.DEG * settings.horizontalStretch;
    const rate = Math.max(Math.hypot(ray[0], ray[2]) / (planeStepScale * scale),
      Math.abs(ray[1]) * planeSamples / depth);
    const samples = signed ? SkyRange.clamp(Math.ceil((far - near) * rate), planeSamples, maxPlaneSteps) : planeSamples;
    for (let i = 0; i <= samples; i++) {
      const t = near + (far - near) * i / samples;
      const x = eye[0] + t * ray[0];
      const z = eye[2] + t * ray[2];
      const rise = eye[1] + t * ray[1] - settings.auroraBaseHeight - planeBaseOffset(settings, x / radius, z / radius, seconds);
      if (rise < minRise || rise > maxRise) continue;
      const direction = planeDirection(x, z, radius);
      if (areas.some(area => SkyRange.contains(area, direction))) return true;
    }
    return false;
  }

  function planePathContains(settings, path, eye, ray, seconds) {
    const span = Math.max(path.length, 0.002);
    return SkyAuroraPath.contains(path, ray, [0, planeHeight(settings)], eye,
      travel => planeBaseOffset(settings, travel / span, 0, seconds));
  }

  function values(settings, path, plane, seconds = 0) {
    const gradient = settings.gradient.map(({ at, color }) => [
      ...[1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16) / 255), at / 100
    ]);
    while (gradient.length < MAX_STOPS) gradient.push(gradient.at(-1));
    const { DEG } = SkyRange;
    const config = {
      Texture: [settings.wave, settings.streakDensity, settings.gapDensity, settings.gapDepth],
      CurtainDensity: settings.curtainDensity,
      Light: [settings.opacity, settings.lowerSoftness, settings.upperSoftness],
      Layers: [settings.auroraCount ?? 1, settings.ribbons],
      Gradient: gradient
    };
    if (plane) config.Plane = [settings.auroraBaseHeight, settings.auroraPlaneRadius, planeHeight(settings)];
    if (path) {
      const { segments, length } = SkyAuroraMotion.path(settings, seconds);
      return {
        ...config,
        NoiseType: settings.noiseType === "signed" ? 0 : 1,
        FlowMode: settings.flowMode === "river" ? 2 : settings.flowMode === "current" ? 1 : 0,
        Current: [settings.currentSpeed * (settings.reverseFlow ? -1 : 1), settings.strandSpeed, settings.lag, settings.variation],
        Surge: [settings.surge, settings.peaks, settings.turbulence],
        PatternScale: [Math.max(length / 2, 0.001), defaultHeight * DEG * settings.verticalStretch],
        PathCount: segments.length,
        ...(plane ? {} : { PathLimits: pathLimits(settings) }),
        PathPoints: [...segments.map(({ a, start }) => [...a, start]), [...segments.at(-1).b, length]]
      };
    }
    const { axis, north, east, start, sweep, inner, outer } = SkyRange.region(settings.auroraRange);
    const { yaw, roll } = settings.auroraRange;
    const bearing = (yaw + roll) * DEG + start + sweep / 2;
    return {
      Orientation: [start + sweep / 2, sweep / 2, inner, outer],
      PatternScale: [defaultSweep / 2 * DEG * settings.horizontalStretch, defaultHeight * DEG * settings.verticalStretch],
      OverheadNorth: [Math.sin(bearing), -Math.cos(bearing)],
      RangeAxis: axis, RangeNorth: north, RangeEast: east,
      ...config,
      NoiseType: settings.noiseType === "legacy" ? 1 : 0,
    };
  }

  function curtainLimits(ribbons) {
    const offsets = Array.from({ length: ribbons }, (_, index) =>
      layerBase + Math.min(index, 1) * layerRise - Math.max(0, index - 1) * layerFall);
    return [Math.min(...offsets) + layerScale * curtainBottom, Math.max(...offsets) + layerScale * curtainTop];
  }

  function legacyRange(settings) {
    const oldAngle = (key, fallback, min, max) => Number.isFinite(settings[key])
      ? SkyRange.clamp(Math.round(settings[key]), min, max) : fallback;
    const center = oldAngle("azimuth", 0, -180, 180);
    const sweep = oldAngle("span", defaultSweep, 25, 300);
    const altitude = oldAngle("altitude", defaultAltitude, -6, 50);
    const height = oldAngle("height", defaultHeight, 4, 45);
    const [low, high] = curtainLimits(settings.ribbons);
    return {
      ...SkyRange.sphere, start: SkyRange.wrap(center - sweep / 2 + 180, 360) - 180, sweep,
      inner: SkyRange.clamp(90 - altitude - height * high, 0, 180),
      outer: SkyRange.clamp(90 - altitude - height * low, 0, 180)
    };
  }

  function regions(settings) {
    return Array.from({ length: settings.auroraCount }, (_, index) =>
      SkyRange.region(settings.auroraRange, 360 * index / settings.auroraCount));
  }

  function pathFromRange(settings) {
    const area = SkyRange.region(settings.auroraRange);
    if (area.outer <= area.inner) return [];
    const distance = SkyRange.clamp((90 - defaultAltitude) * SkyRange.DEG, area.inner, area.outer);
    const count = Math.min(SkyAuroraPath.maxPoints, Math.max(2, Math.ceil(area.sweep / (35 * SkyRange.DEG)) + 1));
    const points = Array.from({ length: count }, (_, i) =>
      SkyRange.angles(SkyRange.point(area, area.start + i * area.sweep / (count - 1), distance)));
    return SkyAuroraPath.normalize(points, []);
  }

  function parameterTypes(path, plane, segmentCount = SkyAuroraPath.maxSegments) {
    if (!path) return plane ? { ...parameters, Plane: "vec3" } : parameters;
    const { PatternScale, Texture, CurtainDensity, Light, Layers, Gradient } = parameters;
    return { PatternScale, Texture, CurtainDensity, Light, Layers, Gradient, PathCount: "int",
      NoiseType: "int", FlowMode: "int", Current: "vec4", Surge: "vec3",
      PathPoints: `vec4[${segmentCount + 1}]`, ...(plane ? { Plane: "vec3" } : { PathLimits: "vec2" }) };
  }

  function planeCurtainSource() {
    return `
bool planeInterval(vec3 eye, vec3 ray, vec2 blur, out vec2 interval) {
    interval = vec2(0.0, 1e12);
    float amplitude = planeWaveHeight();
    vec2 limits = Plane.x + vec2(-amplitude, Plane.z + amplitude);
    limits += Plane.z * vec2(-blur.x, blur.y);
    if (abs(ray.y) > 1e-7) {
        vec2 heights = (limits - eye.y) / ray.y;
        interval = vec2(max(0.0, min(heights.x, heights.y)), max(heights.x, heights.y));
    } else if (eye.y < limits.x || eye.y > limits.y) return false;
    float a = dot(ray.xz, ray.xz);
    float c = dot(eye.xz, eye.xz) - Plane.y * Plane.y;
    if (a > 1e-10) {
        float b = dot(eye.xz, ray.xz);
        float discriminant = b * b - a * c;
        if (discriminant < 0.0) return false;
        float root = sqrt(discriminant);
        interval.x = max(interval.x, (-b - root) / a);
        interval.y = min(interval.y, (-b + root) / a);
    } else if (c > 0.0) return false;
    return interval.y > interval.x;
}

vec2 planeField(vec2 q, float rise, vec2 seed, float flow) {
    float wave = Texture.x * sin(q.x * 1.6 + q.y * 0.9 + seed.x + flow * 3.6);
    return vec2(q.x * CurtainDensity, q.y + wave * 0.52 + rise * wave * 0.12);
}

vec3 planeDensity(vec2 point, vec2 halfStep, vec2 heights, vec2 blur) {
    float radius = length(point);
    float zenithAngle = radius / Plane.y * (TAU * 0.5);
    vec2 horizontal = radius > 1e-6 ? point * (sin(zenithAngle) / radius) : vec2(0.0);
    vec3 direction = vec3(horizontal.x, cos(zenithAngle), horizontal.y);
    vec2 radial = vec2(dot(direction, RangeNorth), dot(direction, RangeEast));
    float radialLength = length(radial);
    float distanceFromAxis = atan(radialLength, dot(direction, RangeAxis));
    float inner = distanceFromAxis - Orientation.z;
    float outer = Orientation.w - distanceFromAxis;
    if (min(inner, outer) < 0.0) return vec3(0.0);
    float radialWidth = min(0.20, (Orientation.w - Orientation.z) * 0.30);
    float innerWidth = min(radialWidth, 2.0 * Orientation.z);
    float outerWidth = min(radialWidth, TAU - 2.0 * Orientation.w);
    float edge = min(innerWidth > 0.0 ? smoothstep(0.0, innerWidth, inner) : 1.0,
                     outerWidth > 0.0 ? smoothstep(0.0, outerWidth, outer) : 1.0);
    float azimuth = radialLength > 1e-7 ? atan(radial.y, radial.x) : 0.0;
    float flow = AuroraTime * 0.074;
    vec3 density = vec3(0.0);
    int groups = int(Layers.x);
    int layerCount = int(Layers.y);
    bool closed = Orientation.y >= TAU * 0.5;
    for (int group = 0; group < groups; group++) {
        float groupAngle = TAU * float(group) / Layers.x;
        float offset = mod(azimuth - Orientation.x - groupAngle + TAU * 0.5, TAU) - TAU * 0.5;
        float margin = Orientation.y - abs(offset);
        if (!closed && margin <= 0.0) continue;
        float side = closed ? 1.0 : smoothstep(0.0, min(0.20, Orientation.y * 0.30), margin);
        vec2 east = vec2(-OverheadNorth.y, OverheadNorth.x);
        vec2 north = OverheadNorth * cos(groupAngle) + east * sin(groupAngle);
        mat2 basis = mat2(-north.y, north.x, north.x, north.y) / (30.0 * PatternScale.x);
        vec2 q = basis * point;
        vec2 delta = basis * halfStep;
        for (int layer = 0; layer < layerCount; layer++) {
            float index = float(layer);
            vec2 seed = float(group) * vec2(4.77, 3.67) + index * vec2(3.23, 2.13);
            float rise = 0.5 * (heights.x + heights.y);
            float ridge;
            if (NoiseType == 1) {
                vec2 field = planeField(q, rise, seed, flow);
                float streak = sin(field.y * 1.25 + index * 0.85 + Texture.x * sin(field.x * 1.5 + seed.x + flow * 4.2));
                ridge = exp(-pow(abs(streak) / (0.11 + rise * 0.09), 1.35));
                if (Light.y > 0.0) ridge *= smoothstep(0.0, Light.y * 0.47, rise);
                if (Light.z > 0.0) ridge *= smoothstep(0.0, Light.z * 0.75, 1.0 - rise);
            } else {
                vec2 ends = vec2(foldedNoise(planeField(q - delta, clamp(heights.x, 0.0, 1.0), seed, flow) + seed, flow),
                                 foldedNoise(planeField(q + delta, clamp(heights.y, 0.0, 1.0), seed, flow) + seed, flow));
                ridge = integratedRidge(ends, heights, blur, vec2(0.11, 0.09), rise);
            }
            float detail = 1.0;
            if (Texture.y > 0.0) {
                float grain = signedNoise(vec3(q * (1.0 + Texture.y * 0.56) + seed, flow * 1.6));
                detail = mix(0.52, 1.25, smoothstep(-0.64, 0.66, grain));
            }
            if (Texture.z > 0.0 && Texture.w > 0.0) {
                float grain = signedNoise(vec3(q * Texture.z * 0.38 + seed, flow + 12.7));
                detail *= 1.0 - Texture.w * smoothstep(0.14, 0.84, grain);
            }
            density += colorAtHeight(rise) * exp(-rise * 2.3) * ridge * detail * side * (layer == 0 ? 1.0 : 0.41 / sqrt(index));
        }
    }
    return density * edge;
}

float planeRise(vec3 point) {
    return (point.y - Plane.x - planeBaseOffset(point.xz / Plane.y)) / Plane.z;
}

vec3 aurora(vec3 direction, vec3 eye) {
    vec3 ray = normalize(direction);
    vec2 interval;
    vec2 blur = NoiseType == 0 ? curtainBlur() : vec2(0.0);
    if (Orientation.w <= Orientation.z || !planeInterval(eye, ray, blur, interval)) return vec3(0.0);
    float span = interval.y - interval.x;
    vec3 light = vec3(0.0);
    if (NoiseType == 1) {
        for (int i = 0; i < ${planeSamples}; i++) {
            float t = mix(interval.x, interval.y, (float(i) + 0.5) / ${planeSamples}.0);
            vec3 point = eye + t * ray;
            float rise = planeRise(point);
            if (rise < 0.0 || rise > 1.0) continue;
            light += planeDensity(point.xz, vec2(0.0), vec2(rise), blur);
        }
        light *= 3.0 / ${planeSamples}.0 * min(span / Plane.z, 3.0);
    } else {
        // Align shallow rays to the horizontal field, not to slices of constant height.
        float depth = Plane.z + 2.0 * planeWaveHeight();
        float rate = max(length(ray.xz) / (${planeStepScale}.0 * PatternScale.x), abs(ray.y) * ${planeSamples}.0 / depth);
        float stride = max(span / ${maxPlaneSteps}.0, 1.0 / rate);
        float first = floor(interval.x / stride);
        float start = interval.x;
        float rise = planeRise(eye + start * ray);
        for (int i = 0; i <= ${maxPlaneSteps} && start < interval.y; i++) {
            float end = min(interval.y, (first + float(i + 1)) * stride);
            vec2 heights = vec2(rise, planeRise(eye + end * ray));
            rise = heights.y;
            float from = start;
            start = end;
            float slope = heights.y - heights.x;
            vec2 clip = vec2(0.0, 1.0);
            if (abs(slope) > 1e-6) {
                vec2 hit = (vec2(-blur.x, 1.0 + blur.y) - heights.x) / slope;
                clip = vec2(max(0.0, min(hit.x, hit.y)), min(1.0, max(hit.x, hit.y)));
                if (clip.x >= clip.y) continue;
            } else if (rise < -blur.x || rise > 1.0 + blur.y) continue;
            vec2 segment = mix(vec2(from), vec2(end), clip);
            vec2 point = eye.xz + ray.xz * (0.5 * (segment.x + segment.y));
            float lengthAlongRay = segment.y - segment.x;
            light += planeDensity(point, ray.xz * (0.5 * lengthAlongRay), heights.x + slope * clip, blur) * lengthAlongRay;
        }
        // Cap grazing rays using the unblurred slab depth to keep brightness stable.
        light *= 3.0 * min(1.0 / Plane.z, 3.0 * max(abs(ray.y) / depth, 1.0 / span));
    }
    return (1.0 - exp(-light)) * Light.x;
}
`;
  }

  function fragment(settings, path = Boolean(settings?.auroraPath && !settings.auroraRange), plane = isPlane(settings)) {
    const config = settings && values(settings, path, plane);
    const moving = path && SkyAuroraMotion.plan(settings);
    const literal = number => number.toFixed(8);
    const vector = parts => `vec${parts.length}(${parts.map(literal).join(", ")})`;
    const declarations = Object.entries(parameterTypes(path, plane, config?.PathCount)).map(([name, type]) => {
      const [base, count] = type.split("[");
      const declaration = `${base} ${name}${count ? "[" + count : ""}`;
      if (!config || (moving && (name === "PathPoints" || name === "PatternScale"))) return `uniform ${declaration};`;
      const value = count ? `${type}(${config[name].map(vector).join(", ")})`
        : type === "int" ? config[name] : type === "float" ? literal(config[name]) : vector(config[name]);
      return `const ${declaration} = ${value};`;
    }).join("\n");
    const planeWave = planeHarmonics.map(([x, z, speed, weight]) =>
      `${literal(weight)} * sin(dot(coordinate, ${vector([x, z])}) + AuroraTime * ${literal(speed)})`).join("\n         + ");

    return `
${declarations}
uniform float AuroraTime;
${path && (!settings || config.FlowMode !== 0) ? "uniform float FlowTime;" : ""}

const float TAU = 6.28318530718;

${plane ? `
float planeWaveHeight() {
    return Plane.z * Texture.x * ${literal(planeWaveScale)};
}

float planeBaseOffset(vec2 coordinate) {
    return planeWaveHeight() * (${planeWave});
}
` : ""}

// Hash the four corners of one horizontal lattice plane together.
vec4 lattice(ivec3 cell) {
    uvec4 x = uvec4(cell.x) + uvec4(0u, 1u, 0u, 1u);
    uvec4 y = uvec4(cell.y) + uvec4(0u, 0u, 1u, 1u);
    uvec4 hash = x * 0x9e3779b1u ^ y * 0x85ebca77u ^ uint(cell.z) * 0xc2b2ae3du;
    hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
    hash = (hash ^ (hash >> 15u)) * 0x846ca68bu;
    hash ^= hash >> 16u;
    return vec4(hash >> 8u) * (2.0 / 16777215.0) - 1.0;
}

float planeNoise(ivec3 cell, vec2 f) {
    vec4 corners = lattice(cell);
    return mix(mix(corners.x, corners.y, f.x), mix(corners.z, corners.w, f.x), f.y);
}

float signedNoise(vec3 p) {
    ivec3 cell = ivec3(floor(p));
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(planeNoise(cell, f.xy), planeNoise(cell + ivec3(0, 0, 1), f.xy), f.z);
}

float foldedNoise(vec2 q, float phase) {
    mat2 rotation = mat2(0.81, 0.59, -0.59, 0.81);
    float noise = signedNoise(vec3(q, phase));
    q = rotation * q * 2.06 + vec2(3.1, 1.6);
    noise += 0.57 * signedNoise(vec3(q, phase * 1.83));
    q = rotation * q * 2.02 + vec2(1.7, 2.9);
    return noise + 0.32 * signedNoise(vec3(q, phase * 3.31));
}

vec3 colorAtHeight(float height) {
    for (int i = 1; i < ${MAX_STOPS}; i++) {
        vec4 upper = Gradient[i];
        if (height <= upper.a) {
            vec4 lower = Gradient[i - 1];
            return mix(lower.rgb, upper.rgb, (height - lower.a) / (upper.a - lower.a));
        }
    }
    return Gradient[${MAX_STOPS - 1}].rgb;
}

float legacyRandom(uint seed, uint cycle, uint channel) {
    uint hash = seed * 0x9e3779b1u ^ cycle * 0x85ebca6bu ^ channel * 0xc2b2ae35u;
    hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
    hash = (hash ^ (hash >> 15u)) * 0x846ca68bu;
    return float((hash ^ (hash >> 16u)) >> 8u) / 16777216.0;
}

float legacyStreakLight(float u, int group, int layer) {
    int count = int(Texture.y);
    if (count == 0) return 0.86;
    float widthScale = inversesqrt(1.0 + 0.055 * float(count - 1));
    float highlight = 0.0;
    for (int index = 0; index < count; index++) {
        uint seed = uint(1 + group * 1201 + layer * 197 + index);
        float clock = AuroraTime / mix(2.1, 5.0, legacyRandom(seed, 0u, 0u)) + legacyRandom(seed, 0u, 1u);
        uint cycle = uint(int(floor(clock)));
        float age = fract(clock);
        float envelope = smoothstep(0.06, 0.30, age) * (1.0 - smoothstep(0.63, 0.93, age));
        if (envelope <= 0.0) continue;
        float drift = (legacyRandom(seed, cycle, 6u) - 0.5) * 0.07;
        float center = mix(0.025, 0.975, legacyRandom(seed, cycle, 2u)) + (age - 0.5) * drift;
        float width = mix(0.015, 0.055, legacyRandom(seed, cycle, 3u)) * widthScale;
        float distance = abs(fract(u - center + 0.5) - 0.5);
        highlight += mix(0.55, 1.0, legacyRandom(seed, cycle, 4u)) * envelope * (1.0 - smoothstep(0.0, width, distance));
    }
    return 0.77 + 0.56 * min(1.0, highlight);
}

${path ? `
// Integrate the varying velocity. Multiplying elapsed time by an oscillating
// speed would eventually cause the current to reverse and accelerate.
float travelAt(float time) {
    return Current.x * (time + Current.w * sin(time * 0.83) / 0.83);
}

float pathLight(float u, float rise, float variation, int layer) {
    if (FlowMode == 0 && NoiseType == 1) return legacyStreakLight(u, 0, layer);
    float distance = 0.0;
    ${!settings || config.FlowMode !== 0 ? "if (FlowMode != 0) distance = travelAt(FlowTime - rise * Current.z);" : ""}
    float seed = variation * 2.13 + 5.73;
    float q = u - distance;
    float phase = FlowMode == 0 ? AuroraTime * 0.16 : 0.0;
    float bend = 0.0;
    if (NoiseType == 0 && FlowMode != 0) {
        bend = Surge.z * 0.055 * foldedNoise(vec2(q * 5.0, seed + rise * 0.7), 0.23);
    }
    float fine = (u - distance * Current.y + bend * 0.35) * Texture.y;
    float strands = 1.0;
    if (Texture.y > 0.0) {
        float detail = NoiseType == 0 ? foldedNoise(vec2(fine * 4.0, seed + rise * 0.45), phase)
                                       : sin(TAU * fine + seed);
        strands = 0.62 + 0.7 * smoothstep(-0.6, 0.8, detail);
    }
    float wave = (q + bend) * Surge.y;
    float crest = pow(max(0.0, 0.5 + 0.5 * cos(TAU * wave + variation * 0.4)), 3.0);
    float pulse = FlowMode == 2 ? mix(1.0, 0.34 + 1.85 * crest, Surge.x) : 1.0;
    return strands * pulse;
}
` : ""}

float legacyHeight(float u, float elevation, float layerOffset, float variation) {
    float angle = TAU * (0.5 + (u - 0.5) * CurtainDensity);
    float fold = 6.7 * sin(angle + AuroraTime * 0.48 + variation)
               + 2.7 * sin(angle * 2.65 - AuroraTime * 0.63 + variation * 1.4)
               + 1.25 * sin(angle * 5.3 + AuroraTime * 0.86 + variation);
    float loft = ${defaultHeight.toFixed(1)} * (0.82 + 0.18 * sin(TAU * 1.6 * u + variation - AuroraTime * 0.25));
${plane ? `
    loft *= 1.0 + Texture.x * (fold / 10.65 - 1.0) * 0.13;
    return elevation / loft;
` : `
    float base = 5.0 * layerOffset + Texture.x * fold;
    return (elevation - base) / loft;
`}
}

vec3 legacyGroupLight(float offset, float height, int group, int layerCount) {
    vec3 light = vec3(0.0);
    float elevation = height * ${defaultHeight.toFixed(1)};
    for (int layer = layerCount - 1; layer >= 0; layer--) {
        float layerOffset = float(layer) - (Layers.y - 1.0) * 0.5;
        float variation = float(group) * 1.37 + float(layer) * 0.95;
        float u = 0.5 + (offset - radians(8.0) * layerOffset) / (2.0 * PatternScale.x);
${path ? "" : `
        float column = u;
        // Reverse the height-dependent lean from the original curtain mesh.
        for (int i = 0; i < 2; i++) {
            float rise = clamp(legacyHeight(u, elevation, layerOffset, variation), 0.0, 1.0);
            float lean = Texture.x * radians(3.5 * sin(TAU * 2.0 * u + variation)
                                          + 1.4 * sin(AuroraTime * 0.45 + 3.0 * u));
            u = column - rise * lean / (2.0 * PatternScale.x);
        }
`}
        float rise = legacyHeight(u, elevation, layerOffset, variation);
        if (rise < 0.0 || rise > 1.0) continue;
        float lower = Light.y > 0.0 ? smoothstep(0.0, Light.y * 0.55, rise) : 1.0;
        float upper = Light.z > 0.0 ? smoothstep(0.0, Light.z * 0.75, 1.0 - rise) : 1.0;
        float ridge = (rise - 0.23) * 3.8;
        float alpha = lower * upper * (0.52 + 0.48 * exp(-ridge * ridge));
        float flow = 0.80 + 0.20 * sin(TAU * 2.15 * u + variation - AuroraTime * 0.74);
        float gaps = 1.0;
        if (Texture.z > 0.0 && Texture.w > 0.0) {
            float bend = min(2.0, Texture.z * 0.40) * sin(TAU * 2.3 * u + variation);
            float wave = cos(TAU * Texture.z * u + bend - AuroraTime * 0.55 + variation * 1.28);
            gaps -= Texture.w * smoothstep(0.15, 0.90, wave);
        }
        alpha *= (layer == 0 ? 0.74 : 0.49) * ${path ? "pathLight(u, rise, variation, layer)" : "legacyStreakLight(u, group, layer)"} * flow * gaps;
        ${path ? "alpha = min(1.0, alpha);" : ""}
        light = mix(light, colorAtHeight(rise), alpha);
    }
    return light;
}

${path ? "" : `
vec2 curtainBlur() {
    return Light.yz * vec2(${lowerRadius}, ${upperRadius});
}

// Spread each end over both sides of its original edge. The integral of
// smoothstep maps back to the source height; its derivative preserves light.
float softenCurtain(inout float rise, vec2 blur) {
    bool lower = rise < blur.x;
    float radius = lower ? blur.x : blur.y;
    float distance = lower ? rise : 1.0 - rise;
    if (radius <= 0.0 || distance >= radius) return 1.0;
    float t = 0.5 + 0.5 * distance / radius;
    float source = radius * t * t * t * (2.0 - t);
    rise = lower ? source : 1.0 - source;
    return smoothstep(0.0, 1.0, t);
}

// Integrate a narrow (1 + x*x)^(-3/2) ridge across a linear noise segment.
// This form of the mean and centroid is stable even when both endpoints coincide.
float ridgeSegment(vec2 ends, vec2 heights, vec2 blur, vec2 widths, out float rise) {
    float mid = clamp(0.5 * (heights.x + heights.y), 0.0, 1.0);
    float width = widths.x + mid * widths.y;
    float spread = max(0.0, max(blur.x - mid, blur.y - (1.0 - mid)));
    float radius = 0.40 * width + 0.20 * spread;
    vec2 d = sqrt(ends * ends + radius * radius);
    float product = d.x * d.y;
    rise = mix(heights.x, heights.y, d.x / (d.x + d.y));
    // Match the area of the original exp(-abs(x)^1.35) profile.
    float weight = softenCurtain(rise, blur);
    return weight * 0.92 * width * (product + radius * radius - ends.x * ends.y) / (product * (d.x + d.y));
}

// A narrow feather may fit entirely inside one noise segment. Resolve its
// brightness before combining the segment, reusing the same noise endpoints.
float integratedRidge(vec2 ends, vec2 heights, vec2 blur, vec2 widths, out float rise) {
    if (heights.y < heights.x) {
        heights = heights.yx;
        ends = ends.yx;
    }
    bool lower = heights.x < blur.x;
    float radius = lower ? blur.x : blur.y;
    float span = heights.y - heights.x;
    if (span <= 1e-6 || radius <= 0.0 || (!lower && heights.y <= 1.0 - radius)) {
        return ridgeSegment(ends, heights, blur, widths, rise);
    }

    // Anchor cuts to the feather, so even a 1% transition gets the same resolution.
    const int slices = 6;
    float base = (lower ? 0.0 : 1.0) - radius;
    float stepSize = 2.0 * radius / float(slices);
    int first = max(0, int(floor((heights.x - base) / stepSize)) + 1);
    if (base + float(first) * stepSize >= heights.y) return ridgeSegment(ends, heights, blur, widths, rise);

    float total = 0.0;
    float moment = 0.0;
    float from = 0.0;
    for (int i = first; i <= slices + 1; i++) {
        float cut = base + float(i) * stepSize;
        float to = i > slices ? 1.0 : clamp((cut - heights.x) / span, from, 1.0);
        vec2 t = vec2(from, to);
        vec2 h = heights.x + span * t;
        vec2 field = mix(vec2(ends.x), vec2(ends.y), t);
        float center;
        float weight = (to - from) * ridgeSegment(field, h, blur, widths, center);
        total += weight;
        moment += weight * center;
        if (to >= 1.0) break;
        from = to;
    }
    rise = moment / max(total, 1e-8);
    return total;
}
`}

${path ? `
float crossBearing(vec2 a, vec2 b) {
    return a.x * b.y - a.y * b.x;
}

vec3 aurora(vec3 direction${plane ? ", vec3 eye" : ""}) {
    vec3 ray = normalize(direction);
    float horizontal = length(ray.xz);
    if (horizontal <= 1e-7) return vec3(0.0);
    vec2 bearing = ray.xz / horizontal;
    ${plane ? "float slope = ray.y / horizontal;" : "float pitch = atan(ray.y, horizontal);"}
    float span = 2.0 * PatternScale.x;
    float endFade = min(0.22, 0.16 * span);
    const float edgeWidth = ${literal(SkyAuroraPath.edgeWidth)};
    vec3 light = vec3(0.0);
    // A vertical column keeps its horizontal bearing. A folded path can cross that meridian more than once.
    vec4 previous = PathPoints[0];
    ${plane ? "previous.xyz -= eye;" : ""}
    float from = crossBearing(bearing, previous.xz);
    for (int i = 0; i < PathCount; i++) {
        vec4 a = previous;
        vec4 next = PathPoints[i + 1];
        ${plane ? "next.xyz -= eye;" : ""}
        float to = crossBearing(bearing, next.xz);
        float start = from;
        previous = next;
        from = to;
        // Use a narrow feather for almost edge-on spans whose projected width would vanish.
        bool crossing = (start < 0.0) != (to < 0.0);
        float width = edgeWidth * dot(a.xz, next.xz);
        if (!crossing && abs(crossBearing(a.xz, next.xz)) >= width) continue;
        float t = crossing ? start / (start - to) : 0.5;
        vec3 base = mix(a.xyz, next.xyz, t);
        float forward = dot(bearing, base.xz);
        if (forward <= 1e-7) continue;
${plane ? `
        float travel = mix(a.w, next.w, t);
        float height = (forward * slope - base.y - planeBaseOffset(vec2(travel / span, 0.0))) / Plane.z;
        if (height < 0.0 || height > 1.0) continue;
` : `
        float distance = pitch - atan(base.y, length(base.xz));
        if (distance < PathLimits.x || distance > PathLimits.y) continue;
        float height = distance / PatternScale.y;
        float travel = a.w + atan(length(cross(a.xyz, base)), dot(a.xyz, base));
`}
        float fade = smoothstep(0.0, endFade, min(travel, span - travel));
        if (!crossing) fade *= 1.0 - smoothstep(0.0, edgeWidth * forward, abs(crossBearing(bearing, base.xz)));
        if (fade <= 0.0) continue;
        light = max(light, legacyGroupLight(travel - PatternScale.x, height, 0, int(Layers.y)) * fade);
    }
    return light * Light.x;
}
` : plane ? planeCurtainSource() : `
vec2 overheadPoint(vec2 slope, float rise, float thickness) {
    // The same horizontal footprint emits at every world height along a curtain.
    return slope * (1.0 + 0.75 * thickness * rise);
}

vec3 curtain(vec2 p, float overheadScale, vec2 seed, bool overhead) {
    vec2 blurRadius = curtainBlur();
    if (!overhead && (p.y < ${curtainBottom} - ${curtainRise} * blurRadius.x ||
                      p.y > ${curtainTop} + ${curtainRise} * blurRadius.y)) return vec3(0.0);

    float flow = AuroraTime * 0.074;
    float detail = 1.0;
    if (Texture.y > 0.0) {
        float grain = signedNoise(vec3(p.x * (2.0 + Texture.y * 1.65), seed.x, flow * 1.6 + seed.y));
        detail = mix(0.52, 1.25, smoothstep(-0.64, 0.66, grain));
    }
    if (Texture.z > 0.0 && Texture.w > 0.0) {
        float grain = signedNoise(vec3(p.x * Texture.z * 0.72, seed.y + 12.7, flow + seed.x));
        detail *= 1.0 - Texture.w * smoothstep(0.14, 0.84, grain);
    }

    // Anchor samples to the noise field so each vertical column follows the same folds.
    const float steps = 24.0;
    float anchor = overhead ? 0.0 : (p.y - ${curtainBottom}) / ${curtainRise};
    float start = -blurRadius.x;
    float end = 1.0 + blurRadius.y;
    if (!overhead) {
        start = max(start, (p.y - 0.85) / ${curtainRise});
        end = min(end, anchor);
    }
    int first = int(floor((start - anchor) * steps));
    int last = int(ceil((end - anchor) * steps));
    vec3 light = vec3(0.0);
    float previous = 0.0;
    for (int i = first; i <= last; i++) {
        float altitude = anchor + float(i) / steps;
        float baseY = overhead ? 0.0 : p.y - ${curtainRise} * altitude;
        float patternY = baseY;
        float perspective = 1.0 / max(0.76, 1.82 + baseY * 0.83);
        vec2 q = vec2(p.x * 3.55, patternY + 0.42) * perspective;
        if (overhead) {
            q = overheadPoint(p, altitude, overheadScale) * 4.0 + vec2(0.62, 0.38);
            patternY = q.y;
        }
        float warp = sin(q.x * 2.4 + patternY * 2.8 + seed.x + flow * 1.6);
        q += vec2(warp * 0.14, (warp * 0.18 + baseY * 0.52)) * Texture.x;
        vec2 noisePoint = overhead ? q * vec2(0.9, 0.74) * CurtainDensity : vec2(q.x * CurtainDensity, q.y);
        float noise = foldedNoise(noisePoint + seed, flow);
        float streak = overhead ? noise + 0.38 * sin(q.y * 1.8 * CurtainDensity + seed.x) : noise;
        float a = previous;
        previous = streak;
        if (i == first) continue;

        // Clip the first and last intervals instead of dropping entire samples at the edge.
        float from = max(start, altitude - 1.0 / steps);
        float to = min(end, altitude);
        if (to <= from) continue;
        vec2 ends = mix(vec2(a), vec2(streak), 1.0 + (vec2(from, to) - altitude) * steps);
        float rise;
        float ridge = integratedRidge(ends, vec2(from, to), blurRadius, vec2(0.045, 0.062), rise);
        float upper = overhead ? 1.0 : 1.0 - smoothstep(0.35, 0.85, baseY + 0.5 * ${curtainRise} / steps);
        float fade = exp(-rise * (overhead ? 1.9 : 3.5));
        light += colorAtHeight(rise) * (ridge * fade * (to - from) * upper);
    }
    // Preserve the exposure of the original 18 samples at 0.59 each.
    return light * (detail * 10.62);
}

vec3 aurora(vec3 direction) {
    vec3 ray = normalize(direction);
    vec2 radial = vec2(dot(ray, RangeNorth), dot(ray, RangeEast));
    float radialLength = length(radial);
    float axisProjection = dot(ray, RangeAxis);
    float distanceFromAxis = atan(radialLength, axisProjection);
    float radialSpan = Orientation.w - Orientation.z;
    if (radialSpan <= 0.0) return vec3(0.0);
    float innerMargin = distanceFromAxis - Orientation.z;
    float outerMargin = Orientation.w - distanceFromAxis;
    if (min(innerMargin, outerMargin) < 0.0) return vec3(0.0);

    bool closed = Orientation.y >= TAU * 0.5;
    float oppositeEdge = TAU * 0.5 - Orientation.w;
    // Vary the fade width with stationary spherical noise so bright curtains dissolve along the edge.
    float edgeScale = NoiseType == 1 ? 1.0
        : 1.0 + 0.40 * signedNoise(vec3(radial, axisProjection) * 12.0 + vec3(13.6, 7.2, 4.1));
    float radialFalloff = min(0.24, 0.30 * radialSpan) * edgeScale;
    // Fade narrower rings around each pole as the corresponding edge contracts to a point.
    float innerFalloff = min(radialFalloff, 2.0 * Orientation.z);
    float outerFalloff = min(radialFalloff, 2.0 * oppositeEdge);
    float innerFade = innerFalloff > 0.0
        ? smoothstep(0.0, innerFalloff, innerMargin) : 1.0;
    float outerFade = outerFalloff > 0.0
        ? smoothstep(0.0, outerFalloff, outerMargin) : 1.0;
    float radialFade = min(innerFade, outerFade);
    if (radialFade <= 0.0) return vec3(0.0);
    float middleRadius = sin(0.5 * (Orientation.z + Orientation.w));
    float sideFalloff = min(0.31, 0.38 * middleRadius * sin(min(Orientation.y, TAU * 0.25))) * edgeScale;
    float azimuth = radialLength < 1e-7 ? 0.0 : atan(radial.y, radial.x);
    float groupWidth = TAU / Layers.x;
    int groups = int(Layers.x);
    int layerCount = int(Layers.y);
    float last = Layers.y - 1.0;
    float firstOffset = ${layerBase};
    float lastOffset = firstOffset + min(last, 1.0) * ${layerRise.toFixed(2)} - max(0.0, last - 1.0) * ${layerFall};
    float lower = min(firstOffset, lastOffset) + ${layerScale} * ${curtainBottom};
    float upper = firstOffset + min(last, 1.0) * ${layerRise.toFixed(2)} + ${layerScale} * ${curtainTop};
    vec2 padding = ${layerScale * curtainRise} * curtainBlur();
    // Measure curtain height from a fixed angle so the range clips the field without resizing it.
    float baseAngle = radians(${(90 - defaultAltitude).toFixed(1)});
    float height = (baseAngle - distanceFromAxis) / PatternScale.y;
    const float bandSpacing = 1.7;
    // Keep the regular curtain outside the poles. Close to a pole, crossfade
    // light from a local chart, avoiding interpolation across wrapped bearings.
    const float poleRadius = 0.55;
    float poleDistance = min(distanceFromAxis, TAU * 0.5 - distanceFromAxis);
    float poleBlend = 1.0 - smoothstep(0.5 * poleRadius, poleRadius, poleDistance);
    float overheadBlend = smoothstep(0.80, 0.97, ray.y);
    float overheadScale = PatternScale.y / ${(defaultHeight * Math.PI / 180).toFixed(8)};
    vec2 raySlope = ray.xz / max(ray.y, 0.80);
    vec3 transmittance = vec3(1.0);
    for (int group = 0; group < groups; group++) {
        float groupAngle = float(group) * groupWidth;
        float heading = Orientation.x + groupAngle;
        float offset = mod(azimuth - heading + TAU * 0.5, TAU) - TAU * 0.5;
        float bearingMargin = Orientation.y - abs(offset);
        if (!closed && bearingMargin <= 0.0) continue;
        // The sine of the distance to the side arc goes to zero where the sides meet at a pole.
        float sideMargin = radialLength * sin(min(bearingMargin, TAU * 0.25));
        float sideFade = closed ? 1.0 : smoothstep(0.0, sideFalloff, sideMargin);
        if (sideFade <= 0.0) continue;
        float seam = closed ? 1.0 - smoothstep(-TAU * 0.5, -TAU * 0.4, offset) : 0.0;
        if (NoiseType == 1) {
            vec3 legacy = legacyGroupLight(offset, height, group, layerCount);
            if (seam > 0.0) legacy = mix(legacy, legacyGroupLight(offset + TAU, height, group, layerCount), seam);
            // The legacy curtains stop short of the poles, where the bearing becomes undefined.
            float poleFade = smoothstep(0.0, radians(3.0), poleDistance);
            transmittance *= 1.0 - legacy * (sideFade * poleFade);
            continue;
        }
        vec3 groupLight = vec3(0.0);
        vec2 local = vec2(0.0);
        if (poleBlend > 0.0 && overheadBlend < 1.0) {
            vec2 forward = vec2(cos(heading), sin(heading));
            float side = dot(radial, vec2(-forward.y, forward.x));
            float across = dot(radial, forward);
            float poleHeight = distanceFromAxis < TAU * 0.25 ? 0.43 : 0.32;
            local = vec2(side / PatternScale.x, mix(lower, upper, poleHeight) + across * 0.60 / PatternScale.y);
        }
        vec2 ground = vec2(0.0);
        if (overheadBlend > 0.0) {
            vec2 east = vec2(-OverheadNorth.y, OverheadNorth.x);
            vec2 north = OverheadNorth * cos(groupAngle) + east * sin(groupAngle);
            ground = vec2(dot(raySlope, vec2(-north.y, north.x)), dot(raySlope, north)) / PatternScale.x;
        }
        vec4 weights = vec4((1.0 - overheadBlend) * vec3((1.0 - poleBlend) * vec2(1.0 - seam, seam), poleBlend), overheadBlend);
        int chartCount = overheadBlend > 0.0 ? 4 : (poleBlend > 0.0 ? 3 : (seam > 0.0 ? 2 : 1));
        for (int chart = 0; chart < chartCount; chart++) {
            if (weights[chart] <= 0.0) continue;
            bool overheadChart = chart == 3;
            bool localChart = chart == 2;
            vec2 coordinates = localChart ? local : vec2((offset + float(chart) * TAU) / PatternScale.x, height);
            // Each band has its own folds. Sample the adjacent band where their envelopes overlap.
            float band = overheadChart ? 0.0 : floor((coordinates.y - lower + padding.x) / bandSpacing);
            float bandHeight = coordinates.y - band * bandSpacing;
            int bandCount = !overheadChart && bandHeight + bandSpacing < upper + padding.y ? 2 : 1;
            for (int neighbor = 0; neighbor < bandCount; neighbor++) {
                float bandIndex = band - float(neighbor);
                float sampleHeight = bandHeight + float(neighbor) * bandSpacing;
                vec2 bandSeed = vec2(2.18, 4.27) + float(group) * vec2(4.77, 3.67) + bandIndex * vec2(8.37, 6.71);
                for (int layer = 0; layer < layerCount; layer++) {
                    float index = float(layer);
                    float layerOffset = ${layerBase} + min(index, 1.0) * ${layerRise.toFixed(2)} - max(0.0, index - 1.0) * ${layerFall};
                    vec2 seed = bandSeed + index * vec2(3.23, 2.13);
                    float strength = layer == 0 ? 1.0 : 0.41 / sqrt(index);
                    vec2 p = overheadChart ? ground * (1.0 + 0.16 * index)
                                          : vec2(coordinates.x, (sampleHeight - layerOffset) / ${layerScale});
                    groupLight += curtain(p, overheadScale, seed, overheadChart) * (strength * weights[chart]);
                }
            }
        }
        transmittance *= mix(vec3(1.0), exp(-groupLight), sideFade);
    }
    return (1.0 - transmittance) * (Light.x * radialFade);
}
`}
`;
  }

  function bind(gl, program, path = false, plane = false) {
    const setters = { vec4: "uniform4fv", vec3: "uniform3fv", vec2: "uniform2fv", float: "uniform1f", int: "uniform1i" };
    const bindings = Object.entries(parameterTypes(path, plane)).map(([name, type]) => {
      const [base, count] = type.split("[");
      return { name, setter: setters[base], array: Boolean(count),
        location: gl.getUniformLocation(program, count ? name + "[0]" : name) };
    });
    const timeUniform = gl.getUniformLocation(program, "AuroraTime");
    const flowUniform = path && gl.getUniformLocation(program, "FlowTime");
    return {
      settings(settings, seconds) {
        const config = values(settings, path, plane, seconds);
        for (const { name, setter, array, location } of bindings) {
          gl[setter](location, array ? config[name].flat() : config[name]);
        }
      },
      time(seconds, animationSeconds) {
        gl.uniform1f(timeUniform, seconds);
        if (flowUniform) gl.uniform1f(flowUniform, animationSeconds);
      }
    };
  }

  const isType = type => type === "aurora" || type === "sine-aurora";
  globalThis.SkyAurora = Object.freeze({ fragment, bind, legacyRange, regions, pathFromRange, pathLimits,
    planePoint, planeDirection, planePath, planeContains, planePathContains, isPlane, isType, baseTypes, noiseTypes, maxStops: MAX_STOPS });
})();
