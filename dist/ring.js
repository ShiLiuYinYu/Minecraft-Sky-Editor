(() => {
  "use strict";

  const range = Object.freeze({ ...SkyRange.sphere, inner: 75, outer: 105 });
  const defaults = Object.freeze({
    ring: true, ringSymmetric: true, ringTexture: "", ringColor: "#ffffff", ringOpacity: 1, ringBrightness: 1,
    ringRepeat: 32, ringOffset: 0, ringFlipX: false, ringFlipY: false, ringSpeed: 0
  });
  const ranges = Object.freeze({
    ringOpacity: [0, 1, 0.01], ringBrightness: [0, 3, 0.01], ringRepeat: [1, 256, 1],
    ringOffset: [0, 1, 0.01], ringSpeed: [-180, 180, 0.1]
  });
  // One column of white, varying alpha across 128 radial samples, outer edge first.
  const fallback = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAACACAQAAABg8Mt/AAAA40lEQVR4nCWQSysEYBhGTxGmyMpCoVxKURr3xmUMuUUSs2OkRHK/j+zEykKSjX971GP5ft/Tec77ItiG3VjEHVzGFTzHNZzAgYwL2I9HeIXXeIGv+JP8Hh5gGYexD6s4jSW8xUd8wUL4rdiELdiMc9iDI1jDKdzFpwCf8Ri/8SSNm1jBGeyIQy1jIczPGJ7hB27hPM7iEo5hJ+7HqhrVN/zK+O9Tjt5oNBqwMZxaGm+SfMdtvM9jCYdwPBW9uBrIaZJ3+IuX+TrDdZzMUou4gYN4iA9YT6YebCX3LGIXtucaBeQPRB+kyCkezswAAAAASUVORK5CYII=";
  const texture = settings => settings.ringTexture || fallback;

  // Store only the edges. Each 0.2° of thickness moves both edges by 0.1°.
  const thicknessRange = Object.freeze([0.2, 179.8, 0.2]);
  const thickness = ({ inner, outer }) => Number((outer - inner).toFixed(2));

  function editRange(current, edits, symmetric) {
    const next = SkyRange.normalize({ ...current, ...edits }, range);
    if (!symmetric || next.sweep < 360) return { ringRange: next, ringSymmetric: false };
    // A complete pair restores a saved range or cancels a drag. Ignore individual edge edits.
    const source = Number.isFinite(edits.inner) && Number.isFinite(edits.outer) ? next : current;
    const width = Number.isFinite(edits.thickness) ? edits.thickness : thickness(source);
    const [min, max, step] = thicknessRange;
    const halfTenths = Math.round(SkyRange.clamp(width, min, max) / step);
    next.inner = (900 - halfTenths) / 10;
    next.outer = (900 + halfTenths) / 10;
    return { ringRange: next, ringSymmetric: true };
  }

  function crop(rect, source) {
    const size = SkyPlanet.textureSize(source) ?? SkyPlanet.textureSize(fallback);
    const pixel = (key, min, max, initial) => Number.isFinite(rect?.[key])
      ? SkyRange.clamp(Math.round(rect[key]), min, max) : initial;
    const x = pixel("x", 0, size.width - 1, 0);
    const y = pixel("y", 0, size.height - 1, 0);
    return { x, y, width: pixel("width", 1, size.width - x, size.width - x),
      height: pixel("height", 1, size.height - y, size.height - y) };
  }

  function uniforms(settings) {
    const area = SkyRange.region(settings.ringRange);
    const { x, y, width, height } = settings.ringCrop;
    const tint = [1, 3, 5].map(i => parseInt(settings.ringColor.slice(i, i + 2), 16) / 255 * settings.ringBrightness);
    return {
      RingAxis: area.axis, RingNorth: area.north, RingEast: area.east,
      RingAngles: [area.start, area.sweep, area.inner, area.outer], RingCrop: [x, y, width, height],
      RingTile: [settings.ringRepeat, settings.ringOffset, +settings.ringFlipX, +settings.ringFlipY],
      RingTint: [...tint, settings.ringOpacity]
    };
  }

  // Keep the animated phase small before converting to float on both renderers.
  const phase = (settings, seconds) => (seconds * settings.ringSpeed / 360 * settings.ringRepeat) % 1;
  const fragment = `
in vec3 vDirection;
uniform sampler2D Sampler0;
uniform vec3 RingAxis, RingNorth, RingEast;
uniform vec4 RingAngles, RingCrop, RingTile, RingTint;
uniform float RingPhase, LayerOpacity;
out vec4 fragColor;

void main() {
    const float tau = 6.28318530718;
    vec3 d = normalize(vDirection);
    vec2 bearing = vec2(dot(d, RingNorth), dot(d, RingEast));
    float radial = atan(length(bearing), dot(d, RingAxis));
    float footprint = min(fwidth(radial), max(0.0, RingAngles.w - RingAngles.z));
    if (RingAngles.w <= RingAngles.z || radial < RingAngles.z || radial > RingAngles.w) discard;
    float angle = dot(bearing, bearing) < 1e-14 ? 0.0 : atan(bearing.y, bearing.x);
    float along = mod(angle - RingAngles.x, tau);
    if (along > RingAngles.y) discard;
    // Sweep clips the pattern without changing the angular size of a tile.
    vec2 uv = vec2(fract(along / tau * RingTile.x + RingTile.y - RingPhase),
                   (RingAngles.w - radial) / (RingAngles.w - RingAngles.z));
    uv = mix(uv, 1.0 - uv, RingTile.zw);
    // Average narrow radial stripes without sampling pixels outside the crop.
    vec2 pixel = uv * RingCrop.zw;
    float span = footprint * RingCrop.w / (RingAngles.w - RingAngles.z);
    int samples = int(clamp(ceil(span), 1.0, 8.0));
    vec4 sum = vec4(0.0);
    for (int i = 0; i < samples; i++) {
        float offset = ((float(i) + 0.5) / float(samples) - 0.5) * span;
        vec2 p = clamp(floor(pixel + vec2(0.0, offset)), vec2(0.0), RingCrop.zw - 1.0);
        vec4 color = texelFetch(Sampler0, ivec2(RingCrop.xy + p), 0);
        sum += vec4(color.rgb * color.a, color.a);
    }
    fragColor = RingTint * vec4(sum.rgb / max(sum.a, 1e-6), sum.a * LayerOpacity / float(samples));
}
`;

  globalThis.SkyRing = Object.freeze({ range, defaults, ranges, thicknessRange, thickness, editRange, texture, crop, uniforms, phase, fragment });
})();
