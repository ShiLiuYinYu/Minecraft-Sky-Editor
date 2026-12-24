(() => {
  "use strict";

  const format = "mcsky";
  const version = 1;
  const filename = "sky-workshop.mcsky.json";

  function serialize(scene, identity, replacements) {
    return JSON.stringify({ format, version, scene, identity, replacements }, null, 2) + "\n";
  }

  function parse(source) {
    let data;
    try {
      data = JSON.parse(source);
    } catch {
      throw new Error("文件中的 JSON 无法解析。");
    }
    if (data?.format !== format) throw new Error("请选择天空工坊导出的 .mcsky.json 工程文件。");
    if (data.version !== version) throw new Error("当前编辑器不支持此工程文件版本。");

    const saved = data.scene;
    if (!SkySceneDocument.supportsVersion(saved?.version)) throw new Error("工程的场景版本无法识别。");
    const root = saved.root;
    if (root?.type !== "group" || !Array.isArray(root.children) || (saved.version >= 3 && !root.children.some(node =>
      node?.id === "rendering" && node.type === "group" && Array.isArray(node.children)))) {
      throw new Error("工程文件缺少有效的场景层级。");
    }
    for (const node of SkySceneDocument.objects(root)) {
      const texture = node.properties?.planetTexture;
      if (node.type === "planet" && texture != null && texture !== "" && !SkyPlanet.isDiskTexture(texture)) {
        throw new Error("工程文件包含无效的行星贴图。");
      }
      const ring = node.properties?.ringTexture;
      if (node.type === "ring" && ring != null && ring !== "" && !SkyPlanet.textureSize(ring)) {
        throw new Error("工程文件包含无效的星环贴图。");
      }
      const stars = node.properties?.constellationStars;
      if (node.type === "constellation" && Array.isArray(stars) && stars.slice(0, SkyConstellation.maxStars)
          .some(star => star?.texture != null && star.texture !== "" && !SkyPlanet.isDiskTexture(star.texture))) {
        throw new Error("工程文件包含无效的星星贴图。");
      }
    }

    return {
      scene: SkySceneDocument.restore(saved),
      identity: SkyExport.normalizeIdentity(data.identity),
      replacements: SkyExport.normalizeReplacements(data.replacements)
    };
  }

  globalThis.SkyProjectFile = Object.freeze({ filename, serialize, parse });
})();
