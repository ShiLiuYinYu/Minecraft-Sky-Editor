(() => {
  "use strict";

  const fields = {
    sky: ["zenith", "horizon", "nadir"],
    stars: ["stars", "starColor", "count", "brightness", "size", "twinkle", "seed", "starRange"],
    aurora: ["aurora", "gradient", "auroraCount", "lowerSoftness", "upperSoftness", "streakDensity",
      "gapDensity", "gapDepth", "opacity", "ribbons", "wave", "speed", "auroraRange"],
    planet: ["planet", "planetTexture", "planetRange"]
  };
  const cameraDefaults = { yaw: 0, pitch: 17, fov: 52 };
  const cameraRanges = { yaw: [0, 359, 1], pitch: [-89, 89, 1], fov: [24, 95, 0.5] };
  const wrapYaw = yaw => ((yaw % 360) + 360) % 360;

  function normalizeCamera(properties, defaultYaw = 0) {
    const { yaw, pitch, fov } = properties ?? {};
    return {
      yaw: wrapYaw(Number.isFinite(yaw) ? yaw : defaultYaw),
      pitch: SkyScene.clamp(Number.isFinite(pitch) ? pitch : cameraDefaults.pitch, ...cameraRanges.pitch.slice(0, 2)),
      fov: SkyScene.clamp(Number.isFinite(fov) ? fov : cameraDefaults.fov, ...cameraRanges.fov.slice(0, 2))
    };
  }

  function propertiesFor(type, settings) {
    return Object.fromEntries(fields[type].map(key => [key, settings[key]]));
  }

  function* objects(node) {
    if (node?.type !== "group") {
      if (node) yield node;
      return;
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) yield* objects(child);
    }
  }

  function restore(saved, legacySettings) {
    const savedObjects = saved?.version === 1 ? new Map([...objects(saved.root)].map(node => [node.id, node])) : new Map();
    const rendered = SkyScene.normalize({
      ...legacySettings,
      ...savedObjects.get("sky-1")?.properties,
      ...savedObjects.get("stars-1")?.properties,
      ...savedObjects.get("aurora-1")?.properties,
      ...savedObjects.get("planet-1")?.properties
    });
    const layer = (id, type, name) => ({ id, type, name, properties: propertiesFor(type, rendered) });
    return {
      version: 1,
      root: {
        id: "scene", type: "group", name: "天空场景", children: [
          {
            id: "rendering", type: "group", name: "渲染对象", children: [
              layer("sky-1", "sky", "天空罩"),
              layer("stars-1", "stars", "星空"),
              layer("aurora-1", "aurora", "极光"),
              layer("planet-1", "planet", "行星")
            ]
          },
          { id: "camera-1", type: "camera", name: "玩家镜头",
            properties: normalizeCamera(savedObjects.get("camera-1")?.properties, SkyScene.auroraFacing(rendered)) }
        ]
      }
    };
  }

  function renderSettings(nodes) {
    // Both renderers and Forge currently consume one set of properties for each layer type.
    return Object.assign({}, ...nodes.filter(node => node.type !== "camera").map(node => node.properties));
  }

  globalThis.SkySceneDocument = Object.freeze({
    restore, objects, renderSettings, propertiesFor, normalizeCamera, cameraDefaults, cameraRanges
  });
})();
