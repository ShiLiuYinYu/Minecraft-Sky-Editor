(() => {
  "use strict";

  const radius = 93;
  const rings = 8;
  const slices = 64;
  const maxTextureSize = 512;
  const pngPrefix = "data:image/png;base64,";

  function normalizeTexture(value) {
    if (typeof value === "string" && value.length <= 1_500_000 && value.startsWith(pngPrefix)
        && /^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value.slice(pngPrefix.length))
        && (value.length - pngPrefix.length) % 4 === 0) return value;
    return "";
  }

  async function importTexture(file) {
    const image = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const side = Math.min(image.width, image.height);
      canvas.width = canvas.height = Math.min(side, maxTextureSize);
      const cropX = Math.floor((image.width - side) / 2);
      const cropY = Math.floor((image.height - side) / 2);
      const context = canvas.getContext("2d");
      context.imageSmoothingEnabled = side > canvas.width;
      context.drawImage(image, cropX, cropY, side, side, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/png");
    } finally {
      image.close();
    }
  }

  function pngBytes(texture) {
    return Uint8Array.from(atob(texture.slice(pngPrefix.length)), character => character.charCodeAt(0));
  }

  function vertices(range, textureScale = 1) {
    const area = SkyRange.region(range);
    return Array.from({ length: rings + 1 }, (_, row) => {
      const fraction = row / rings;
      return Array.from({ length: slices + 1 }, (_, slice) => {
        const angle = SkyRange.TAU * slice / slices;
        const x = Math.sin(angle);
        const y = Math.cos(angle);
        // Clip the disk mesh to the scaled image square so the sampler never stretches edge pixels.
        const radial = fraction * Math.min(1, textureScale / Math.max(Math.abs(x), Math.abs(y)));
        const direction = SkyRange.point(area, angle, area.outer * radial, radius);
        const u = 0.5 + x * radial * 0.5 / textureScale;
        const v = 0.5 + y * radial * 0.5 / textureScale;
        return [...direction, u, v, 0, 1];
      });
    });
  }

  globalThis.SkyPlanet = Object.freeze({ radius, rings, slices, normalizeTexture, importTexture, pngBytes, vertices });
})();
