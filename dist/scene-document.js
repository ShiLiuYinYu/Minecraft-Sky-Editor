(() => {
  "use strict";

  const fields = {
    sky: ["zenith", "horizon", "nadir"],
    stars: ["stars", "starColor", "count", "brightness", "size", "twinkle", "seed", "starRange"],
    aurora: ["aurora", "gradient", "noiseType", "auroraCount", "lowerSoftness", "upperSoftness", "curtainDensity", "streakDensity",
      "gapDensity", "gapDepth", "opacity", "ribbons", "horizontalStretch", "verticalStretch", "wave", "speed",
      "auroraRange"],
    planet: ["planet", "planetTexture", "planetRange"]
  };
  const cameraDefaults = { yaw: 0, pitch: 17, fov: 52 };
  const cameraRanges = { yaw: [0, 359, 1], pitch: [-89, 89, 1], fov: [24, 95, 0.5] };
  const objectTypes = Object.freeze({ aurora: "极光", planet: "行星" });
  const objectId = /^(aurora|planet)-([1-9]\d{0,14})$/;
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
    const current = saved?.version === 2;
    const savedNodes = current || saved?.version === 1 ? [...objects(saved.root)] : [];
    const savedObjects = new Map(savedNodes.map(node => [node.id, node]));
    const layer = (id, type, name, node = savedObjects.get(id)) => ({
      id, type, name: typeof node?.name === "string" && node.name ? node.name : name,
      properties: propertiesFor(type, SkyScene.normalize({ ...legacySettings, ...node?.properties }))
    });
    const sky = layer("sky-1", "sky", "天空罩");
    const stars = layer("stars-1", "stars", "星空");
    const children = current ? [] : [sky, stars, layer("aurora-1", "aurora", objectTypes.aurora),
      layer("planet-1", "planet", objectTypes.planet)];
    const nextIds = { aurora: 2, planet: 2 };
    if (current) {
      for (const type of Object.keys(nextIds)) {
        const next = saved.nextIds?.[type];
        if (Number.isSafeInteger(next) && next > 0 && next < 1e15) nextIds[type] = next;
      }
      const seen = new Set();
      for (const node of savedNodes) {
        const { id, type } = node;
        if (seen.has(id)) continue;
        if (id === sky.id && type === sky.type) children.push(sky);
        else if (id === stars.id && type === stars.type) children.push(stars);
        else {
          const match = typeof id === "string" && id.match(objectId);
          if (!match || match[1] !== type) continue;
          const number = Number(match[2]);
          children.push(layer(id, type, objectTypes[type] + " " + number, node));
          nextIds[type] = Math.max(nextIds[type], number + 1);
        }
        seen.add(id);
      }
      children.unshift(...[sky, stars].filter(node => !seen.has(node.id)));
    }
    const firstAurora = children.find(node => node.type === "aurora");
    return {
      version: 2, nextIds,
      root: {
        id: "scene", type: "group", name: "天空场景", children: [
          { id: "rendering", type: "group", name: "渲染对象", children },
          { id: "camera-1", type: "camera", name: "玩家镜头",
            properties: normalizeCamera(savedObjects.get("camera-1")?.properties,
              firstAurora ? SkyScene.auroraFacing(firstAurora.properties) : cameraDefaults.yaw) }
        ]
      }
    };
  }

  function addObject(scene, type) {
    const number = scene.nextIds[type]++;
    const node = {
      id: type + "-" + number, type, name: objectTypes[type] + " " + number,
      properties: propertiesFor(type, SkyScene.normalize({ [type]: true }))
    };
    scene.root.children[0].children.push(node);
    return node;
  }

  globalThis.SkySceneDocument = Object.freeze({
    restore, objects, addObject, objectTypes, propertiesFor, normalizeCamera, cameraDefaults, cameraRanges
  });
})();
