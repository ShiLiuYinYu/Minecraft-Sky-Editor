(() => {
  "use strict";

  const version = 11;
  const daylightFields = ["followSky", "displayPeriod", "sunriseOffset"];
  const curtainFields = [...daylightFields, "aurora", "gradient", "lowerSoftness", "upperSoftness", "curtainDensity", "streakDensity",
    "gapDensity", "gapDepth", "opacity", "ribbons", "verticalStretch", "wave", "speed",
    "auroraBase", "auroraBaseHeight", "auroraPlaneRadius"];
  const fields = {
    sky: ["dayZenith", "dayHorizon", "dayNadir", "zenith", "horizon", "nadir", "vanillaClouds", "vanillaCelestials"],
    stars: [...daylightFields, "stars", "starColor", "count", "brightness", "size", "twinkle", "seed", "starRange"],
    aurora: [...curtainFields, "noiseType", "auroraCount", "horizontalStretch", "auroraRange"],
    "sine-aurora": [...curtainFields, "auroraPath", "noiseType", ...Object.keys(SkyAuroraPath.defaults)],
    ring: [...daylightFields, ...Object.keys(SkyRing.defaults), "ringCrop", "ringRange"],
    planet: [...daylightFields, "planet", "planetTexture", "planetTextureScale", "planetRange"],
    constellation: [...daylightFields, "constellation", "constellationRange", "constellationStars", "constellationLinks"]
  };
  const cameraDefaults = { yaw: 0, pitch: 17, fov: 52 };
  const cameraRanges = { yaw: [0, 359, 1], pitch: [-89, 89, 1], fov: [24, 95, 0.5] };
  const objectTypes = Object.freeze({ aurora: "极光", "sine-aurora": "曲线极光", planet: "行星", ring: "星环", constellation: "星座" });
  const names = { ...objectTypes, group: "组" };
  const objectId = /^(aurora|sine-aurora|planet|ring|constellation|group)-([1-9]\d{0,14})$/;
  const rangeKeys = Object.freeze({ aurora: "auroraRange", stars: "starRange", planet: "planetRange", ring: "ringRange", constellation: "constellationRange" });
  const displayName = (name, fallback) => (typeof name === "string" && name.trim()) || fallback;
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

  function supportsVersion(value) {
    return Number.isInteger(value) && value >= 1 && value <= version;
  }

  function restore(saved, legacySettings) {
    const grouped = supportsVersion(saved?.version) && saved.version >= 3;
    const current = grouped || saved?.version === 2;
    const savedNodes = current || saved?.version === 1 ? [...objects(saved.root)] : [];
    const savedObjects = new Map(savedNodes.map(node => [node.id, node]));
    const displayPeriod = !saved && !legacySettings ? SkyDaylight.defaultDisplayPeriod : null;
    const layer = (id, type, name, node = savedObjects.get(id)) => ({
      id, type, name: displayName(node?.name, name), previewVisible: node?.previewVisible !== false,
      properties: propertiesFor(type, SkyScene.normalize({ displayPeriod, ...legacySettings, ...node?.properties,
        ...(type === "sine-aurora" && saved.version < 10
          ? { noiseType: "legacy", motionMode: "fixed", flowMode: "natural" } : {}) }))
    });
    const sky = layer("sky-1", "sky", "天空罩");
    const stars = layer("stars-1", "stars", "星空");
    const children = current ? [] : [sky, stars, layer("aurora-1", "aurora", objectTypes.aurora),
      layer("planet-1", "planet", objectTypes.planet)];
    const nextIds = { aurora: 2, "sine-aurora": 1, planet: 2, ring: 1, constellation: 1, group: 1 };
    if (current) {
      for (const type of Object.keys(nextIds)) {
        const next = saved.nextIds?.[type];
        if (Number.isSafeInteger(next) && next > 0 && next < 1e15) nextIds[type] = next;
      }
      const seen = new Set();
      function restoreNode(node, siblings, allowGroup) {
        if (!node) return;
        const { id, type } = node;
        if (seen.has(id)) return;
        if (id === sky.id && type === sky.type) siblings.push(sky);
        else if (id === stars.id && type === stars.type) siblings.push(stars);
        else {
          const match = typeof id === "string" && id.match(objectId);
          if (!match || match[1] !== type || (type === "group" && !allowGroup)) return;
          const number = Number(match[2]);
          const name = names[type] + " " + number;
          nextIds[type] = Math.max(nextIds[type], number + 1);
          if (type === "group") {
            seen.add(id);
            const members = [];
            for (const member of objects(node)) restoreNode(member, members, false);
            siblings.push({ id, type, name: displayName(node.name, name), children: members });
          } else {
            const restored = layer(id, type, name, node);
            if (type === "sine-aurora" && restored.name === "正弦极光 " + number) restored.name = name;
            siblings.push(restored);
          }
        }
        seen.add(id);
      }
      const rootChildren = saved.root?.children;
      const savedRendering = grouped && Array.isArray(rootChildren) && rootChildren.find(node => node?.id === "rendering");
      const nodes = Array.isArray(savedRendering?.children) ? savedRendering.children : savedNodes;
      for (const node of nodes) restoreNode(node, children, grouped);
      children.unshift(...[sky, stars].filter(node => !seen.has(node.id)));
    }
    const rendering = { id: "rendering", type: "group", name: "渲染对象", children };
    const firstAurora = [...objects(rendering)].find(node => SkyAurora.isType(node.type));
    return {
      version, nextIds,
      root: {
        id: "scene", type: "group", name: "天空场景", children: [
          rendering,
          { id: "camera-1", type: "camera", name: "玩家镜头",
            properties: normalizeCamera(savedObjects.get("camera-1")?.properties,
              firstAurora ? SkyScene.auroraFacing(firstAurora.properties) : cameraDefaults.yaw) }
        ]
      }
    };
  }

  function addObject(scene, type, name) {
    const number = scene.nextIds[type]++;
    const node = { id: type + "-" + number, type, name: displayName(name, names[type] + " " + number) };
    if (type === "group") node.children = [];
    else {
      node.previewVisible = true;
      node.properties = propertiesFor(type, SkyScene.normalize({ [type]: true, displayPeriod: SkyDaylight.defaultDisplayPeriod }));
    }
    scene.root.children[0].children.push(node);
    return node;
  }

  function siblingsOf(rendering, node) {
    if (rendering.children.includes(node)) return rendering.children;
    return rendering.children.find(group => group.children?.includes(node))?.children;
  }

  function dropLocation(rendering, node, target, placement) {
    if (node === target) return null;
    const siblings = placement === "inside" ? target.children : siblingsOf(rendering, target);
    if (!siblings || (node.type === "group" && siblings !== rendering.children)) return null;
    const index = placement === "inside" ? siblings.length : siblings.indexOf(target) + Number(placement === "after");
    return { siblings, index };
  }

  function moveObject(rendering, node, target, placement) {
    const source = siblingsOf(rendering, node);
    const destination = dropLocation(rendering, node, target, placement);
    if (!source || !destination) return false;
    const index = source.indexOf(node);
    const { siblings } = destination;
    const insertAt = destination.index - Number(source === siblings && index < destination.index);
    if (source === siblings && index === insertAt) return false;
    source.splice(index, 1);
    siblings.splice(insertAt, 0, node);
    return true;
  }

  function removeObject(rendering, node) {
    const siblings = siblingsOf(rendering, node);
    siblings.splice(siblings.indexOf(node), 1, ...(node.children ?? []));
  }

  globalThis.SkySceneDocument = Object.freeze({
    restore, supportsVersion, objects, addObject, dropLocation, moveObject, removeObject, objectTypes, rangeKeys, propertiesFor,
    normalizeCamera, cameraDefaults, cameraRanges
  });
})();
