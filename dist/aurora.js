(() => {
  "use strict";

  const MAX_STOPS = 6;
  const curtainBottom = -0.88;
  const curtainTop = 2.03;
  const layerBase = 0.26;
  const layerRise = 0.20;
  const layerFall = 0.13;
  const layerScale = 0.73;
  const parameters = {
    Orientation: "vec4",
    RangeAxis: "vec3", RangeNorth: "vec3", RangeEast: "vec3",
    Texture: "vec4",
    Light: "vec3",
    Layers: "vec2",
    Gradient: "vec4[6]"
  };

  function values(settings) {
    const gradient = settings.gradient.map(({ at, color }) => [
      ...[1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16) / 255), at / 100
    ]);
    while (gradient.length < MAX_STOPS) gradient.push(gradient.at(-1));
    const { axis, north, east, start, sweep, inner, outer } = SkyRange.region(settings.auroraRange);
    return {
      Orientation: [start + sweep / 2, sweep / 2, inner, outer],
      RangeAxis: axis, RangeNorth: north, RangeEast: east,
      Texture: [settings.wave, settings.streakDensity, settings.gapDensity, settings.gapDepth],
      Light: [settings.opacity, settings.lowerSoftness, settings.upperSoftness],
      Layers: [settings.auroraCount, settings.ribbons],
      Gradient: gradient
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
    const sweep = oldAngle("span", 144, 25, 300);
    const altitude = oldAngle("altitude", 10, -6, 50);
    const height = oldAngle("height", 30, 4, 45);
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

  function fragment(settings) {
    let declarations = `uniform vec4 Orientation, Texture;
uniform vec3 Light, RangeAxis, RangeNorth, RangeEast;
uniform vec2 Layers;
uniform vec4 Gradient[${MAX_STOPS}];`;
    if (settings) {
      const config = values(settings);
      const literal = number => number.toFixed(8);
      const vector = parts => `vec${parts.length}(${parts.map(literal).join(", ")})`;
      declarations = Object.entries(parameters).map(([name, type]) => {
        if (name === "Gradient") {
          return `const vec4 Gradient[${MAX_STOPS}] = ${type}(${config.Gradient.map(vector).join(", ")});`;
        }
        return `const ${type} ${name} = ${vector(config[name])};`;
      }).join("\n");
    }

    return `
${declarations}
uniform float AuroraTime;

const float TAU = 6.28318530718;
const int SAMPLE_COUNT = 18;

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

vec3 curtain(vec2 p, vec2 seed, float jitter, bool closed) {
    float taper = closed ? 1.0 : 1.0 - smoothstep(0.69, 1.0, abs(p.x));
    if (taper <= 0.0 || p.y < -0.92 || p.y > ${curtainTop}) return vec3(0.0);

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

    vec3 light = vec3(0.0);
    float previousStreak = 0.0;
    bool adjacentSample = false;
    for (int i = 0; i < SAMPLE_COUNT; i++) {
        // Sample densely near the bright edge and weight each sample by its interval.
        float sampleAt = (float(i) + jitter) / float(SAMPLE_COUNT);
        float rise = mix(sampleAt, sampleAt * sampleAt, 0.55);
        float stepWeight = mix(1.0, 2.0 * sampleAt, 0.55);
        float baseY = p.y - 1.18 * rise;
        float lowerWidth = Light.y * 0.47;
        float lower = lowerWidth > 0.0 ? smoothstep(${curtainBottom}, ${curtainBottom} + lowerWidth, baseY) : step(${curtainBottom}, baseY);
        float upper = 1.0 - smoothstep(0.35, 0.85, baseY);
        if (lower * upper <= 0.0) {
            adjacentSample = false;
            continue;
        }

        float perspective = 1.0 / max(0.76, 1.82 + baseY * 0.83);
        vec2 q = vec2(p.x * 3.55, baseY + 0.42) * perspective;
        float warp = sin(q.x * 2.4 + baseY * 2.8 + seed.x + flow * 1.6);
        q += vec2(warp * 0.14, (warp * 0.18 + baseY * 0.52)) * Texture.x;
        float streak = foldedNoise(q + seed, flow);
        float width = 0.045 + rise * 0.062;
        // Widen sub-sample ridges as the noise changes between samples, conserving their energy.
        float footprint = adjacentSample ? abs(streak - previousStreak) * 0.48 : 0.0;
        float filteredWidth = width + footprint;
        float ridge = exp(-pow(abs(streak) / filteredWidth, 1.35)) * width / filteredWidth;
        previousStreak = streak;
        adjacentSample = true;
        float fade = exp(-rise * 3.5);
        if (Light.z > 0.0) fade *= 1.0 - smoothstep(1.0 - Light.z * 0.4, 1.0, rise);
        light += colorAtHeight(rise) * (ridge * fade * stepWeight * lower * upper);
    }
    return light * (taper * detail * 0.59);
}

vec3 aurora(vec3 direction) {
    vec3 ray = normalize(direction);
    float axial = clamp(dot(ray, RangeAxis), -1.0, 1.0);
    if (abs(axial) >= 1.0) return vec3(0.0);
    float distanceFromAxis = acos(axial);
    if (Orientation.w <= Orientation.z || distanceFromAxis < Orientation.z || distanceFromAxis > Orientation.w)
        return vec3(0.0);
    float azimuth = atan(dot(ray, RangeEast), dot(ray, RangeNorth));
    float groupWidth = TAU / Layers.x;
    float relative = azimuth - Orientation.x;
    int groups = int(Layers.x);
    int layerCount = int(Layers.y);
    float last = Layers.y - 1.0;
    float firstOffset = ${layerBase};
    float lastOffset = firstOffset + min(last, 1.0) * ${layerRise.toFixed(2)} - max(0.0, last - 1.0) * ${layerFall};
    float lower = min(firstOffset, lastOffset) + ${layerScale} * ${curtainBottom};
    float upper = firstOffset + min(last, 1.0) * ${layerRise.toFixed(2)} + ${layerScale} * ${curtainTop};
    float height = mix(lower, upper, (Orientation.w - distanceFromAxis) / (Orientation.w - Orientation.z));
    bool closed = Orientation.y >= TAU * 0.5;
    uvec2 pixel = uvec2(gl_FragCoord.xy);
    uint hash = (pixel.x * 0x9e3779b1u) ^ (pixel.y * 0x85ebca77u);
    hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
    float jitter = float((hash ^ (hash >> 15u)) >> 8u) / 16777216.0;
    vec3 light = vec3(0.0);
    for (int group = 0; group < groups; group++) {
        float offset = relative - float(group) * groupWidth;
        offset = mod(offset + TAU * 0.5, TAU) - TAU * 0.5;
        float x = offset / Orientation.y;
        if (!closed && abs(x) >= 1.0) continue;
        for (int layer = 0; layer < layerCount; layer++) {
            float index = float(layer);
            float y = (height - ${layerBase} - min(index, 1.0) * ${layerRise.toFixed(2)} + max(0.0, index - 1.0) * ${layerFall}) / ${layerScale};
            vec2 seed = vec2(2.18, 4.27) + float(group) * vec2(4.77, 3.67) + index * vec2(3.23, 2.13);
            float strength = layer == 0 ? 1.0 : 0.41 / sqrt(index);
            vec3 sampleLight = curtain(vec2(x, y), seed, jitter, closed);
            if (closed && x < -0.8) {
                vec3 acrossSeam = curtain(vec2(x + 2.0, y), seed, jitter, true);
                sampleLight = mix(acrossSeam, sampleLight, smoothstep(-1.0, -0.8, x));
            }
            light += sampleLight * strength;
        }
    }
    float poleFade = 1.0 - smoothstep(0.995, 1.0, abs(axial));
    return (1.0 - exp(-light)) * (Light.x * poleFade);
}
`;
  }

  function bind(gl, program) {
    const locations = Object.fromEntries(Object.keys(parameters).map(name =>
      [name, gl.getUniformLocation(program, name === "Gradient" ? "Gradient[0]" : name)]));
    const timeUniform = gl.getUniformLocation(program, "AuroraTime");
    return {
      settings(settings) {
        const config = values(settings);
        gl.uniform4fv(locations.Orientation, config.Orientation);
        gl.uniform3fv(locations.RangeAxis, config.RangeAxis);
        gl.uniform3fv(locations.RangeNorth, config.RangeNorth);
        gl.uniform3fv(locations.RangeEast, config.RangeEast);
        gl.uniform4fv(locations.Texture, config.Texture);
        gl.uniform3fv(locations.Light, config.Light);
        gl.uniform2fv(locations.Layers, config.Layers);
        gl.uniform4fv(locations.Gradient, config.Gradient.flat());
      },
      time(seconds) {
        gl.uniform1f(timeUniform, seconds);
      }
    };
  }

  globalThis.SkyAurora = Object.freeze({ fragment, bind, legacyRange, regions, maxStops: MAX_STOPS });
})();
