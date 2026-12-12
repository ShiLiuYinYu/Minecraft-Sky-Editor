(() => {
  "use strict";

  const MAX_STOPS = 6;
  const curtainBottom = -0.88;
  const curtainTop = 2.03;
  const layerBase = 0.26;
  const layerRise = 0.20;
  const layerFall = 0.13;
  const layerScale = 0.73;
  const defaultSweep = 144;
  const defaultHeight = 30;
  const defaultAltitude = 10;
  const parameters = {
    Orientation: "vec4", PatternScale: "vec2", OverheadNorth: "vec2",
    RangeAxis: "vec3", RangeNorth: "vec3", RangeEast: "vec3",
    Texture: "vec4", CurtainDensity: "float",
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
    const { DEG } = SkyRange;
    const { yaw, roll } = settings.auroraRange;
    const bearing = (yaw + roll) * DEG + start + sweep / 2;
    return {
      Orientation: [start + sweep / 2, sweep / 2, inner, outer],
      PatternScale: [defaultSweep / 2 * DEG * settings.horizontalStretch, defaultHeight * DEG * settings.verticalStretch],
      OverheadNorth: [Math.sin(bearing), -Math.cos(bearing)],
      RangeAxis: axis, RangeNorth: north, RangeEast: east,
      Texture: [settings.wave, settings.streakDensity, settings.gapDensity, settings.gapDepth],
      CurtainDensity: settings.curtainDensity,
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

  function fragment(settings) {
    let declarations = `uniform vec4 Orientation, Texture;
uniform vec3 Light, RangeAxis, RangeNorth, RangeEast;
uniform vec2 PatternScale, OverheadNorth, Layers;
uniform float CurtainDensity;
uniform vec4 Gradient[${MAX_STOPS}];`;
    if (settings) {
      const config = values(settings);
      const literal = number => number.toFixed(8);
      const vector = parts => `vec${parts.length}(${parts.map(literal).join(", ")})`;
      declarations = Object.entries(parameters).map(([name, type]) => {
        if (name === "Gradient") {
          return `const vec4 Gradient[${MAX_STOPS}] = ${type}(${config.Gradient.map(vector).join(", ")});`;
        }
        const value = type === "float" ? literal(config[name]) : vector(config[name]);
        return `const ${type} ${name} = ${value};`;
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

vec2 overheadPoint(vec2 slope, float rise, float thickness) {
    // The same horizontal footprint emits at every world height along a curtain.
    return slope * (1.0 + 0.75 * thickness * rise);
}

vec3 curtain(vec2 p, float overheadScale, vec2 seed, float jitter, bool overhead) {
    if (!overhead && (p.y < -0.92 || p.y > ${curtainTop})) return vec3(0.0);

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
        float baseY = overhead ? 0.0 : p.y - 1.18 * rise;
        float lowerWidth = Light.y * 0.47;
        float lower = lowerWidth > 0.0 ? smoothstep(${curtainBottom}, ${curtainBottom} + lowerWidth, baseY) : step(${curtainBottom}, baseY);
        float upper = 1.0 - smoothstep(0.35, 0.85, baseY);
        if (overhead && lowerWidth > 0.0) lower = smoothstep(0.0, lowerWidth, rise);
        if (lower * upper <= 0.0) {
            adjacentSample = false;
            continue;
        }

        float patternY = baseY;
        float perspective = 1.0 / max(0.76, 1.82 + baseY * 0.83);
        vec2 q = vec2(p.x * 3.55, patternY + 0.42) * perspective;
        if (overhead) {
            q = overheadPoint(p, rise, overheadScale) * 4.0 + vec2(0.62, 0.38);
            patternY = q.y;
        }
        float warp = sin(q.x * 2.4 + patternY * 2.8 + seed.x + flow * 1.6);
        q += vec2(warp * 0.14, (warp * 0.18 + baseY * 0.52)) * Texture.x;
        vec2 noisePoint = overhead ? q * vec2(0.9, 0.74) * CurtainDensity : vec2(q.x * CurtainDensity, q.y);
        float noise = foldedNoise(noisePoint + seed, flow);
        float streak = overhead ? noise + 0.38 * sin(q.y * 1.8 * CurtainDensity + seed.x) : noise;
        float width = 0.045 + rise * 0.062;
        // Widen sub-sample ridges as the noise changes between samples, conserving their energy.
        float footprint = adjacentSample ? abs(streak - previousStreak) * 0.48 : 0.0;
        float filteredWidth = width + footprint;
        float ridge = exp(-pow(abs(streak) / filteredWidth, 1.35)) * width / filteredWidth;
        previousStreak = streak;
        adjacentSample = true;
        float fade = exp(-rise * (overhead ? 1.9 : 3.5));
        if (Light.z > 0.0) fade *= 1.0 - smoothstep(1.0 - Light.z * 0.4, 1.0, rise);
        light += colorAtHeight(rise) * (ridge * fade * stepWeight * lower * upper);
    }
    return light * (detail * 0.59);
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
    float edgeScale = 1.0 + 0.40 * signedNoise(vec3(radial, axisProjection) * 12.0 + vec3(13.6, 7.2, 4.1));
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
    uvec2 pixel = uvec2(gl_FragCoord.xy);
    uint hash = (pixel.x * 0x9e3779b1u) ^ (pixel.y * 0x85ebca77u);
    hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
    float jitter = float((hash ^ (hash >> 15u)) >> 8u) / 16777216.0;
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
        float seam = closed ? 1.0 - smoothstep(-TAU * 0.5, -TAU * 0.4, offset) : 0.0;
        vec4 weights = vec4((1.0 - overheadBlend) * vec3((1.0 - poleBlend) * vec2(1.0 - seam, seam), poleBlend), overheadBlend);
        int chartCount = overheadBlend > 0.0 ? 4 : (poleBlend > 0.0 ? 3 : (seam > 0.0 ? 2 : 1));
        for (int chart = 0; chart < chartCount; chart++) {
            if (weights[chart] <= 0.0) continue;
            bool overheadChart = chart == 3;
            bool localChart = chart == 2;
            vec2 coordinates = localChart ? local : vec2((offset + float(chart) * TAU) / PatternScale.x, height);
            // Each band has its own folds. Sample the adjacent band where their envelopes overlap.
            float band = overheadChart ? 0.0 : floor((coordinates.y - lower) / bandSpacing);
            float bandHeight = coordinates.y - band * bandSpacing;
            int bandCount = !overheadChart && bandHeight + bandSpacing < upper ? 2 : 1;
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
                    groupLight += curtain(p, overheadScale, seed, jitter, overheadChart) * (strength * weights[chart]);
                }
            }
        }
        transmittance *= mix(vec3(1.0), exp(-groupLight), sideFade);
    }
    return (1.0 - transmittance) * (Light.x * radialFade);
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
        gl.uniform2fv(locations.PatternScale, config.PatternScale);
        gl.uniform2fv(locations.OverheadNorth, config.OverheadNorth);
        gl.uniform3fv(locations.RangeAxis, config.RangeAxis);
        gl.uniform3fv(locations.RangeNorth, config.RangeNorth);
        gl.uniform3fv(locations.RangeEast, config.RangeEast);
        gl.uniform4fv(locations.Texture, config.Texture);
        gl.uniform1f(locations.CurtainDensity, config.CurtainDensity);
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
