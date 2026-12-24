(() => {
  "use strict";

  const radius = 93;
  const rings = 8;
  const slices = 64;
  const maxTextureSize = 512;
  const pixelArtMaxSize = 64;
  const pngPrefix = "data:image/png;base64,";

  function normalizeTexture(value) {
    if (typeof value === "string" && value.length <= 1_500_000 && value.startsWith(pngPrefix)
        && /^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value.slice(pngPrefix.length))
        && (value.length - pngPrefix.length) % 4 === 0) return value;
    return "";
  }

  function textureSize(value) {
    if (!normalizeTexture(value)) return null;
    // Read PNG dimensions before decoding the image.
    const header = atob(value.slice(pngPrefix.length, pngPrefix.length + 32));
    if (header.length < 24 || header.slice(12, 16) !== "IHDR") return null;
    const size = offset => header.charCodeAt(offset) * 2 ** 24 + header.charCodeAt(offset + 1) * 2 ** 16
      + header.charCodeAt(offset + 2) * 256 + header.charCodeAt(offset + 3);
    const width = size(16);
    const height = size(20);
    return width > 0 && width <= maxTextureSize && height > 0 && height <= maxTextureSize ? { width, height } : null;
  }

  function isDiskTexture(value) {
    const size = textureSize(value);
    return Boolean(size && size.width === size.height);
  }

  async function importTexture(file, { square = true } = {}) {
    const image = await createImageBitmap(file);
    try {
      if (image.width > maxTextureSize || image.height > maxTextureSize) {
        throw new RangeError(`图片尺寸为 ${image.width} × ${image.height} 像素，宽和高均不得超过 ${maxTextureSize} 像素。`);
      }
      const canvas = document.createElement("canvas");
      const side = Math.min(image.width, image.height);
      canvas.width = square ? side : image.width;
      canvas.height = square ? side : image.height;
      const cropX = Math.floor((image.width - canvas.width) / 2);
      const cropY = Math.floor((image.height - canvas.height) / 2);
      const context = canvas.getContext("2d");
      context.drawImage(image, cropX, cropY, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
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

  globalThis.SkyPlanet = Object.freeze({
    radius, rings, slices, maxTextureSize, pixelArtMaxSize, normalizeTexture, textureSize, isDiskTexture, importTexture, pngBytes, vertices
  });
})();
