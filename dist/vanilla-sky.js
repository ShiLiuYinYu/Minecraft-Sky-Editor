(() => {
  "use strict";

  const folder = "assets/minecraft/textures/environment/";
  const resources = {
    sun: [folder + "sun.png", 32, 32],
    moon: [folder + "moon_phases.png", 128, 64],
    clouds: [folder + "clouds.png", 256, 256]
  };
  const maxEntryBytes = 64 * 1024;
  const pngPrefix = "data:image/png;base64,";
  const officialClientUrl = "https://piston-data.mojang.com/v1/objects/0c3ec587af28e5a785c0b4a7b8a30f9a8f78f838/client.jar";
  const officialClientSize = 23_028_853;

  function paint(width, height, sample) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    const image = context.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) image.data.set(sample(x, y), (y * width + x) * 4);
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }

  function sunPixel(x, y) {
    const dx = x - 15.5;
    const dy = y - 15.5;
    const distance = Math.hypot(dx, dy);
    if (distance < 7.5) {
      const limb = distance / 7.5;
      return [255, 251 - 68 * limb ** 3, 212 - 113 * limb ** 3, 255];
    }
    const ray = 0.8 + 0.2 * Math.cos(6 * Math.atan2(dy, dx));
    const glow = Math.max(0, 1 - (distance - 7.5) / (8 * ray));
    return [255, 163, 79, 164 * glow ** 2];
  }

  const craters = [[-5, -3, 3.2], [4, 4, 4.1], [3, -5, 1.9], [-3, 6, 1.6], [7, -1, 1.2]];

  function moonPixel(x, y) {
    if (x >= 32 || y >= 32) return [0, 0, 0, 0];
    const dx = x - 15.5;
    const dy = y - 15.5;
    const distance = Math.hypot(dx, dy);
    if (distance > 10) return [118, 142, 213, 52 * Math.max(0, (15 - distance) / 5) ** 2];
    const surface = Math.sqrt(1 - (distance / 10) ** 2);
    let light = 0.57 + 0.28 * surface - (dx + dy) * 0.009;
    for (const [cx, cy, radius] of craters) {
      const craterDistance = Math.hypot(dx - cx, dy - cy);
      if (craterDistance < radius) light -= 0.24 * (1 - craterDistance / radius * 0.8);
      else if (craterDistance < radius + 0.7) light += 0.07;
    }
    const grain = Math.cos(x * 2.33 + y * 1.19) * 0.035;
    return [203 * (light + grain), 211 * (light + grain), 245 * (light + grain), 255];
  }

  function builtIn() {
    const cloudSize = resources.clouds[1];
    const turn = 2 * Math.PI / cloudSize;
    const cloudPixels = new Uint8ClampedArray(cloudSize * cloudSize * 4);
    for (let z = 0; z < cloudSize; z++) {
      const v = z * turn;
      for (let x = 0; x < cloudSize; x++) {
        const u = x * turn;
        const banks = 0.48 * Math.sin(3 * u + 1.9 * Math.sin(3 * v))
          + 0.34 * Math.sin(6 * v + 4 * u) + 0.23 * Math.cos(10 * v - 5 * u)
          + 0.15 * Math.sin(12 * u + 11 * v);
        if (banks > 0.34) cloudPixels.set([248, 251, 255, 255], (z * cloudSize + x) * 4);
      }
    }
    return { sun: paint(32, 32, sunPixel), moon: paint(128, 64, moonPixel), cloudPixels };
  }

  async function importArchive(archive) {
    const names = new Set(Object.values(resources).map(([name]) => name));
    const contents = await SkyZip.read(archive, names, maxEntryBytes);
    return Object.fromEntries(Object.entries(resources).map(([id, [name]]) => [
      id, pngPrefix + btoa(String.fromCharCode(...contents.get(name)))
    ]));
  }

  async function downloadOfficialTextures() {
    const response = await fetch(officialClientUrl, {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(120_000)
    });
    if (!response.ok) throw new Error("Minecraft client download failed");
    const archive = await response.blob();
    if (archive.size !== officialClientSize) throw new Error("Incomplete Minecraft client download");
    return importArchive(archive);
  }

  async function decodeImage(source, width, height) {
    if (typeof source !== "string" || source.length > pngPrefix.length + Math.ceil(maxEntryBytes / 3) * 4
      || !source.startsWith(pngPrefix)) throw new Error("Invalid sky texture");
    const raw = atob(source.slice(pngPrefix.length));
    const bytes = Uint8Array.from(raw.slice(0, 24), value => value.charCodeAt(0));
    const header = new DataView(bytes.buffer);
    if (bytes.length !== 24 || header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a
      || header.getUint32(12) !== 0x49484452 || header.getUint32(16) !== width || header.getUint32(20) !== height) {
      throw new Error("Unexpected sky texture dimensions");
    }
    const image = new Image();
    image.src = source;
    await image.decode();
    return image;
  }

  async function decode(textures) {
    const [sun, moon, clouds] = await Promise.all(Object.entries(resources).map(([id, [, width, height]]) =>
      decodeImage(textures?.[id], width, height)));
    const canvas = document.createElement("canvas");
    canvas.width = clouds.naturalWidth;
    canvas.height = clouds.naturalHeight;
    const context = canvas.getContext("2d");
    context.drawImage(clouds, 0, 0);
    return { sun, moon, cloudPixels: context.getImageData(0, 0, canvas.width, canvas.height).data };
  }

  globalThis.SkyVanillaAssets = Object.freeze({ builtIn, importArchive, downloadOfficialTextures, decode });
})();
