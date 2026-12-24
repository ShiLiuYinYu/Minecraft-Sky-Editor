(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);
  const icons = {
    brand: '<path d="M12 2v5m0 10v5M2 12h5m10 0h5M12 7l1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5L12 7Z"/><path d="M4 4h2M5 3v2m13 15h2m-1-1v2"/>',
    reset: '<path d="M3 12a9 9 0 1 1 2.6 6.4M3 12V5m0 7h7"/>',
    code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/>',
    view: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    hidden: '<path d="M3 3l18 18M10.6 6.1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.6M6.4 7.7A18 18 0 0 0 2 12s3.6 6 10 6a10 10 0 0 0 3.8-.7"/>',
    cube: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10"/>',
    camera: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>',
    bounds: '<path d="M8 3H3v5m13-5h5v5m0 8v5h-5m-8 0H3v-5"/>',
    select: '<path d="m5 3 13 9-6 1-3 6L5 3Z"/>',
    move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3"/>',
    rotate: '<path d="M19 8A8 8 0 1 0 20 15M19 3v5h-5"/>',
    scale: '<path d="M20 10V4h-6m6 0-8 8"/><rect x="4" y="11" width="9" height="9" rx="1"/>',
    grip: '<path d="M9 6h.01m0 6h.01m0 6h.01M15 6h.01m0 6h.01m0 6h.01" stroke-width="3"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16m8-16v16m-8-8h8"/>',
    folder: '<path d="M3 17V7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    terrain: '<path d="m2 18 6-9 4 6 3-4 7 7H2Z"/><path d="M17 6h.01"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    home: '<circle cx="12" cy="12" r="6"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
    expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    shrink: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5m-16 0h5v5"/>',
    sliders: '<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11M10 4v4m9 2v4m-9 2v4"/>',
    aurora: '<path d="M2 14c3 0 3-6 6-6s3 8 6 8 3-5 8-5M3 19c4 0 4-5 6-5m6 6c3 0 4-3 6-3"/>',
    "sine-aurora": '<path d="M3 16c4 0 4-8 9-8s5 6 9 6"/><circle cx="3" cy="16" r="1.5"/><circle cx="12" cy="8" r="1.5"/><circle cx="21" cy="14" r="1.5"/>',
    stars: '<path d="m11 3 1.7 5.3L18 10l-5.3 1.7L11 17l-1.7-5.3L4 10l5.3-1.7L11 3Zm7 12v6m-3-3h6"/>',
    ring: '<g transform="rotate(-25 12 12)"><ellipse cx="12" cy="12" rx="11" ry="5"/><ellipse cx="12" cy="12" rx="7" ry="2.6"/></g>',
    planet: '<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="11" ry="3" transform="rotate(-30 12 12)"/>',
    constellation: '<path d="m4 15 6-9 8 3 2 10"/><circle cx="4" cy="15" r="1.5"/><circle cx="10" cy="6" r="1.5"/><circle cx="18" cy="9" r="1.5"/><circle cx="20" cy="19" r="1.5"/>',
    sky: '<path d="M7 17H5a3 3 0 0 1 0-6 5 5 0 0 1 9.5-1.8A4 4 0 1 1 17 17H7Z"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'
  };
  function updateIcon(element, name) {
    element.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
  }
  document.querySelectorAll("[data-icon]").forEach(element => updateIcon(element, element.dataset.icon));

  const storageKey = "minecraft-sky-workshop/v2";
  const vanillaAssetKey = storageKey + "/vanilla-preview-textures";
  // The original texture slot belongs to the migrated planet-1 instance.
  const textureKey = id => storageKey + "/planet-texture" + (id === "planet-1" ? "" : "/" + id);
  const storageStatus = $("footer > span:first-child");
  function readStorage(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }
  const stored = readStorage(storageKey) ?? readStorage("minecraft-sky-workshop/v1");
  let scene = SkySceneDocument.restore(stored?.scene, stored?.settings);
  let [rendering, cameraObject] = scene.root.children;
  let layers = [...SkySceneDocument.objects(rendering)];
  let objects;
  let planetImages = new Map();
  let sharedImages = new Map();
  const textureLoads = new WeakMap();
  const textureRequests = new WeakMap();
  const embeddedTextures = new Set();
  const obsoleteTextureIds = new Set();
  let inlinePlanetTextures = stored?.inlinePlanetTextures === true;
  for (const node of layers) {
    if (inlinePlanetTextures || node.type !== "planet") continue;
    const texture = SkyPlanet.normalizeTexture(readStorage(textureKey(node.id)));
    if (texture) node.properties.planetTexture = texture;
    else if (node.properties.planetTexture && !saveTexture(node.id, node.properties.planetTexture)) {
      embeddedTextures.add(node.id);
    }
  }
  let workspaceLayout = stored?.layout;
  let exportIdentity = SkyExport.normalizeIdentity(stored?.identity);
  let exportReplacements = SkyExport.normalizeReplacements(stored?.replacements);
  function persist() {
    try {
      const embedded = new Set(layers.filter(node => embeddedTextures.has(node.id)).map(node => node.properties));
      localStorage.setItem(storageKey, JSON.stringify({
        scene, layout: workspaceLayout, identity: exportIdentity, replacements: exportReplacements,
        inlinePlanetTextures: inlinePlanetTextures || undefined
      }, inlinePlanetTextures ? null : function (key, value) {
        return key === "planetTexture" && !embedded.has(this) ? undefined : value;
      }));
    } catch {
      storageStatus.textContent = "浏览器无法保存本次设置";
      return false;
    }
    // Once the imported scene is stored, it no longer depends on any of the old texture slots.
    for (const id of obsoleteTextureIds) saveTexture(id, "");
    obsoleteTextureIds.clear();
    return true;
  }

  function saveTexture(id, texture) {
    try {
      if (texture) localStorage.setItem(textureKey(id), JSON.stringify(texture));
      else localStorage.removeItem(textureKey(id));
      embeddedTextures.delete(id);
      return true;
    } catch {
      storageStatus.textContent = "浏览器无法保存行星贴图";
      return false;
    }
  }

  const percent = "%";
  const degrees = "°";
  const groups = {
    aurora: {
      title: "极光帷幕", enable: "aurora",
      sections: [
        { title: "数量与强度", open: true, sliders: [
          ["auroraCount", "极光组数"], ["ribbons", "每组帷幕数"], ["opacity", "强度", percent]
        ] },
        { title: "帷幕拉伸", open: true, sliders: [
          ["horizontalStretch", "横向拉伸", percent], ["verticalStretch", "纵向拉伸", percent]
        ] },
        { title: "边缘与纹理", open: true, sliders: [
          ["lowerSoftness", "下缘模糊度", percent], ["upperSoftness", "上缘模糊度", percent],
          ["curtainDensity", "光幕密集度", percent], ["streakDensity", "光栅密度"],
          ["gapDensity", "竖向空隙密度"], ["gapDepth", "空隙深度", percent]
        ] },
        { title: "流动", open: false, sliders: [
          ["wave", "波动幅度"], ["speed", "流动速度"]
        ] }
      ]
    },
    "sine-aurora": { title: SkySceneDocument.objectTypes["sine-aurora"], enable: "aurora" },
    stars: {
      title: "星星渲染", enable: "stars",
      colors: [["starColor", "星光颜色"]],
      sliders: [["count", "星星数量"], ["brightness", "亮度", percent], ["size", "角半径", degrees], ["twinkle", "闪烁强度", percent]]
    },
    ring: { title: "星环", enable: "ring" },
    planet: { title: "行星", enable: "planet" },
    constellation: { title: "星座", enable: "constellation" },
    sky: {
      title: "天空渐变",
      colors: [
        ["dayZenith", "白天天顶"], ["zenith", "夜晚天顶"],
        ["dayHorizon", "白天地平线"], ["horizon", "夜晚地平线"],
        ["dayNadir", "白天天底"], ["nadir", "夜晚天底"]
      ],
      sliders: [],
      help: "天空罩在黄昏和黎明于两套配色间过渡。"
    }
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const presetTypes = new Set(["sky", "stars", "aurora", "sine-aurora"]);

  function viewAurora() {
    return SkyAurora.isType(selectedObject?.type) ? selectedObject : layers.find(node => SkyAurora.isType(node.type));
  }
  function skyFacing() {
    const aurora = viewAurora();
    return aurora ? SkyScene.auroraFacing(aurora.properties) : SkySceneDocument.cameraDefaults.yaw;
  }
  function presetProperties(type, normalized) {
    const properties = SkySceneDocument.propertiesFor(type, normalized);
    delete properties.auroraPath;
    delete properties.auroraBase;
    delete properties.auroraBaseHeight;
    delete properties.auroraPlaneRadius;
    delete properties.followSky;
    delete properties.displayPeriod;
    delete properties.sunriseOffset;
    delete properties.vanillaClouds;
    delete properties.vanillaCelestials;
    return properties;
  }
  function presetControls(node) {
    const section = element("section", "presets");
    const heading = element("h4", "", "预设");
    heading.id = "object-presets-title";
    section.setAttribute("aria-labelledby", heading.id);
    const list = element("div", "preset-list");
    const presets = node.type === "sine-aurora" ? [
      ...SkyScene.presets.map(({ name, settings }) => ({ name, settings: { ...settings, noiseType: "legacy" } })),
      { name: "星河奔涌", settings: { motionMode: "river", flowMode: "river", noiseType: "signed",
        wave: 0.32, gapDepth: 0.22, speed: 0.45, ribbons: 2 } }
    ] : SkyScene.presets;
    const entries = presets.map(({ name, settings }, index) => {
      const properties = presetProperties(node.type, SkyScene.normalize(settings));
      const button = element("button", "preset");
      button.type = "button";
      const swatch = element("span", "preset-swatch");
      if (node.type === "sky") {
        const { zenith, horizon, nadir } = properties;
        swatch.style.backgroundImage = `linear-gradient(${zenith}, ${horizon}, ${nadir})`;
      } else if (node.type === "stars") {
        swatch.style.backgroundColor = properties.starColor;
      } else {
        swatch.style.backgroundImage = SkyScene.gradientCss(properties.gradient);
      }
      button.append(swatch, element("span", "", name));
      button.addEventListener("click", () => {
        const scrollTop = panel.scrollTop;
        const open = [...panel.querySelectorAll("details")].map(details => details.open);
        node.properties = { ...node.properties, ...properties };
        drawControls();
        panel.querySelectorAll("details").forEach((details, i) => { details.open = open[i]; });
        updateSettings();
        const current = panel.querySelectorAll(".preset")[index];
        panel.scrollTop = scrollTop;
        current.focus({ preventScroll: true });
        current.scrollIntoView({ block: "nearest" });
      });
      list.append(button);
      return [button, JSON.stringify(properties)];
    });
    function refresh() {
      const signature = JSON.stringify(presetProperties(node.type, node.properties));
      for (const [button, preset] of entries) button.setAttribute("aria-pressed", signature === preset);
    }
    sliderUpdates.set("presets", refresh);
    refresh();
    section.append(heading, list);
    return section;
  }

  const panel = $("#settings-content");
  const sliderUpdates = new Map();
  let selectedObject = null;
  let pathIndex = 0;
  const builtInSky = SkyVanillaAssets.builtIn();
  let skyReference = builtInSky;
  let vanillaAssetLoading = false;
  let vanillaAssetStatus = "";

  async function loadVanillaAssets(readTextures, {
    pending = "正在读取原版天空材质…",
    failed = "读取失败。请选择包含日月和云层材质的 Minecraft 1.20.1 客户端 JAR 或 ZIP。",
    save = true
  } = {}) {
    vanillaAssetLoading = true;
    vanillaAssetStatus = pending;
    sliderUpdates.get("skyReference")?.();
    try {
      const textures = await readTextures();
      skyReference = await SkyVanillaAssets.decode(textures);
      redraw = true;
      vanillaAssetStatus = "";
      if (save) {
        try {
          localStorage.setItem(vanillaAssetKey, JSON.stringify(textures));
        } catch {
          vanillaAssetStatus = "材质已载入。浏览器未能保存，刷新后需重新载入。";
        }
      }
    } catch {
      vanillaAssetStatus = failed;
    } finally {
      vanillaAssetLoading = false;
      sliderUpdates.get("skyReference")?.();
    }
  }

  function vanillaAssetControl() {
    const wrapper = element("div", "controls");
    const actions = element("div", "actions");
    const download = element("button", "button primary", "下载原版材质");
    const local = element("button", "button subtle", "从文件导入");
    const reset = element("button", "button subtle", "使用内置材质");
    const input = element("input");
    input.type = "file";
    input.accept = ".jar,.zip";
    input.hidden = true;
    for (const button of [download, local, reset]) button.type = "button";
    const help = element("span", "help", "从 Mojang 下载 Minecraft 1.20.1 客户端（约 22 MB），之后可离线预览。");
    const status = element("span", "help");
    status.setAttribute("role", "status");
    const refresh = () => {
      const usingBuiltIn = skyReference === builtInSky;
      status.textContent = vanillaAssetStatus || (usingBuiltIn ? "正在使用内置参考材质。" : "正在使用已载入的 Minecraft 原版材质。");
      reset.hidden = usingBuiltIn;
      for (const button of [download, local, reset]) button.disabled = vanillaAssetLoading;
    };
    sliderUpdates.set("skyReference", refresh);
    refresh();
    download.addEventListener("click", () => void loadVanillaAssets(SkyVanillaAssets.downloadOfficialTextures, {
      pending: "正在从 Mojang 下载 Minecraft 1.20.1 并读取天空材质…",
      failed: "下载原版材质失败。请检查网络后重试，或从本地文件导入。"
    }));
    local.addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      const file = input.files[0];
      if (file) void loadVanillaAssets(() => SkyVanillaAssets.importArchive(file));
      input.value = "";
    });
    reset.addEventListener("click", () => {
      skyReference = builtInSky;
      vanillaAssetStatus = "";
      try {
        localStorage.removeItem(vanillaAssetKey);
      } catch {
        vanillaAssetStatus = "正在使用内置材质。浏览器未能清除上次载入的设置。";
      }
      redraw = true;
      refresh();
    });
    actions.append(download, local, reset);
    wrapper.append(actions, help, status, input);
    return wrapper;
  }

  function updateSettings() {
    syncSharedImages();
    const saved = persist();
    refreshSliders();
    redraw = true;
    return saved;
  }

  function resetPresetSettings() {
    const normalized = SkyScene.normalize(SkyScene.defaults);
    const aurora = viewAurora();
    for (const node of layers) {
      if (node.type === "sky" || node.type === "stars" || node === aurora) {
        node.properties = { ...node.properties, ...presetProperties(node.type, normalized) };
      }
    }
    updateSettings();
  }

  function change(key, value) {
    const normalized = SkyScene.normalize({ ...selectedObject.properties, [key]: value });
    if (selectedObject.type === "sine-aurora") normalized.auroraPath = selectedObject.properties.auroraPath;
    if (key === "followSky" && !value && normalized.displayPeriod === null) {
      normalized.displayPeriod = SkyDaylight.defaultDisplayPeriod;
    }
    selectedObject.properties = SkySceneDocument.propertiesFor(selectedObject.type, normalized);
    updateSettings();
  }

  function editPath(points, index) {
    const next = SkyAuroraPath.normalize(points, []);
    if (next.length !== points.length) return;
    pathIndex = index;
    selectedObject.properties = { ...selectedObject.properties, auroraPath: next };
    updateSettings();
  }

  function movePathPoint(index, angles) {
    const points = selectedObject.properties.auroraPath.slice();
    points[index] = { ...points[index], yaw: Number(angles.yaw.toFixed(2)), pitch: Number(angles.pitch.toFixed(2)) };
    editPath(points, index);
  }

  function removePathPoint() {
    const points = selectedObject.properties.auroraPath;
    if (points.length <= SkyAuroraPath.minPoints) return;
    editPath(points.filter((_, i) => i !== pathIndex), Math.min(pathIndex, points.length - 2));
  }

  function choice(node, key, label, options) {
    const field = element("label", "number-field", label);
    const select = element("select");
    for (const [value, text] of Object.entries(options)) select.add(new Option(text, value));
    const refresh = () => { select.value = node.properties[key]; };
    sliderUpdates.set(key, refresh);
    select.addEventListener("change", () => change(key, select.value));
    refresh();
    field.append(select);
    return field;
  }

  function motionControls(node) {
    const details = element("details", "control-section");
    const fields = element("div", "controls section-fields");
    const active = element("div", "controls");
    const sliders = [["driftX", "横向半径", degrees], ["driftY", "纵向半径", degrees],
      ["driftSpeed", "游动速度"], ["driftFollow", "相邻关联", percent], ["driftSeed", "游动种子"]];
    const point = () => node.properties.auroraPath[pathIndex];
    function edit(changes) {
      const points = node.properties.auroraPath.slice();
      points[pathIndex] = { ...point(), ...changes };
      editPath(points, pathIndex);
    }
    const lock = element("button", "button subtle");
    const custom = element("button", "button subtle");
    const randomize = element("button", "button subtle", "随机化未锁定点的活动范围");
    for (const button of [lock, custom, randomize]) button.type = "button";
    lock.addEventListener("click", () => edit({ locked: !point().locked }));
    custom.addEventListener("click", () => edit({ motion: point().motion ? undefined :
      Object.fromEntries(sliders.map(([key]) => [key, node.properties[key]])) }));
    randomize.addEventListener("click", () => {
      const randomRadius = key => node.properties[key] * (0.35 + 0.65 * Math.random());
      editPath(node.properties.auroraPath.map(p => p.locked ? p : { ...p, motion: { ...p.motion,
        driftX: randomRadius("driftX"), driftY: randomRadius("driftY") } }), pathIndex);
    });
    const globalFields = sliders.map(s => slider(s));
    const local = element("div", "controls");
    for (const [key, title, unit] of sliders) {
      const id = "point-" + key;
      local.append(slider([id, "单点" + title, unit], { [id]: SkyScene.ranges[key] },
        () => point().motion?.[key] ?? node.properties[key],
        (_, value) => edit({ motion: { ...point().motion, [key]: value } })));
    }
    function refresh() {
      active.hidden = node.properties.motionMode === "fixed";
      const follow = sliders.findIndex(([key]) => key === "driftFollow");
      globalFields[follow].hidden = local.children[follow].hidden = node.properties.motionMode === "free";
      lock.textContent = (point().locked ? "解锁" : "锁定") + "控制点 " + (pathIndex + 1);
      custom.textContent = point().motion ? "恢复此点为全局设置" : "单独设置此点";
      custom.hidden = Boolean(point().locked);
      local.hidden = !point().motion || Boolean(point().locked);
    }
    sliderUpdates.set("motionControls", refresh);
    refresh();
    active.append(...globalFields, randomize,
      element("p", "help", "在「光幕轴线」或视口选择控制点。青色椭圆显示实际范围，点距较小时自动缩小。平面模式将角度按平面半径换算。"),
      lock, custom, local);
    fields.append(choice(node, "motionMode", "游动模式", SkyAuroraPath.motionModes), active);
    details.append(element("summary", "", "控制点游动"), fields);
    details.open = node.properties.motionMode !== "fixed";
    return details;
  }

  function flowControls(node) {
    const details = element("details", "control-section");
    const fields = element("div", "controls section-fields");
    const current = element("div", "controls");
    const river = element("div", "controls");
    const reverse = element("button", "button subtle");
    reverse.type = "button";
    reverse.addEventListener("click", () => change("reverseFlow", !node.properties.reverseFlow));
    const turbulence = slider(["turbulence", "湍流强度", percent]);
    current.append(reverse, slider(["currentSpeed", "主流速度", percent]),
      element("p", "help", "主流速度为每秒走过的路径比例。正向按控制点编号递增。"),
      slider(["strandSpeed", "细流速度倍率"]), slider(["lag", "纵向滞后", "秒"]),
      slider(["variation", "流速变化", percent]), turbulence, river);
    river.append(slider(["surge", "奔涌强度", percent]), slider(["peaks", "浪峰密度"]));
    function refresh() {
      current.hidden = node.properties.flowMode === "natural";
      river.hidden = node.properties.flowMode !== "river";
      turbulence.hidden = node.properties.noiseType !== "signed";
      reverse.textContent = node.properties.reverseFlow ? "方向 · 反向" : "方向 · 正向";
    }
    sliderUpdates.set("flowControls", refresh);
    refresh();
    fields.append(choice(node, "flowMode", "流动模式", SkyAuroraPath.flowModes), current);
    details.append(element("summary", "", "内部光流"), fields);
    details.open = node.properties.flowMode !== "natural";
    return details;
  }

  function pathControls(node) {
    const details = element("details", "control-section");
    const fields = element("div", "controls section-fields");
    const label = element("label", "number-field", "控制点");
    const select = element("select");
    label.append(select);
    const coordinates = element("div", "path-fields");
    const inputs = Object.fromEntries([["yaw", "方位（°）"], ["pitch", "仰角（°）"]].map(([key, name]) => {
      const wrapper = element("label", "number-field", name);
      const input = element("input");
      input.type = "number";
      [input.min, input.max] = SkyRange.fields[key];
      input.step = 0.01;
      input.addEventListener("change", () => {
        if (Number.isFinite(input.valueAsNumber)) {
          movePathPoint(pathIndex, { ...node.properties.auroraPath[pathIndex], [key]: input.valueAsNumber });
        }
        refresh();
      });
      wrapper.append(input);
      coordinates.append(wrapper);
      return [key, input];
    }));
    const actions = element("div", "path-actions");
    const edit = element("button", "button subtle", "在视口编辑（P）");
    const insert = element("button", "button subtle", "插入控制点");
    const remove = element("button", "button subtle", "移除控制点");
    for (const button of [edit, insert, remove]) button.type = "button";
    edit.addEventListener("click", () => {
      sceneTools.setTool("path");
      canvas.focus({ preventScroll: true });
    });
    function insertAt(points) {
      return Math.min(pathIndex + 1, points.length - 1);
    }
    function refresh() {
      const points = node.properties.auroraPath;
      if (select.options.length !== points.length) {
        select.replaceChildren(...points.map((_, i) => new Option(String(i + 1), i)));
      }
      select.value = pathIndex;
      for (const [key, input] of Object.entries(inputs)) input.value = Number(points[pathIndex][key].toFixed(2));
      const index = insertAt(points);
      const a = SkyAuroraPath.direction(points[index - 1]);
      const b = SkyAuroraPath.direction(points[index]);
      insert.disabled = points.length >= SkyAuroraPath.maxPoints || SkyRange.dot(a, b) > Math.cos(0.5 * SkyRange.DEG);
      remove.disabled = points.length <= SkyAuroraPath.minPoints;
    }
    select.addEventListener("change", () => {
      pathIndex = Number(select.value);
      refreshSliders();
      redraw = true;
    });
    insert.addEventListener("click", () => {
      const points = node.properties.auroraPath.slice();
      const index = insertAt(points);
      const a = SkyAuroraPath.direction(points[index - 1]);
      const b = SkyAuroraPath.direction(points[index]);
      points.splice(index, 0, SkyRange.angles(SkyAuroraPath.midpoint(a, b)));
      editPath(points, index);
    });
    remove.addEventListener("click", removePathPoint);
    sliderUpdates.set("auroraPath", refresh);
    refresh();
    actions.append(edit, insert, remove);
    fields.append(label, coordinates, actions);
    details.open = true;
    details.append(element("summary", "", "光幕轴线"), fields);
    return details;
  }

  function legacyPathButton(node) {
    const title = groups["sine-aurora"].title;
    const button = element("button", "button subtle", "从范围新建" + title);
    button.type = "button";
    function refresh() {
      button.hidden = node.properties.noiseType !== "legacy";
      button.disabled = !button.hidden && !SkyAurora.pathFromRange(node.properties).length;
    }
    button.addEventListener("click", () => {
      const auroraPath = SkyAurora.pathFromRange(node.properties);
      if (button.hidden || !auroraPath.length) return;
      const duplicate = SkySceneDocument.addObject(scene, "sine-aurora", node.name + " · " + title);
      duplicate.properties = SkySceneDocument.propertiesFor(duplicate.type, { ...duplicate.properties, ...node.properties, auroraPath });
      SkySceneDocument.moveObject(rendering, duplicate, node, "after");
      refreshHierarchy(duplicate);
      sceneTools.setTool("path");
      updateSettings();
    });
    sliderUpdates.set("copyPath", refresh);
    refresh();
    return button;
  }

  const { rangeKeys } = SkySceneDocument;
  const rangeHandles = Object.fromEntries(Object.entries(SkyRange.fields).map(([key, bounds]) =>
    ["range" + key[0].toUpperCase() + key.slice(1), bounds]));
  const rangeField = key => key === "rangeRadius" ? "outer" : key[5].toLowerCase() + key.slice(6);
  function changeRange(edits, symmetric = selectedObject.properties.ringSymmetric) {
    const key = rangeKeys[selectedObject.type];
    const current = selectedObject.properties[key];
    if (selectedObject.type === "ring") {
      const changes = SkyRing.editRange(current, edits, symmetric);
      selectedObject.properties = { ...selectedObject.properties, ...changes };
    } else {
      const next = selectedObject.type === "constellation" ? SkyConstellation.normalizeRange({ ...current, ...edits })
        : SkyRange.normalize({ ...current, ...edits }, current);
      if (selectedObject.type === "planet") next.outer = SkyRange.clamp(next.outer, ...SkyRange.fields.radius.slice(0, 2));
      if (Object.keys(next).every(field => next[field] === current[field])) return;
      selectedObject.properties = { ...selectedObject.properties, [key]: next };
    }
    updateSettings();
  }

  async function decodeTexture(texture) {
    const image = new Image();
    image.src = texture;
    await image.decode();
    return image;
  }

  function sharedTextures(layers) {
    const textures = new Set();
    for (const { type, properties } of layers) {
      if (type === "ring") textures.add(SkyRing.texture(properties));
      if (type === "constellation") {
        for (const star of properties.constellationStars) if (star.texture) textures.add(star.texture);
      }
    }
    return textures;
  }

  function syncSharedImages() {
    const textures = sharedTextures(layers);
    for (const texture of sharedImages.keys()) {
      if (!textures.has(texture)) sharedImages.delete(texture);
    }
    for (const texture of textures) {
      if (sharedImages.has(texture)) continue;
      const entry = {};
      sharedImages.set(texture, entry);
      void decodeTexture(texture).then(image => {
        entry.image = image;
        redraw = true;
      }, () => {
        if (sharedImages.get(texture) === entry) storageStatus.textContent = "无法读取已保存的星星或星环贴图";
      });
    }
  }

  async function loadPlanetImage(node) {
    const id = node.id;
    const texture = node.properties.planetTexture;
    planetImages.delete(id);
    textureLoads.delete(node);
    redraw = true;
    if (!texture) return;
    const load = decodeTexture(texture);
    textureLoads.set(node, load);
    try {
      const image = await load;
      if (textureLoads.get(node) === load) planetImages.set(id, image);
    } catch {
      if (textureLoads.get(node) === load) storageStatus.textContent = "无法读取已保存的行星贴图";
    }
    redraw = true;
  }

  function setPlanetTexture(node, texture) {
    node.properties = { ...node.properties, planetTexture: texture, planet: Boolean(texture) || node.properties.planet };
    if (!inlinePlanetTextures) saveTexture(node.id, texture);
    updateSettings();
    void loadPlanetImage(node);
  }

  function textureControl(label, key, read, write, owner) {
    const wrapper = element("section", "controls");
    const title = element("h4", "planet-texture-title", label);
    title.id = "material-title";
    wrapper.setAttribute("aria-labelledby", title.id);
    const input = element("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp";
    input.hidden = true;
    const choose = element("button", "button subtle");
    choose.type = "button";
    choose.setAttribute("aria-describedby", "material-hint");
    choose.addEventListener("click", () => input.click());
    const remove = element("button", "button subtle", "移除贴图");
    remove.type = "button";
    const preview = element("div", "planet-texture-preview");
    const thumbnail = element("img");
    thumbnail.alt = "当前" + label;
    thumbnail.addEventListener("load", () => {
      const { naturalWidth, naturalHeight } = thumbnail;
      const side = Math.max(naturalWidth, naturalHeight);
      const pixelArt = side <= SkyPlanet.pixelArtMaxSize;
      thumbnail.classList.toggle("pixel-art", pixelArt);
      if (pixelArt) {
        const scale = Math.max(1, Math.floor(preview.clientWidth / side));
        thumbnail.width = naturalWidth * scale;
        thumbnail.height = naturalHeight * scale;
      } else {
        thumbnail.removeAttribute("width");
        thumbnail.removeAttribute("height");
      }
    });
    preview.append(thumbnail);
    const actions = element("div", "actions");
    actions.append(choose, remove);
    const row = element("div", "planet-texture-row");
    row.append(preview, actions);

    const limit = SkyPlanet.maxTextureSize;
    const details = element("div", "help");
    const square = key !== "ringTexture";
    const hint = element("p", "", `支持 PNG、JPEG 或 WebP，最大 ${limit} × ${limit} 像素。`
      + (square ? "图片将居中裁成正方形。" : "原图横向沿圆周重复，上边对应外缘。移除贴图后恢复默认细纹。"));
    hint.id = "material-hint";
    const status = element("p");
    status.setAttribute("role", "status");
    details.append(hint, status);
    const requestOwner = owner ?? wrapper;
    const isCurrent = request => textureRequests.get(requestOwner) === request && (owner || wrapper.isConnected);
    input.addEventListener("change", async () => {
      const file = input.files[0];
      if (!file) return;
      input.value = "";
      const request = Symbol();
      textureRequests.set(requestOwner, request);
      status.textContent = "正在读取贴图…";
      try {
        const texture = SkyPlanet.normalizeTexture(await SkyPlanet.importTexture(file, { square }));
        if (!texture) throw new Error("Invalid texture");
        if (!isCurrent(request)) return;
        write(texture);
        status.textContent = "已加载贴图";
      } catch (error) {
        if (!isCurrent(request)) return;
        status.textContent = error instanceof RangeError ? error.message : "无法读取这张图片，请选择有效的 PNG、JPEG 或 WebP。";
      }
    });
    remove.addEventListener("click", () => {
      textureRequests.delete(requestOwner);
      write("");
      status.textContent = "已移除贴图";
      choose.focus();
    });

    let shownTexture;
    function refreshTexture() {
      const texture = read();
      if (texture === shownTexture) return;
      shownTexture = texture;
      choose.textContent = texture ? "更换贴图" : "选择贴图";
      preview.hidden = remove.hidden = !texture;
      if (texture) thumbnail.src = texture;
      else thumbnail.removeAttribute("src");
    }
    sliderUpdates.set(key, refreshTexture);
    refreshTexture();
    wrapper.append(title, input, row, details);
    return wrapper;
  }

  function editRingMaterial(node) {
    const modal = $("#ring-editor");
    const source = $("#ring-source");
    const image = source.querySelector("img");
    const selection = $("#ring-selection");
    const strip = $("#ring-strip").getContext("2d");
    const texture = node.properties.ringTexture;
    const { width, height } = SkyPlanet.textureSize(texture);
    const inputs = [...modal.querySelectorAll("input")];
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    let rect = { ...node.properties.ringCrop };
    let drag;
    $("#ring-size").textContent = `原图 · ${width} × ${height} px`;
    source.style.width = `min(100%, ${48 * width / height}vh)`;
    strip.imageSmoothingEnabled = false;
    function refresh() {
      for (const input of inputs) {
        input.value = rect[input.name];
        input.max = ({ x: width - 1, y: height - 1, width: width - rect.x, height: height - rect.y })[input.name];
      }
      Object.assign(selection.style, { left: rect.x / width * 100 + "%", top: rect.y / height * 100 + "%",
        width: rect.width / width * 100 + "%", height: rect.height / height * 100 + "%" });
      strip.clearRect(0, 0, strip.canvas.width, strip.canvas.height);
      if (!image.naturalWidth) return;
      const tile = strip.canvas.width / 3;
      for (let i = 0; i < 3; i++) {
        strip.drawImage(image, rect.x, rect.y, rect.width, rect.height, i * tile, 0, tile, strip.canvas.height);
      }
    }
    image.addEventListener("load", refresh, options);
    image.src = texture;
    for (const field of inputs) {
      field.addEventListener("change", () => {
        if (Number.isFinite(field.valueAsNumber)) rect = SkyRing.crop({ ...rect, [field.name]: field.valueAsNumber }, texture);
        refresh();
      }, options);
      field.addEventListener("keydown", event => { if (event.key === "Enter") field.blur(); }, options);
    }
    function point(event) {
      const box = source.getBoundingClientRect();
      return [Math.round((event.clientX - box.left) * width / box.width),
        Math.round((event.clientY - box.top) * height / box.height)];
    }
    source.addEventListener("pointerdown", event => {
      if (event.button !== 0 || drag) return;
      const [x, y] = point(event);
      const edge = event.target.dataset.edge;
      drag = { id: event.pointerId, x, y, rect, edge, move: event.target === selection };
      source.setPointerCapture(event.pointerId);
    }, options);
    source.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId) return;
      const [x, y] = point(event);
      const { rect: r, edge } = drag;
      const { clamp } = SkyRange;
      if (drag.move) {
        rect = { ...r, x: clamp(r.x + x - drag.x, 0, width - r.width), y: clamp(r.y + y - drag.y, 0, height - r.height) };
      } else {
        const ax = edge ? r.x + (edge.endsWith("w") ? r.width : 0) : drag.x;
        const ay = edge ? r.y + (edge.startsWith("n") ? r.height : 0) : drag.y;
        const bx = clamp(x, 0, width);
        const by = clamp(y, 0, height);
        rect = { x: Math.min(ax, bx, width - 1), y: Math.min(ay, by, height - 1),
          width: Math.max(1, Math.abs(bx - ax)), height: Math.max(1, Math.abs(by - ay)) };
      }
      refresh();
    }, options);
    source.addEventListener("lostpointercapture", () => { drag = null; }, options);
    $("#ring-reset").addEventListener("click", () => { rect = SkyRing.crop(null, texture); refresh(); }, options);
    $("#ring-cancel").addEventListener("click", () => modal.close(), options);
    $("#ring-apply").addEventListener("click", () => {
      if (node.properties.ringTexture === texture) {
        node.properties = { ...node.properties, ringCrop: rect };
        updateSettings();
      }
      modal.close();
    }, options);
    modal.addEventListener("close", () => {
      listeners.abort();
      image.removeAttribute("src");
      strip.clearRect(0, 0, strip.canvas.width, strip.canvas.height);
    }, options);
    refresh();
    modal.showModal();
  }

  function rangeControls(node) {
    const details = element("details", "control-section");
    const fields = element("div", "controls section-fields");
    const key = rangeKeys[node.type];
    const isPlanet = node.type === "planet";
    const isConstellation = node.type === "constellation";
    const read = field => node.properties[key][field];
    details.open = !isConstellation;
    if (!isPlanet && !isConstellation) {
      const label = element("label", "number-field", "形状");
      const shapes = element("select");
      for (const [value, name] of [["cap", "球冠"], ["sector", "扇形"], ["ring", "环形带"], ["arc", "弧带"]]) {
        shapes.add(new Option(name, value));
      }
      const hint = element("p", "help", "用「粗细」调整环带总宽度，内角和外角以 90° 为中心对称变化。缩小扫过角会切换为弧带。");
      if (node.type === "ring") shapes.add(new Option("对称环", "symmetric"));
      const showShape = () => {
        hint.hidden = !node.properties.ringSymmetric;
        shapes.value = node.properties.ringSymmetric ? "symmetric" : read("inner") > 0 ? (read("sweep") === 360 ? "ring" : "arc")
          : (read("sweep") === 360 ? "cap" : "sector");
      };
      sliderUpdates.set("shape", showShape);
      showShape();
      shapes.addEventListener("change", () => {
        if (shapes.value === "symmetric") {
          const width = read("inner") > 0 && read("outer") > read("inner")
            ? read("outer") - read("inner") : SkyRing.range.outer - SkyRing.range.inner;
          changeRange({ sweep: 360, thickness: width }, true);
          return;
        }
        const outer = read("outer") || 45;
        const band = ["ring", "arc"].includes(shapes.value);
        const closed = ["cap", "ring"].includes(shapes.value);
        changeRange({ outer, inner: band ? read("inner") || outer / 2 : 0,
          sweep: closed ? 360 : read("sweep") < 360 ? read("sweep") : 120 }, false);
      });
      label.append(shapes);
      fields.append(label);
      if (node.type === "ring") fields.append(hint);
    }
    const angles = isPlanet || isConstellation ? [["yaw", "中心方位"], ["pitch", "中心仰角"],
      ["roll", isPlanet ? "贴图旋转" : "绕轴旋转"], ["radius", isPlanet ? "行星角半径" : "星座角半径"]]
      : [["yaw", "轴向方位"], ["pitch", "轴向仰角"], ["roll", "绕轴旋转"], ["start", "起始角"],
        ["sweep", "扫过角"], ["inner", "内角"], ["outer", "外角"]];
    const ranges = isConstellation ? { ...SkyRange.fields, radius: [0, 90, 0.05] } : SkyRange.fields;
    const edges = [];
    for (const [field, label] of angles) {
      const property = field === "radius" ? "outer" : field;
      const control = slider([field, label, degrees], ranges, () => read(property), (_, value) =>
        changeRange({ [property]: value }));
      if (field === "inner" || field === "outer") edges.push(control);
      fields.append(control);
    }
    if (node.type === "ring") {
      const width = slider(["thickness", "粗细", degrees], { thickness: SkyRing.thicknessRange },
        () => SkyRing.thickness(node.properties.ringRange), (_, thickness) => changeRange({ thickness }));
      fields.insertBefore(width, edges[0]);
      const inputs = edges.flatMap(edge => [...edge.querySelectorAll("input")]);
      const refresh = () => {
        width.hidden = !node.properties.ringSymmetric;
        for (const input of inputs) input.disabled = node.properties.ringSymmetric;
      };
      sliderUpdates.set("ringEdges", refresh);
      refresh();
    }
    details.append(element("summary", "", "显示范围"), fields);
    return details;
  }

  function constellationControls(node) {
    const wrapper = element("div", "controls");
    const generation = element("details", "control-section");
    generation.open = true;
    const generationFields = element("div", "controls section-fields");
    const editor = element("div", "controls section-fields");
    const linksEditor = element("div", "controls section-fields");
    const readStars = () => node.properties.constellationStars;
    const readLinks = () => node.properties.constellationLinks;
    const readRange = () => node.properties.constellationRange;
    const save = (stars, links = readLinks()) => {
      node.properties = { ...node.properties, constellationStars: stars, constellationLinks: links };
      updateSettings();
    };
    const button = (label, click) => {
      const control = element("button", "button subtle", label);
      control.type = "button";
      control.addEventListener("click", click);
      return control;
    };
    const field = (label, input) => {
      const row = element("label", "number-field", label);
      row.append(input);
      return row;
    };
    const number = (value, min, max, step = 1) => {
      const input = element("input");
      input.type = "number";
      Object.assign(input, { value, min, max, step });
      return input;
    };
    const status = element("p", "help");
    status.setAttribute("role", "status");
    const count = number(readStars().length || 7, 1, SkyConstellation.maxStars);
    const linkCount = number(readStars().length ? readLinks().length : 6, 0, SkyConstellation.maxLinks(Number(count.value)));
    count.addEventListener("input", () => {
      if (count.validity.valid && count.value) linkCount.max = SkyConstellation.maxLinks(count.valueAsNumber);
    });
    const generate = button("随机生成", () => {
      try {
        const { stars, links } = SkyConstellation.generate(readRange(), count.valueAsNumber, linkCount.valueAsNumber,
          { previous: readStars() });
        save(stars, links);
        rebuild(0);
        status.textContent = `已生成 ${stars.length} 颗星星和 ${links.length} 条连线。`;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        status.textContent = error.message;
      }
    });
    generationFields.append(field("星星个数", count), field("连线数量", linkCount), generate,
      element("p", "help", "随机生成会更新星星的位置、旋转和连线。"), status);
    generation.append(element("summary", "", "生成星座"), generationFields);

    const starsSection = element("details", "control-section");
    starsSection.open = true;
    starsSection.append(element("summary", "", "星星"), editor);
    const linksSection = element("details", "control-section");
    linksSection.append(element("summary", "", "连线"), linksEditor);
    const starStatus = element("p", "help");
    starStatus.setAttribute("role", "status");
    const addStar = button("添加星星", () => {
      const star = SkyConstellation.placeStar(readRange(), readStars());
      if (!star) {
        starStatus.textContent = "当前显示范围没有足够的空位。请扩大范围或重新摆放星星。";
        return;
      }
      const index = readStars().length;
      save([...readStars(), star]);
      rebuild(index);
    });

    function starSelect(index) {
      const select = element("select");
      readStars().forEach((_, i) => select.add(new Option("星星 " + (i + 1), i)));
      select.value = index;
      return select;
    }

    function rebuild(index) {
      editor.replaceChildren(addStar, starStatus);
      starStatus.textContent = "";
      addStar.disabled = readStars().length >= SkyConstellation.maxStars;
      sliderUpdates.delete("starTexture");
      sliderUpdates.delete("constellationStar");
      sliderUpdates.delete("constellationStarScale");
      sliderUpdates.delete("constellationStarRotation");
      if (readStars().length) {
        index = Math.min(index, readStars().length - 1);
        const select = starSelect(index);
        select.addEventListener("change", () => {
          rebuild(Number(select.value));
          editor.querySelector("select").focus();
        });
        const read = () => readStars()[index];
        const edit = changes => save(readStars().map((star, i) => i === index ? { ...star, ...changes } : star));
        const bearing = number("", 0, 360, 0.01);
        const distance = number("", 0, 90, 0.01);
        const visible = element("p", "help", "星星超出显示范围。");
        const refresh = () => {
          if (!read()) return;
          bearing.value = Number(read().bearing.toFixed(2));
          distance.value = Number(read().distance.toFixed(2));
          visible.hidden = SkyConstellation.fits(read(), readRange());
        };
        sliderUpdates.set("constellationStar", refresh);
        refresh();
        bearing.addEventListener("change", () => {
          if (Number.isFinite(bearing.valueAsNumber)) edit({ bearing: SkyRange.wrap(bearing.valueAsNumber, 360) });
          else refresh();
        });
        distance.addEventListener("change", () => {
          if (Number.isFinite(distance.valueAsNumber)) edit({ distance: SkyRange.clamp(distance.valueAsNumber, 0, 90) });
          else refresh();
        });
        const scale = slider(["constellationStarScale", "星星缩放", percent],
          { constellationStarScale: SkyConstellation.scaleRange }, () => read()?.scale ?? SkyConstellation.defaultScale,
          (_, value) => edit({ scale: SkyConstellation.normalizeScale(value) }));
        const rotation = slider(["constellationStarRotation", "星星旋转", degrees],
          { constellationStarRotation: SkyConstellation.rotationRange }, () => read()?.rotation ?? 0,
          (_, value) => edit({ rotation: SkyConstellation.normalizeRotation(value) }));
        const material = textureControl("星星贴图", "starTexture", () => read()?.texture ?? "", texture => edit({ texture }));
        const color = colorControl("星星颜色", read().color, value => edit({ color: value }));
        const updateColorVisibility = () => { color.hidden = Boolean(read()?.texture); };
        const refreshTexture = sliderUpdates.get("starTexture");
        sliderUpdates.set("starTexture", () => { refreshTexture(); updateColorVisibility(); });
        updateColorVisibility();
        const remove = button("移除当前星星", () => {
          const links = readLinks().filter(pair => !pair.includes(index))
            .map(pair => pair.map(i => i > index ? i - 1 : i));
          save(readStars().filter((_, i) => i !== index), links);
          rebuild(index);
          (editor.querySelector("select") ?? addStar).focus();
        });
        editor.prepend(field("编辑星星", select), field("相对方位（°）", bearing), field("距中心角（°）", distance),
          scale, rotation, visible, color, material, remove);
      }

      const summary = linksSection.querySelector("summary");
      const refreshSummary = () => { summary.textContent = `连线（${readLinks().length}）`; };
      refreshSummary();
      linksEditor.replaceChildren();
      if (readStars().length < 2) {
        linksEditor.append(element("p", "help", "添加至少两颗星星后即可连线。"));
        return;
      }
      const start = starSelect(0);
      const end = starSelect(1);
      const pair = () => [Number(start.value), Number(end.value)].sort((a, b) => a - b);
      const existing = ([a, b]) => readLinks().findIndex(([first, second]) => first === a && second === b);
      const toggle = button("添加连线", () => {
        const endpoints = pair();
        if (endpoints[0] === endpoints[1]) return;
        const index = existing(endpoints);
        save(readStars(), index < 0 ? [...readLinks(), endpoints] : readLinks().filter((_, i) => i !== index));
        refreshSummary();
        refreshLink();
      });
      const refreshLink = () => {
        toggle.disabled = start.value === end.value;
        toggle.textContent = existing(pair()) < 0 ? "添加连线" : "移除连线";
      };
      start.addEventListener("change", refreshLink);
      end.addEventListener("change", refreshLink);
      refreshLink();
      linksEditor.append(field("连线起点", start), field("连线终点", end), toggle);
    }

    rebuild(0);
    wrapper.append(generation, rangeControls(node), starsSection, linksSection);
    return wrapper;
  }

  function colorControl(label, value, update, showLabel = true) {
    const wrapper = element("label", "color-label");
    const box = element("span", "color-box");
    const input = element("input");
    const text = element("span", "", value.toUpperCase());
    text.setAttribute("aria-hidden", "true");
    input.type = "color";
    input.value = value;
    input.setAttribute("aria-label", label);
    const updateColor = () => {
      update(input.value);
      text.textContent = input.value.toUpperCase();
    };
    input.addEventListener("input", updateColor);
    input.addEventListener("change", updateColor);
    box.append(input, text);
    if (showLabel) wrapper.append(element("span", "", label));
    wrapper.append(box);
    return wrapper;
  }

  function slider([key, label, unit = ""], ranges = SkyScene.ranges, read = key => selectedObject.properties[key], write = change) {
    const wrapper = element("div", "slider");
    const input = element("input");
    const field = element("span", "slider-value");
    const number = element("input");
    const [min, max, step] = ranges[key];
    const factor = unit === "%" ? 100 : 1;
    const displayValue = value => Number((value * factor).toFixed(2));
    number.type = "number";
    number.min = displayValue(min);
    number.max = displayValue(max);
    number.step = displayValue(step);
    const unitLabel = unit === "%" ? "百分比" : unit === "°" ? "度" : unit;
    number.setAttribute("aria-label", label + (unitLabel ? `（${unitLabel}）` : ""));
    input.type = "range";
    input.setAttribute("aria-label", label);
    input.min = min;
    input.max = max;
    input.step = step;
    function showValue() {
      const value = read(key);
      input.value = value;
      number.value = displayValue(value);
      input.setAttribute("aria-valuetext", displayValue(value) + unit);
      input.style.setProperty("--fill", ((value - min) / (max - min) * 100) + "%");
    }
    sliderUpdates.set(key, showValue);
    showValue();
    input.addEventListener("input", () => write(key, input.valueAsNumber));
    number.addEventListener("change", () => {
      const value = number.valueAsNumber / factor;
      if (Number.isFinite(value)) {
        const rounded = Number((Math.round(value / step) * step).toFixed(2));
        write(key, SkyScene.clamp(rounded, min, max));
      }
      showValue();
    });
    number.addEventListener("blur", showValue);
    number.addEventListener("keydown", event => {
      if (event.key === "Enter") number.blur();
    });
    field.append(number);
    if (unit) {
      const suffix = element("span", "", unit);
      suffix.setAttribute("aria-hidden", "true");
      field.append(suffix);
    }
    wrapper.append(element("span", "", label), field, input);
    return wrapper;
  }

  function refreshSliders() {
    sliderUpdates.forEach(update => update());
    sceneTools.refreshHandles();
  }

  function gradientEditor(node) {
    const editor = element("section", "gradient-editor");
    const header = element("div", "gradient-header");
    const add = element("button", "button subtle gradient-add", "＋ 色标");
    const bar = element("div", "gradient-bar");
    const list = element("div", "gradient-list");
    add.type = "button";
    add.setAttribute("aria-label", "添加渐变色标");
    bar.setAttribute("aria-hidden", "true");
    header.append(element("h4", "", "帷幕色彩渐变"), add);
    editor.append(header, bar, list);

    function updateStop(index, edits) {
      change("gradient", node.properties.gradient.map((entry, i) => i === index ? { ...entry, ...edits } : entry));
      bar.style.backgroundImage = SkyScene.gradientCss(node.properties.gradient);
    }

    function drawStops() {
      bar.style.backgroundImage = SkyScene.gradientCss(node.properties.gradient);
      add.disabled = node.properties.gradient.length >= SkyScene.maxStops;
      const positions = [];
      function updateLimits() {
        positions.forEach(({ input, index }) => {
          input.min = node.properties.gradient[index - 1].at + 1;
          input.max = node.properties.gradient[index + 1].at - 1;
        });
      }
      list.replaceChildren(...node.properties.gradient.map(({ at, color }, index, stops) => {
        const row = element("div", "gradient-row");
        const endpoint = index === 0 || index === stops.length - 1;
        const label = index === 0 ? "下缘颜色" : endpoint ? "上缘颜色" : "色标 " + (index + 1) + " 颜色";
        row.append(colorControl(label, color, value => updateStop(index, { color: value }), false));
        const position = element("span", "gradient-position");
        if (endpoint) {
          position.textContent = at + "%";
          row.append(position, element("span"));
          return row;
        }
        const input = element("input");
        input.type = "number";
        input.value = at;
        input.step = 1;
        input.setAttribute("aria-label", "色标 " + (index + 1) + " 高度百分比");
        positions.push({ input, index });
        input.addEventListener("input", () => {
          if (input.value && input.validity.valid) {
            updateStop(index, { at: input.valueAsNumber });
            updateLimits();
          }
        });
        input.addEventListener("change", () => {
          const value = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : node.properties.gradient[index].at;
          const height = SkyScene.clamp(Math.round(value), Number(input.min), Number(input.max));
          updateStop(index, { at: height });
          input.value = height;
          updateLimits();
        });
        const remove = element("button", "icon-button", "×");
        remove.type = "button";
        remove.title = "移除色标";
        remove.setAttribute("aria-label", "移除色标 " + (index + 1));
        remove.addEventListener("click", () => {
          change("gradient", node.properties.gradient.filter((_, i) => i !== index));
          drawStops();
          add.focus();
        });
        position.append(input, element("span", "", "%"));
        row.append(position, remove);
        return row;
      }));
      updateLimits();
    }

    add.addEventListener("click", () => {
      const stops = node.properties.gradient;
      let start = 0;
      let widest = 0;
      for (let i = 1; i < stops.length; i++) {
        const width = stops[i].at - stops[i - 1].at;
        if (width > widest) {
          start = stops[i - 1].at;
          widest = width;
        }
      }
      const at = start + Math.floor(widest / 2);
      const color = "#" + SkyScene.gradientColor(stops, at)
        .map(channel => Math.round(channel * 255).toString(16).padStart(2, "0")).join("");
      change("gradient", [...stops, { at, color }]);
      drawStops();
      const index = node.properties.gradient.findIndex(entry => entry.at === at);
      list.children[index].querySelector('input[type="number"]').focus();
    });
    drawStops();
    return editor;
  }

  function daylightControls(node) {
    const controls = element("div", "controls section-fields");
    const section = element("details", "control-section");
    section.open = true;
    section.append(element("summary", "", "昼夜与旋转"), controls);

    const rotation = element("div", "switch-setting", "随原版天空旋转");
    const toggle = element("button", "switch");
    toggle.type = "button";
    toggle.setAttribute("role", "switch");
    toggle.setAttribute("aria-label", "随原版天空旋转");
    toggle.addEventListener("click", () => change("followSky", !node.properties.followSky));
    rotation.append(toggle);

    const offset = element("div");
    const reference = element("p", "help");
    offset.append(slider(["sunriseOffset", "距日出时间", "秒"]), reference);

    const label = element("label", "number-field", "显示时段");
    const period = element("select");
    const legacy = new Option("沿用旧场景（全天）", "");
    legacy.disabled = true;
    if (node.properties.displayPeriod === null) period.add(legacy);
    for (const [value, name] of Object.entries(SkyDaylight.displayPeriods)) period.add(new Option(name, value));
    period.addEventListener("change", () => change("displayPeriod", period.value));
    label.append(period);
    controls.append(rotation, offset, label);

    const refresh = () => {
      toggle.setAttribute("aria-checked", node.properties.followSky);
      offset.hidden = !node.properties.followSky;
      const time = SkyDaylight.format(SkyDaylight.referenceTick(node.properties.sunriseOffset));
      reference.textContent = `负值为日出前。编辑方位对应时间轴 ${time}。`;
      if (node.properties.displayPeriod !== null) legacy.remove();
      period.value = node.properties.displayPeriod ?? "";
    };
    sliderUpdates.set("daylight", refresh);
    refresh();
    return section;
  }

  function drawControls() {
    sliderUpdates.clear();
    if (!selectedObject) {
      panel.replaceChildren(element("p", "inspector-empty", "在场景或层级中选择对象"));
      return;
    }
    const node = selectedObject;
    const type = node.type;
    if (type === "group") {
      const title = element("div", "group-title");
      title.append(element("h3", "", node.name));
      const controls = element("div", "controls");
      const canMove = node.children.some(SkySceneTools.groupMovable);
      controls.append(element("p", "help", canMove ? "按 G 显示整组的移动手柄，拖动轴箭头或中心方块。"
        : "将带显示范围或轴线的对象拖到组名上，即可整体移动。"));
      const ungroup = element("button", "button subtle", "解散组");
      ungroup.type = "button";
      ungroup.addEventListener("click", () => deleteObject(node));
      controls.append(ungroup);
      panel.replaceChildren(title, controls);
      return;
    }
    if (type === "camera") {
      const title = element("div", "group-title");
      title.append(element("h3", "", node.name));
      const controls = element("div", "controls");
      const fields = [["yaw", "朝向", degrees], ["pitch", "俯仰", degrees], ["fov", "视野", degrees]];
      controls.append(...fields.map(field => slider(field, playerRanges, readPlayerField,
        (key, value) => setPlayerView({ ...playerView, [key]: value }))));
      panel.replaceChildren(title, controls);
      return;
    }
    const group = groups[type];
    const title = element("div", "group-title");
    title.append(element("h3", "", node.name));
    if (group.enable) {
      const toggle = element("button", "switch");
      toggle.type = "button";
      toggle.setAttribute("role", "switch");
      toggle.setAttribute("aria-label", "启用" + group.title);
      const refreshToggle = () => toggle.setAttribute("aria-checked", node.properties[group.enable]);
      sliderUpdates.set(group.enable, refreshToggle);
      refreshToggle();
      toggle.addEventListener("click", () => change(group.enable, !node.properties[group.enable]));
      title.append(toggle);
    }

    const controls = element("div", "controls");
    if (type !== "sky") controls.append(daylightControls(node));
    if (type === "sky" || type === "ring") {
      const switches = type === "ring" ? [["ringFlipX", "水平翻转"], ["ringFlipY", "垂直翻转"]]
        : [["vanillaClouds", "预览云层"], ["vanillaCelestials", "预览太阳与月亮"]];
      for (const [key, label] of switches) {
        const row = element("div", "switch-setting", label);
        const toggle = element("button", "switch");
        toggle.type = "button";
        toggle.setAttribute("role", "switch");
        toggle.setAttribute("aria-label", label);
        toggle.setAttribute("aria-checked", node.properties[key]);
        toggle.addEventListener("click", () => {
          change(key, !node.properties[key]);
          toggle.setAttribute("aria-checked", node.properties[key]);
        });
        row.append(toggle);
        controls.append(row);
      }
      if (type === "sky") controls.append(vanillaAssetControl());
    }
    if (SkyAurora.isType(type)) {
      const path = type === "sine-aurora";
      if (path) controls.append(pathControls(node), motionControls(node));
      controls.append(choice(node, "noiseType", "噪声类型", SkyAurora.noiseTypes));
      controls.append(path ? flowControls(node) : legacyPathButton(node));
      const base = element("details", "control-section");
      const baseFields = element("div", "controls section-fields");
      const baseLabel = element("label", "number-field", "底部模式");
      const baseType = element("select");
      for (const [value, label] of Object.entries(SkyAurora.baseTypes)) baseType.add(new Option(label, value));
      baseType.addEventListener("change", () => change("auroraBase", baseType.value));
      baseLabel.append(baseType);
      const planeFields = element("div", "controls");
      planeFields.append(slider(["auroraBaseHeight", "底部高度"]), slider(["auroraPlaneRadius", "平面半径"]),
        element("p", "help", "底部以这个高度为基准，起伏由「流动」中的波动幅度控制。增加半径可让远处的光幕更靠近地平线。"));
      const refreshBase = () => {
        baseType.value = node.properties.auroraBase;
        planeFields.hidden = baseType.value !== "plane";
      };
      sliderUpdates.set("auroraBase", refreshBase);
      refreshBase();
      base.open = true;
      baseFields.append(baseLabel, planeFields);
      base.append(element("summary", "", "光幕底部"), baseFields);
      controls.append(base, gradientEditor(node));
      for (const section of groups.aurora.sections) {
        const details = element("details", "control-section");
        const fields = element("div", "controls section-fields");
        const sliders = path ? section.sliders.filter(([key]) => !["auroraCount", "horizontalStretch"].includes(key))
          : section.sliders;
        details.open = section.open;
        fields.append(...sliders.map(field => slider(path && field[0] === "speed" ? ["speed", "光幕速度"] : field)));
        details.append(element("summary", "", section.title), fields);
        controls.append(details);
      }
    } else if (type === "ring") {
      const edit = element("button", "button subtle", "编辑材质");
      edit.type = "button";
      edit.addEventListener("click", () => editRingMaterial(node));
      const refresh = () => {
        const { ringTexture, ringCrop } = node.properties;
        edit.hidden = !ringTexture;
        edit.textContent = `编辑材质 · ${ringCrop.width} × ${ringCrop.height}`;
      };
      sliderUpdates.set("ringCrop", refresh);
      refresh();
      controls.append(textureControl("星环贴图", "ringTexture", () => node.properties.ringTexture, texture => {
        node.properties = { ...node.properties, ringTexture: texture, ringCrop: SkyRing.crop(null, texture) };
        updateSettings();
      }, node), edit, colorControl("材质颜色", node.properties.ringColor, value => change("ringColor", value)),
        slider(["ringOpacity", "不透明度", percent]), slider(["ringBrightness", "亮度", percent]),
        slider(["ringRepeat", "材质重复次数"]), slider(["ringOffset", "材质偏移", percent]),
        slider(["ringSpeed", "自转速度", "°/秒"]));
    } else if (type === "planet") {
      controls.append(textureControl("行星贴图", "planetTexture", () => node.properties.planetTexture,
        texture => setPlanetTexture(node, texture), node), slider(["planetTextureScale", "贴图缩放", percent]));
    } else if (type === "constellation") {
      controls.append(constellationControls(node));
    } else {
      const colors = element("div", "colors");
      colors.append(...group.colors.map(([key, label]) => colorControl(label, node.properties[key], value => change(key, value))));
      controls.append(colors, ...group.sliders.map(field => slider(field)));
    }

    if (type === "stars") {
      const wrapper = element("label", "number-field");
      const input = element("input");
      const [min, max, step] = SkyScene.ranges.seed;
      input.type = "number";
      input.min = min;
      input.max = max;
      input.step = step;
      input.value = node.properties.seed;
      input.addEventListener("input", () => {
        if (Number.isFinite(input.valueAsNumber)) change("seed", input.valueAsNumber);
      });
      input.addEventListener("change", () => { input.value = node.properties.seed; });
      wrapper.append("星图种子", input);
      controls.append(wrapper);
    }
    if (group.help) controls.append(element("p", "help", group.help));
    if (rangeKeys[type] && type !== "constellation") controls.append(rangeControls(node));
    if (Object.hasOwn(SkySceneDocument.objectTypes, type)) {
      const remove = element("button", "button subtle", "删除对象");
      remove.type = "button";
      remove.setAttribute("aria-label", "删除" + node.name);
      remove.addEventListener("click", () => deleteObject(node));
      controls.append(remove);
    }
    if (presetTypes.has(type)) controls.append(presetControls(node));
    panel.replaceChildren(title, controls);
  }

  function selectSceneObject(node) {
    if (node === selectedObject) return;
    selectedObject = node;
    pathIndex = 0;
    for (const [id, item] of treeItems) {
      if (item.hasAttribute("aria-selected")) item.setAttribute("aria-selected", id === node?.id);
    }
    if (node) {
      const item = treeItems.get(node.id);
      let parent = item.parentElement.closest("[role=treeitem]");
      while (parent) {
        parent.setAttribute("aria-expanded", "true");
        parent = parent.parentElement.closest("[role=treeitem]");
      }
      focusTreeItem(item, false);
    }
    sceneTools.select(node);
    drawControls();
  }

  const treeItems = new Map();
  const tree = $("#scene-tree");
  let focusedTreeItem;

  function refreshHierarchy(node, moveFocus = true) {
    const collapsed = new Set([...treeItems].filter(([, item]) => item.getAttribute("aria-expanded") === "false")
      .map(([id]) => id));
    layers = [...SkySceneDocument.objects(rendering)];
    objects = new Map([...layers, cameraObject, ...rendering.children].map(object => [object.id, object]));
    treeItems.clear();
    tree.replaceChildren(treeItem(scene.root));
    for (const id of collapsed) treeItems.get(id)?.setAttribute("aria-expanded", "false");
    selectedObject = null;
    if (!node) {
      sceneTools.select(null);
      drawControls();
    }
    selectSceneObject(node);
    focusTreeItem(treeItems.get(node?.id ?? scene.root.id), moveFocus);
  }

  function deleteObject(node) {
    const index = layers.indexOf(node);
    SkySceneDocument.removeObject(rendering, node);
    planetImages.delete(node.id);
    textureLoads.delete(node);
    textureRequests.delete(node);
    const remaining = [...SkySceneDocument.objects(rendering)];
    const fallback = node.children?.[0] ?? remaining[index] ?? remaining.at(-1);
    refreshHierarchy(selectedObject && selectedObject !== node ? selectedObject : fallback);
    if (updateSettings() && !inlinePlanetTextures && node.type === "planet") saveTexture(node.id, "");
  }

  function addObjectControls(row) {
    const add = element("button", "icon-button tree-add", "+");
    const choices = element("div", "tree-add-choices");
    add.type = "button";
    add.title = "添加渲染对象";
    add.setAttribute("aria-label", add.title);
    add.setAttribute("aria-expanded", "false");
    add.setAttribute("aria-controls", "object-choices");
    choices.id = "object-choices";
    choices.hidden = true;
    const label = element("label", "tree-name-field");
    const input = element("input");
    input.type = "text";
    input.placeholder = "对象名称（可选）";
    input.setAttribute("aria-label", "对象名称（可选）");
    label.append(input);
    choices.append(label);
    function showChoices(open) {
      add.setAttribute("aria-expanded", open);
      choices.hidden = !open;
      if (open) input.focus();
      else input.value = "";
    }
    for (const [type, name] of Object.entries({ ...SkySceneDocument.objectTypes, group: "组" })) {
      const button = element("button", "button subtle", name);
      button.type = "button";
      button.setAttribute("aria-label", "添加" + name);
      button.addEventListener("click", () => {
        const node = SkySceneDocument.addObject(scene, type, input.value);
        refreshHierarchy(node);
        if (type === "sine-aurora") sceneTools.setTool("path");
        updateSettings();
      });
      choices.append(button);
    }
    add.addEventListener("click", event => {
      event.stopPropagation();
      showChoices(choices.hidden);
    });
    choices.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      showChoices(false);
      add.focus();
    });
    row.append(add);
    row.after(choices);
  }

  document.addEventListener("pointerdown", event => {
    const choices = $("#object-choices:not([hidden])");
    if (choices && !event.target.closest("#object-choices, .tree-add")) $(".tree-add").click();
  });

  let draggedNode;
  let dropRow;
  function clearDrop() {
    dropRow?.removeAttribute("data-drop");
    dropRow = null;
  }

  function bindTreeDrag(node, row) {
    if (node !== rendering) {
      row.draggable = true;
      row.addEventListener("dragstart", event => {
        draggedNode = node;
        event.dataTransfer.setData("text/plain", node.name);
        event.dataTransfer.effectAllowed = "move";
      });
      row.addEventListener("dragend", () => {
        draggedNode = null;
        clearDrop();
      });
    }
    function placement(event, dragged) {
      if (node === rendering) return "inside";
      const { top, height } = row.getBoundingClientRect();
      const fraction = (event.clientY - top) / height;
      if (node.type === "group" && dragged.type !== "group" && fraction > 1 / 3 && fraction < 2 / 3) return "inside";
      return fraction < 0.5 ? "before" : "after";
    }
    row.addEventListener("dragover", event => {
      if (!draggedNode) return;
      const position = placement(event, draggedNode);
      if (!SkySceneDocument.dropLocation(rendering, draggedNode, node, position)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      clearDrop();
      dropRow = row;
      row.dataset.drop = position;
    });
    row.addEventListener("dragleave", event => {
      if (dropRow === row && !row.contains(event.relatedTarget)) clearDrop();
    });
    row.addEventListener("drop", event => {
      if (!draggedNode) return;
      event.preventDefault();
      const dragged = draggedNode;
      draggedNode = null;
      clearDrop();
      if (SkySceneDocument.moveObject(rendering, dragged, node, placement(event, dragged))) {
        refreshHierarchy(dragged);
        updateSettings();
      }
    });
  }

  function visibilityButton(node, row) {
    const button = element("button", "icon-button tree-visibility");
    button.type = "button";
    button.setAttribute("aria-label", "预览可见性：" + node.name);
    function update() {
      button.title = node.previewVisible ? "在预览中隐藏" : "在预览中显示";
      button.setAttribute("aria-pressed", node.previewVisible);
      row.classList.toggle("preview-hidden", !node.previewVisible);
      updateIcon(button, node.previewVisible ? "view" : "hidden");
    }
    button.addEventListener("click", event => {
      event.stopPropagation();
      node.previewVisible = !node.previewVisible;
      update();
      persist();
      redraw = true;
    });
    update();
    return button;
  }

  function focusTreeItem(item, moveFocus = true) {
    if (focusedTreeItem) focusedTreeItem.tabIndex = -1;
    focusedTreeItem = item;
    focusedTreeItem.tabIndex = 0;
    if (moveFocus) focusedTreeItem.focus();
  }

  function treeItem(node) {
    const item = element("div", "tree-node");
    const row = element("div", "tree-row");
    const icon = element("span");
    const branching = node.type === "group";
    const userGroup = branching && node !== scene.root && node !== rendering;
    const arrow = element("span", branching ? "tree-arrow" : "tree-indent");
    const iconName = branching ? node.id === scene.root.id ? "cube" : "folder" : node.type;
    icon.dataset.icon = iconName;
    updateIcon(icon, iconName);
    item.tabIndex = -1;
    item.dataset.nodeId = node.id;
    item.setAttribute("role", "treeitem");
    item.setAttribute("aria-label", node.name);
    item.append(row);
    row.append(arrow, icon, element("span", "tree-label", node.name));
    if (node !== scene.root && node !== cameraObject) bindTreeDrag(node, row);
    if (!branching && node !== cameraObject) row.append(visibilityButton(node, row));
    treeItems.set(node.id, item);
    if (branching) {
      const children = element("div", "tree-children");
      children.setAttribute("role", "group");
      children.append(...node.children.map(treeItem));
      item.append(children);
      if (node === rendering) addObjectControls(row);
      item.setAttribute("aria-expanded", "true");
      updateIcon(arrow, "chevron");
    }
    if (!branching || userGroup) item.setAttribute("aria-selected", "false");

    function activate(disclose = false) {
      if (branching && (!userGroup || disclose)) item.setAttribute("aria-expanded", item.getAttribute("aria-expanded") !== "true");
      else selectSceneObject(node);
    }

    row.addEventListener("click", event => {
      focusTreeItem(item);
      activate(arrow.contains(event.target));
    });
    item.addEventListener("keydown", event => {
      if (event.target !== item) return;
      const expanded = item.getAttribute("aria-expanded");
      const visible = [...tree.querySelectorAll("[role=treeitem]")]
        .filter(row => !row.parentElement.closest('[role=treeitem][aria-expanded="false"]'));
      const index = visible.indexOf(item);
      let target;
      switch (event.key) {
        case "Enter":
        case " ":
          activate();
          break;
        case "ArrowDown": target = visible[index + 1]; break;
        case "ArrowUp": target = visible[index - 1]; break;
        case "Home": target = visible[0]; break;
        case "End": target = visible.at(-1); break;
        case "ArrowRight":
          if (expanded === "false") item.setAttribute("aria-expanded", "true");
          else if (expanded === "true") target = item.querySelector("[role=treeitem]");
          break;
        case "ArrowLeft":
          if (expanded === "true") item.setAttribute("aria-expanded", "false");
          else target = item.parentElement.closest("[role=treeitem]");
          break;
        case "Delete":
          if (!userGroup && !Object.hasOwn(SkySceneDocument.objectTypes, node.type)) return;
          deleteObject(node);
          break;
        default: return;
      }
      event.preventDefault();
      if (target) focusTreeItem(target);
    });
    return item;
  }

  const viewport = $("#viewport");
  const canvas = $("#sky");
  const playerCanvas = $("#player-sky");
  const rotationCenter = $("#rotation-center");
  const axisView = $("#axis-view");
  const axisViews = {
    "+x": { yaw: 270, pitch: 0 }, "-x": { yaw: 90, pitch: 0 },
    "+y": { yaw: 0, pitch: -90 }, "-y": { yaw: 0, pitch: 90 },
    "+z": { yaw: 0, pitch: 0 }, "-z": { yaw: 180, pitch: 0 }
  };
  const playerHome = SkySceneDocument.cameraDefaults;
  const playerRanges = SkySceneDocument.cameraRanges;
  const wrapYaw = yaw => ((yaw % 360) + 360) % 360;
  let playerView = cameraObject.properties;
  let sceneView = framedScene({ yaw: wrapYaw(skyFacing() + 26), pitch: -22, fov: 48 });
  let showTerrain = true;
  let showSkybox = true;
  let showBounds = true;
  let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let redraw = true;
  let seconds = 0;
  let displayedSeconds = 0;
  let previousFrame;
  let lastPreviewDraw = -Infinity;
  let previewResizeTimer;
  const daylightSlider = $("#daylight-position");
  const daylightPlay = $("#daylight-play");
  const daylightTime = $("#daylight-time");
  const daylightPeriod = $("#daylight-period");
  let daylightTick = 18000;
  let daylight = SkyDaylight.sample(daylightTick);
  let daylightPlayback = null;
  const previews = new Map();
  const previewOff = location.hash === "#preview-off";
  const lightweightPreview = location.hash !== "#preview-standard";
  const previewFrameInterval = 1000 / (lightweightPreview ? 30 : 60);
  const previewMode = $("#preview-mode");
  previewMode.value = previewOff ? "#preview-off" : lightweightPreview ? "#preview-lite" : "#preview-standard";
  previewMode.addEventListener("change", () => {
    location.hash = previewMode.value;
    location.reload();
  });
  const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE"]);
  const pressedKeys = new Set();
  let fastMove = false;
  const sceneTools = SkySceneTools.create({
    viewport, canvas, onSelect: id => selectSceneObject(objects.get(id) ?? null),
    readPathIndex: () => pathIndex, readGroupFacing: () => groupGeometry(selectedObject).facing,
    ranges: { ...SkyScene.ranges, ...playerRanges, ...rangeHandles, rangeThickness: SkyRing.thicknessRange,
      pathYaw: SkyRange.fields.yaw, pathPitch: SkyRange.fields.pitch,
      groupYaw: SkyRange.fields.yaw, groupPitch: SkyRange.fields.pitch },
    read: readTransformField, beginEdit: beginHandleEdit, onPathKey: removePathPoint,
    redraw: () => { redraw = true; }
  });

  function framedScene(view) {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    return SkyScene.frameSceneView(view, aspect);
  }

  function updateCameraReadouts() {
    const directions = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
    function show(view, prefix) {
      const heading = Math.round(view.yaw) % 360;
      const direction = directions[Math.round(heading / 45) % 8] + " · " + String(heading).padStart(3, "0") + "°";
      $("#" + prefix + "heading").textContent = view.pitch === -90 ? "正俯视" : view.pitch === 90 ? "正仰视" : direction;
      $("#" + prefix + "fov").textContent = "FOV " + Math.round(view.fov) + "°";
    }
    show(sceneView, "");
    show(playerView, "player-");
    $("#camera-position").textContent = sceneView.position.map((value, i) => "XYZ"[i] + " " + Math.round(value)).join("   ");
    redraw = true;
  }

  function setSceneView(changes, axis = "") {
    const view = { ...sceneView, ...changes };
    view.yaw = wrapYaw(view.yaw);
    view.pitch = SkyScene.clamp(view.pitch, -90, 90);
    view.fov = SkyScene.clamp(view.fov, 24, 95);
    sceneView = view;
    if (axisView.value !== axis) axisView.value = axis;
    updateCameraReadouts();
  }

  function readPlayerField(key) {
    const [min, max, step] = playerRanges[key];
    return SkyScene.clamp(Math.round(playerView[key] / step) * step, min, max);
  }

  function setPlayerView(view) {
    playerView = SkySceneDocument.normalizeCamera(view);
    cameraObject.properties = playerView;
    persist();
    refreshSliders();
    updateCameraReadouts();
  }

  function resetSceneView() {
    setSceneView(framedScene({ yaw: wrapYaw(skyFacing() + 26), pitch: -22, fov: 48 }));
  }

  function resetPlayerView() {
    setPlayerView({ ...playerHome, yaw: skyFacing() });
  }

  function translateScene(x, y, z, distance, upAxis = [0, 1, 0]) {
    const { right, forward } = SkyScene.cameraAxes(sceneView);
    setSceneView({ position: sceneView.position.map((coordinate, i) =>
      SkyScene.clamp(coordinate + (x * right[i] + y * upAxis[i] + z * forward[i]) * distance, -1200, 1200)) });
  }

  function showPauseState() {
    const button = $("#pause");
    button.setAttribute("aria-pressed", paused);
    updateIcon(button.firstElementChild, paused ? "play" : "pause");
    button.title = paused ? "播放效果动画" : "暂停效果动画";
    button.setAttribute("aria-label", button.title);
    $("#live").classList.toggle("paused", paused);
    $("#live").lastChild.textContent = paused ? "效果暂停" : "效果实时";
  }

  function showDaylightPosition() {
    daylightSlider.value = daylightTick;
    const time = SkyDaylight.format(daylightTick);
    const label = daylight.period.label;
    if (daylightTime.textContent === time && daylightPeriod.textContent === label) return;
    daylightTime.textContent = time;
    daylightPeriod.textContent = label;
    daylightSlider.setAttribute("aria-valuetext", `${time} · ${label}`);
  }

  function setDaylightTick(tick) {
    if (tick === daylightTick) return;
    daylightTick = tick;
    daylight = SkyDaylight.sample(tick);
    showDaylightPosition();
    redraw = true;
  }

  function showDaylightPlayback() {
    updateIcon(daylightPlay.firstElementChild, daylightPlayback ? "pause" : "play");
    daylightPlay.title = daylightPlayback ? "暂停昼夜时间轴" : "播放昼夜时间轴";
    daylightPlay.setAttribute("aria-label", daylightPlay.title);
  }

  function seekDaylight(tick) {
    daylightPlayback = null;
    showDaylightPlayback();
    setDaylightTick(tick);
  }

  const periodTrack = SkyDaylight.periods.map(({ id, label, start, sample }, index) => {
    const color = `var(--daylight-${id})`;
    const button = element("button", "view-option", label);
    button.type = "button";
    button.title = `${label} · ${SkyDaylight.format(sample)}`;
    button.style.setProperty("--period-color", color);
    button.addEventListener("click", () => seekDaylight(sample));
    $("#daylight-periods").append(button);
    const end = SkyDaylight.periods[index + 1]?.start ?? SkyDaylight.ticksPerDay;
    return `${color} ${start * 100 / SkyDaylight.ticksPerDay}% ${end * 100 / SkyDaylight.ticksPerDay}%`;
  });
  daylightSlider.max = SkyDaylight.ticksPerDay;
  daylightSlider.style.setProperty("--daylight-track", `linear-gradient(90deg, ${periodTrack.join(", ")})`);
  const daylightScale = $("#daylight-scale");
  for (let division = 0; division <= 4; division++) {
    daylightScale.append(element("span", "", SkyDaylight.format(division * SkyDaylight.ticksPerDay / 4)));
  }
  showDaylightPosition();

  function advanceDaylight(now) {
    const elapsedTicks = Math.floor(Math.max(0, now - daylightPlayback.startedAt) * SkyDaylight.ticksPerSecond / 1000);
    setDaylightTick(SkyDaylight.wrap(daylightPlayback.tick + elapsedTicks));
  }

  daylightPlay.addEventListener("click", () => {
    const now = performance.now();
    if (daylightPlayback) {
      advanceDaylight(now);
      daylightPlayback = null;
    } else {
      setDaylightTick(SkyDaylight.wrap(daylightTick));
      daylightPlayback = { tick: daylightTick, startedAt: now };
    }
    showDaylightPlayback();
  });
  daylightSlider.addEventListener("input", () => seekDaylight(daylightSlider.valueAsNumber));

  function animate(now) {
    const elapsed = previousFrame === undefined ? 0 : Math.min((now - previousFrame) / 1000, 0.05);
    if (daylightPlayback) advanceDaylight(now);
    if (pressedKeys.size && elapsed) {
      const movement = (positive, negative) => Number(pressedKeys.has(positive)) - Number(pressedKeys.has(negative));
      const x = movement("KeyD", "KeyA");
      const y = movement("KeyE", "KeyQ");
      const z = movement("KeyW", "KeyS");
      const length = Math.hypot(x, y, z);
      if (length) translateScene(x, y, z, elapsed * (fastMove ? 128 : 40) / length);
    }
    const visiblePreviews = [...previews.values()].filter(preview => preview.visible && preview.renderer);
    const hasPreview = visiblePreviews.length > 0;
    const animated = hasPreview && !paused && layers.some(({ previewVisible, properties }) => properties.vanillaClouds ||
      (previewVisible && ((properties.aurora && properties.opacity > 0 && (properties.speed > 0 || SkyAuroraMotion.animated(properties)))
      || (properties.ring && properties.ringOpacity > 0 && properties.ringSpeed !== 0)
      || (properties.stars && properties.count > 0 && properties.brightness > 0 && properties.twinkle > 0))));
    if (animated && previousFrame !== undefined) {
      seconds += Math.min((now - previousFrame) / 1000, 0.1);
      redraw = true;
    }
    previousFrame = now;
    if (redraw && hasPreview && now - lastPreviewDraw >= previewFrameInterval - 1 &&
        visiblePreviews.every(preview => usePreview(preview, "ready"))) {
      const options = {
        playerView, showTerrain, showSkybox, showBounds, planetImages, sharedImages, skyReference,
        editPath: sceneTools.tool === "path" ? selectedObject.id : null,
        selection: selectedObject ? [...SkySceneDocument.objects(selectedObject)] : [],
        playerAspect: Math.max(1, playerCanvas.clientWidth) / Math.max(1, playerCanvas.clientHeight)
      };
      const frameTime = { animationSeconds: seconds, daylight };
      displayedSeconds = seconds;
      for (const preview of visiblePreviews) {
        const editing = preview.target === canvas;
        const frame = usePreview(preview, "draw", layers, editing ? sceneView : playerView, frameTime,
          { ...options, settledSize: preview.settledSize });
        if (editing) sceneTools.layout(frame);
      }
      redraw = false;
      lastPreviewDraw = now;
    }
    requestAnimationFrame(animate);
  }

  function usePreview(preview, method, ...args) {
    try {
      return preview.renderer[method](...args);
    } catch (error) {
      console.error("Sky preview failed", preview.target.id, error);
      showPreviewError(preview, "此视口绘制失败。可以切换预览模式重试，或继续在层级中编辑。");
      return null;
    }
  }

  function showPreviewError(preview, message) {
    preview.renderer = null;
    if (preview.target === canvas) sceneTools.layout(null);
    preview.error.textContent = message;
    preview.error.hidden = false;
  }

  function startPreview(preview) {
    if (preview.renderer !== undefined) return;
    try {
      preview.renderer = SkyScene.createRenderer(preview.target, { lightweight: lightweightPreview });
      preview.error.hidden = true;
    } catch (error) {
      console.error("Sky preview initialization failed", preview.target.id, error);
      showPreviewError(preview, "当前浏览器无法启用 WebGL 2 预览。仍可在层级中选择对象并编辑。");
    }
  }

  const resizeObserver = new ResizeObserver(() => {
    redraw = true;
    clearTimeout(previewResizeTimer);
    previewResizeTimer = setTimeout(() => {
      for (const [target, preview] of previews) {
        preview.settledSize = [target.clientWidth, target.clientHeight];
      }
      redraw = true;
    }, 120);
  });
  const visibilityObserver = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const preview = previews.get(target);
      preview.visible = isIntersecting;
      if (isIntersecting) startPreview(preview);
      else if (target === canvas) sceneTools.layout(null);
      redraw = true;
    }
  });

  function attachRenderer(target) {
    const error = target.parentElement.querySelector(".render-error");
    if (previewOff) {
      error.textContent = "已关闭 WebGL 预览。仍可在层级中编辑对象并导出 Forge 工程。";
      error.hidden = false;
      return;
    }
    const preview = { target, error, visible: false, renderer: undefined };
    previews.set(target, preview);
    resizeObserver.observe(target);
    visibilityObserver.observe(target);
    target.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      showPreviewError(preview, "正在等待浏览器恢复此视口。可以切换预览模式，或继续在层级中编辑。");
    });
    target.addEventListener("webglcontextrestored", () => {
      preview.renderer = undefined;
      if (preview.visible) startPreview(preview);
      redraw = true;
    });
  }

  function groupGeometry(selection) {
    const nodes = selection.type === "group" ? selection.children.filter(SkySceneTools.groupMovable) : [selection];
    const members = nodes.map(node => {
      const key = rangeKeys[node.type] ?? "auroraPath";
      const original = node.properties[key];
      const middle = key === "auroraPath" ? original[Math.floor(original.length / 2)] : original;
      const axis = SkyAuroraPath.direction(middle);
      return { node, key, original, axis, yaw: middle.yaw };
    });
    const sum = [0, 0, 0];
    for (const { axis } of members) axis.forEach((value, i) => { sum[i] += value; });
    const facing = SkyRange.angles(Math.hypot(...sum) < 1e-9 ? members[0].axis : sum, members[0].yaw);
    return { members, facing };
  }

  const angleField = key => key.endsWith("Yaw") ? "yaw" : "pitch";
  const signedAngle = value => value < -180 || value > 180 ? wrapYaw(value + 180) - 180 : value;

  function readTransformField(key) {
    const { type, properties } = selectedObject;
    if (type === "camera") return readPlayerField(key);
    if (key.startsWith("group")) return Number(groupGeometry(selectedObject).facing[angleField(key)].toFixed(2));
    if (key.startsWith("path")) return properties.auroraPath[pathIndex][angleField(key)];
    if (key === "rangeThickness") return SkyRing.thickness(properties.ringRange);
    if (key.startsWith("range")) return properties[rangeKeys[type]][rangeField(key)];
    return properties[key];
  }

  function beginGroupEdit(values) {
    const { members, facing } = groupGeometry(selectedObject);
    const from = SkyRange.frame({ ...facing, roll: 0 });
    for (const key of Object.keys(values)) values[key] = facing[angleField(key)];
    function apply(to) {
      for (const { node, key, original } of members) {
        let geometry = original;
        if (to) {
          geometry = key === "auroraPath" ? original.map(point =>
            ({ ...point, ...SkyRange.angles(SkyRange.rotate(SkyAuroraPath.direction(point), from, to), point.yaw) }))
            : SkyRange.reorient(original, from, to);
        }
        node.properties = { ...node.properties, [key]: geometry };
      }
      updateSettings();
    }
    return {
      values,
      write({ groupYaw = facing.yaw, groupPitch = facing.pitch }) {
        const pitch = SkyRange.clamp(groupPitch, -90, 90);
        apply(groupYaw === facing.yaw && pitch === facing.pitch ? null :
          SkyRange.frame({ yaw: groupYaw, pitch, roll: 0 }));
      },
      cancel: () => apply(null)
    };
  }

  function beginHandleEdit(keys) {
    const node = selectedObject;
    const { type, properties } = node;
    const originalPlayerView = playerView;
    const index = pathIndex;
    const [key] = keys;
    const values = Object.fromEntries(keys.map(field => [field, readTransformField(field)]));
    if (key.startsWith("group")) return beginGroupEdit(values);
    return {
      values,
      write(edits) {
        if (type === "camera") {
          setPlayerView({ ...playerView, ...edits });
        } else if (key.startsWith("path")) {
          const { pathYaw = values.pathYaw ?? properties.auroraPath[index].yaw,
            pathPitch = values.pathPitch ?? properties.auroraPath[index].pitch } = edits;
          movePathPoint(index, { yaw: signedAngle(pathYaw), pitch: pathPitch });
        } else if (key.startsWith("range")) {
          const range = properties[rangeKeys[type]];
          const next = Object.fromEntries(Object.entries(edits).map(([field, value]) => {
            const name = rangeField(field);
            return [name, ["yaw", "roll", "start"].includes(name) ? signedAngle(value) : value];
          }));
          if (type === "ring") changeRange(next, properties.ringSymmetric);
          else changeRange({ ...range, ...next });
        } else {
          const value = SkyScene.clamp(edits[key], ...SkyScene.ranges[key].slice(0, 2));
          if (value !== node.properties[key]) change(key, value);
        }
      },
      cancel() {
        if (type === "camera") setPlayerView(originalPlayerView);
        else if (key.startsWith("path")) editPath(properties.auroraPath, index);
        else if (key.startsWith("range")) changeRange(properties[rangeKeys[type]], properties.ringSymmetric);
        else if (node.properties[key] !== properties[key]) change(key, properties[key]);
      }
    };
  }

  function beginViewportTransform(x, y) {
    const point = sceneTools.pathDrag(x, y);
    if (point) {
      const { index, update } = point;
      const original = selectedObject.properties.auroraPath;
      pathIndex = index;
      refreshSliders();
      redraw = true;
      return {
        selectsPoint: true,
        move(nextX, nextY) {
          const angles = update(nextX, nextY);
          if (angles) movePathPoint(index, angles);
        },
        cancel: () => editPath(original, index)
      };
    }
    const movePlanet = sceneTools.planetDrag(x, y);
    if (!movePlanet) return null;
    const range = selectedObject.properties.planetRange;
    return {
      move(nextX, nextY) {
        const edits = movePlanet(nextX, nextY);
        if (edits) changeRange(Object.fromEntries(Object.entries(edits).map(([key, value]) => [key, Number(value.toFixed(2))])));
      },
      cancel: () => changeRange(range)
    };
  }

  function bindViewport(target, editing) {
    const readView = () => editing ? sceneView : playerView;
    const setView = editing ? setSceneView : changes => setPlayerView({ ...playerView, ...changes });
    function rotateView(yawDelta, pitchDelta) {
      const view = readView();
      const changes = editing && rotationCenter.value === "player"
        ? SkyScene.orbitAroundPlayer(view, yawDelta, pitchDelta)
        : { yaw: view.yaw + yawDelta, pitch: view.pitch + pitchDelta };
      setView(changes);
    }
    let drag;
    target.addEventListener("pointerdown", event => {
      if (!event.isPrimary || (event.button !== 0 && (!editing || ![1, 2].includes(event.button)))) return;
      event.preventDefault();
      const transform = editing && event.button === 0 && !event.shiftKey
        ? beginViewportTransform(event.clientX, event.clientY) : null;
      drag = {
        id: event.pointerId, x: event.clientX, y: event.clientY, pan: event.button === 1,
        click: editing && event.button === 0 && !event.shiftKey && !transform?.selectsPoint,
        transform, object: transform && selectedObject
      };
      target.setPointerCapture(event.pointerId);
      target.focus({ preventScroll: true });
    });
    target.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId) return;
      const view = readView();
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!dx && !dy) return;
      if (drag.transform) {
        if (selectedObject === drag.object) drag.transform.move(event.clientX, event.clientY);
        drag.click = false;
        return;
      }
      if (drag.click && Math.hypot(dx, dy) < 5) return;
      drag.click = false;
      const height = Math.max(1, target.clientHeight);
      if (editing && (drag.pan || event.shiftKey)) {
        const { up } = SkyScene.cameraAxes(sceneView);
        const distance = Math.max(18, Math.hypot(...sceneView.position));
        const scale = 2 * distance * Math.tan(view.fov * Math.PI / 360) / height;
        translateScene(-dx, dy, 0, scale, up);
      } else {
        const direction = editing && rotationCenter.value === "player" ? -1 : 1;
        const sensitivity = direction * view.fov / height;
        rotateView(-dx * sensitivity, dy * sensitivity);
      }
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    target.addEventListener("pointercancel", event => {
      if (drag?.id === event.pointerId && drag.object === selectedObject) drag.transform?.cancel();
    });
    target.addEventListener("pointerup", event => {
      if (drag?.id === event.pointerId && drag.click &&
          Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) {
        sceneTools.pick(event.clientX, event.clientY);
      }
    });
    target.addEventListener("lostpointercapture", () => { drag = null; });
    target.addEventListener("wheel", event => {
      event.preventDefault();
      if (editing) {
        const delta = event.deltaY * (event.deltaMode === 0 ? 1 : event.deltaMode === 1 ? 16 : target.clientHeight);
        const scale = SkyScene.clamp(Math.hypot(...sceneView.position) * 0.0008, 0.025, 0.55);
        translateScene(0, 0, 1, -SkyScene.clamp(delta, -160, 160) * scale);
      } else {
        setView({ fov: playerView.fov + Math.sign(event.deltaY) * 3.5 });
      }
    }, { passive: false });
    target.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Home") {
        event.preventDefault();
        if (editing) resetSceneView();
        else resetPlayerView();
        return;
      }
      if (editing && (event.code === "KeyF" || event.key.toLowerCase() === "f")) {
        event.preventDefault();
        setSceneView(framedScene(sceneView));
        return;
      }
      if (editing && event.key === "Delete" && sceneTools.tool === "path") {
        event.preventDefault();
        if (!drag?.transform) removePathPoint();
        return;
      }
      if (editing && event.key === "Delete" && (selectedObject?.type === "group" ||
          Object.hasOwn(SkySceneDocument.objectTypes, selectedObject?.type))) {
        event.preventDefault();
        deleteObject(selectedObject);
        target.focus({ preventScroll: true });
        return;
      }
      if (editing && event.key === "Escape" && selectedObject) {
        if (drag?.transform && selectedObject === drag.object) {
          drag.transform.cancel();
          target.releasePointerCapture(drag.id);
          drag = null;
          return;
        }
        if (sceneTools.tool === "path") {
          sceneTools.setTool("select");
          return;
        }
        selectSceneObject(null);
      }
      const movement = movementKeys.has(event.code) ? event.code : "Key" + event.key.toUpperCase();
      if (editing && movementKeys.has(movement)) {
        event.preventDefault();
        fastMove = event.shiftKey;
        pressedKeys.add(movement);
        return;
      }
      const step = event.shiftKey ? 12 : 4;
      const turns = {
        ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step]
      };
      if (Object.hasOwn(turns, event.key)) {
        event.preventDefault();
        rotateView(...turns[event.key]);
        return;
      }
      const zoom = { "+": -step, "=": -step, "-": step };
      if (!Object.hasOwn(zoom, event.key)) return;
      event.preventDefault();
      setView({ fov: readView().fov + zoom[event.key] });
    });
  }

  bindViewport(canvas, true);
  bindViewport(playerCanvas, false);
  for (const node of layers) {
    if (node.type === "planet") void loadPlanetImage(node);
  }
  syncSharedImages();
  canvas.addEventListener("contextmenu", event => event.preventDefault());
  canvas.addEventListener("keyup", event => {
    pressedKeys.delete(event.code);
    pressedKeys.delete("Key" + event.key.toUpperCase());
    fastMove = event.shiftKey;
  });
  function stopMoving() {
    pressedKeys.clear();
    fastMove = false;
  }
  canvas.addEventListener("blur", stopMoving);
  window.addEventListener("blur", stopMoving);

  $("#skybox").addEventListener("click", event => {
    showSkybox = !showSkybox;
    event.currentTarget.setAttribute("aria-pressed", showSkybox);
    redraw = true;
  });
  $("#bounds").addEventListener("click", event => {
    showBounds = !showBounds;
    event.currentTarget.setAttribute("aria-pressed", showBounds);
    redraw = true;
  });
  $("#terrain").addEventListener("click", event => {
    showTerrain = !showTerrain;
    event.currentTarget.setAttribute("aria-pressed", showTerrain);
    redraw = true;
  });
  $("#pause").addEventListener("click", () => {
    paused = !paused;
    // A GPU fence may still be holding back a pending animation frame.
    if (paused) seconds = displayedSeconds;
    showPauseState();
  });
  axisView.addEventListener("change", () => {
    const axis = axisView.value;
    const direction = axisViews[axis];
    if (direction) setSceneView(framedScene({ ...sceneView, ...direction }), axis);
  });
  $("#home-view").addEventListener("click", resetSceneView);
  $("#home-player").addEventListener("click", resetPlayerView);
  $("#reset").addEventListener("click", () => {
    resetPresetSettings();
    resetPlayerView();
    resetSceneView();
    rotationCenter.value = "player";
    seconds = displayedSeconds = 0;
    showTerrain = true;
    $("#terrain").setAttribute("aria-pressed", "true");
    selectSceneObject(null);
  });

  const fullscreenButtons = [...document.querySelectorAll("[data-fullscreen]")];
  function fullscreenState() {
    for (const button of fullscreenButtons) {
      const pane = button.closest("[data-pane]");
      const active = document.fullscreenElement === pane || pane.classList.contains("expanded");
      updateIcon(button.firstElementChild, active ? "shrink" : "expand");
      button.title = active ? "退出全屏" : "全屏预览";
      button.setAttribute("aria-label", button.title);
    }
  }
  for (const button of fullscreenButtons) {
    const pane = button.closest("[data-pane]");
    button.addEventListener("click", async () => {
      if (document.fullscreenElement === pane) {
        await document.exitFullscreen();
      } else if (pane.classList.contains("expanded")) {
        pane.classList.remove("expanded");
      } else {
        try {
          await pane.requestFullscreen();
        } catch {
          pane.classList.add("expanded");
        }
      }
      fullscreenState();
    });
  }
  document.addEventListener("fullscreenchange", fullscreenState);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("#ring-editor").open) {
      document.querySelector(".viewport.expanded")?.classList.remove("expanded");
      fullscreenState();
    }
  });

  const dialog = $("#export");
  const fields = {
    packageName: $("#package-name"), className: $("#class-name"),
    modId: $("#mod-id"), effectsPath: $("#effects-path")
  };
  const replacementFields = {
    replaceSky: $("#replace-sky"),
    replaceSun: $("#replace-sun"), replaceMoon: $("#replace-moon"), replaceClouds: $("#replace-clouds")
  };
  const status = $("#export-status");
  const filePicker = $("#project-files");
  const preview = $("#file-preview");
  const texturePreview = $("#texture-preview");
  const saveProject = $("#save-project");
  const copyFile = $("#copy-file");
  const copyMarkdown = $("#copy-markdown");
  let project = null;
  let previewUrl;

  function previewFile() {
    const source = project?.files[filePicker.value];
    const isText = typeof source === "string";
    $("#file-content").textContent = isText ? source : "";
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = source instanceof Uint8Array ? URL.createObjectURL(new Blob([source], { type: "image/png" })) : null;
    texturePreview.hidden = !source || isText;
    if (texturePreview.hidden) texturePreview.removeAttribute("src");
    else texturePreview.src = previewUrl;
    copyFile.disabled = copyMarkdown.disabled = !isText;
    preview.scrollTop = 0;
    preview.scrollLeft = 0;
    status.textContent = "";
  }

  function updateExport() {
    const config = Object.fromEntries(Object.entries(fields).map(([key, input]) => [key, input.value.trim()]));
    const errors = SkyExport.validate(config);
    const messages = Object.values(errors);
    for (const [key, input] of Object.entries(fields)) {
      input.setAttribute("aria-invalid", Boolean(errors[key]));
      if (errors[key]) input.setAttribute("aria-describedby", "export-error");
      else input.removeAttribute("aria-describedby");
    }
    const error = $("#export-error");
    error.hidden = !messages.length;
    error.textContent = messages.join(" ");
    filePicker.disabled = saveProject.disabled = Boolean(messages.length);
    project = messages.length ? null : SkyExport.generate(layers, { ...config, ...exportReplacements });
    const previous = filePicker.value;
    const paths = Object.keys(project?.files ?? {});
    filePicker.replaceChildren(...paths.map(path => {
      const label = path.startsWith("src/main/java/") ? path.split("/").at(-1)
        : path.replace(/^src\/main\/resources\//, "");
      return new Option(label, path);
    }));
    if (paths.includes(previous)) filePicker.value = previous;
    previewFile();
    $("#effects-json").textContent = project ? '"effects": "' + project.effectsId + '"' : "";
    if (project) exportIdentity = config;
    return persist();
  }
  function showExportSettings() {
    for (const [key, input] of Object.entries(fields)) input.value = exportIdentity[key];
    for (const [key, input] of Object.entries(replacementFields)) input.checked = exportReplacements[key];
  }
  showExportSettings();
  Object.values(fields).forEach(input => {
    input.addEventListener("input", updateExport);
  });
  Object.entries(replacementFields).forEach(([key, input]) => {
    input.addEventListener("change", () => {
      exportReplacements[key] = input.checked;
      updateExport();
    });
  });
  $("#export-fields").addEventListener("submit", event => event.preventDefault());
  filePicker.addEventListener("change", previewFile);
  $("#open-export").addEventListener("click", () => {
    updateExport();
    dialog.showModal();
  });
  $("#close-export").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    texturePreview.removeAttribute("src");
  });

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const previous = document.activeElement;
      const field = element("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      dialog.append(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      previous?.focus();
      if (!copied) {
        status.textContent = "复制失败，可选择代码手动复制。";
        return;
      }
    }
    status.textContent = "已复制到剪贴板";
  }
  copyFile.addEventListener("click", () => copy(project.files[filePicker.value]));
  copyMarkdown.addEventListener("click", () => {
    const path = filePicker.value;
    const source = project.files[path];
    const longestFence = Math.max(2, ...Array.from(source.matchAll(/`+/g), match => match[0].length));
    const fence = "`".repeat(longestFence + 1);
    const suffix = path.split(".").at(-1);
    const language = { mcmeta: "json", gradle: "groovy", vsh: "glsl", fsh: "glsl", md: "markdown" }[suffix] ?? suffix;
    void copy(fence + language + "\n" + source + fence + "\n");
  });
  function downloadFile(blob, filename, container = document.body) {
    const url = URL.createObjectURL(blob);
    const link = element("a");
    link.href = url;
    link.download = filename;
    container.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  saveProject.addEventListener("click", () => {
    const filename = project.projectName + ".zip";
    downloadFile(SkyZip.create(project.projectName, project.files), filename, dialog);
    status.textContent = "已开始下载 " + filename;
  });

  function applyProject(data, { planets, shared }) {
    for (const node of layers) {
      textureRequests.delete(node);
      if (node.type !== "planet") continue;
      textureLoads.delete(node);
      if (!inlinePlanetTextures) obsoleteTextureIds.add(node.id);
    }
    inlinePlanetTextures = true;
    embeddedTextures.clear();
    planetImages = planets;
    sharedImages = shared;
    scene = data.scene;
    [rendering, cameraObject] = scene.root.children;
    playerView = cameraObject.properties;
    exportIdentity = data.identity;
    exportReplacements = data.replacements;
    showExportSettings();

    stopMoving();
    draggedNode = null;
    clearDrop();
    treeItems.clear();
    sceneTools.layout(null);
    refreshHierarchy(null, false);
    resetSceneView();
    return dialog.open ? updateExport() : persist();
  }

  const projectInput = $("#project-input");
  const openProject = $("#open-project");
  const projectStatus = $("#project-status");
  function showProjectStatus(message, failed = false) {
    projectStatus.toggleAttribute("data-error", failed);
    projectStatus.textContent = message;
  }
  $("#download-project-file").addEventListener("click", () => {
    const source = SkyProjectFile.serialize(scene, exportIdentity, exportReplacements);
    downloadFile(new Blob([source], { type: "application/json" }), SkyProjectFile.filename);
    showProjectStatus("已开始下载 " + SkyProjectFile.filename);
  });
  openProject.addEventListener("click", () => projectInput.click());
  projectInput.addEventListener("change", async () => {
    const [file] = projectInput.files;
    projectInput.value = "";
    if (!file || openProject.disabled) return;
    openProject.disabled = true;
    showProjectStatus("正在打开 " + file.name + "…");
    let data;
    let images;
    try {
      const source = await file.text().catch(() => { throw new Error("无法读取工程文件。"); });
      data = SkyProjectFile.parse(source);
      const objects = [...SkySceneDocument.objects(data.scene.root)];
      const [planets, shared] = await Promise.all([
        Promise.all(objects.filter(node => node.properties?.planetTexture).map(async node => {
          const image = await decodeTexture(node.properties.planetTexture).catch(() => {
            throw new Error("无法读取行星贴图：" + node.name);
          });
          return [node.id, image];
        })),
        Promise.all([...sharedTextures(objects)].map(async texture => {
          const image = await decodeTexture(texture).catch(() => { throw new Error("无法读取星星或星环贴图。"); });
          return [texture, { image }];
        }))
      ]);
      images = { planets: new Map(planets), shared: new Map(shared) };
    } catch (error) {
      showProjectStatus("打开工程失败。" + error.message, true);
      return;
    } finally {
      openProject.disabled = false;
    }
    const saved = applyProject(data, images);
    showProjectStatus("已打开 " + file.name + (saved ? "" : "。浏览器无法自动保存，刷新前请保存工程。"), !saved);
  });

  refreshHierarchy(null, false);
  const workspace = SkyWorkspace.create($(".workspace"), workspaceLayout, layout => {
    workspaceLayout = layout;
    persist();
  });
  $("#reset-layout").addEventListener("click", () => workspace.reset());
  // Frame the scene after applying the saved panel sizes.
  resetSceneView();
  showPauseState();
  sceneTools.select(null);
  persist();
  attachRenderer(canvas);
  attachRenderer(playerCanvas);
  const cachedVanillaTextures = readStorage(vanillaAssetKey);
  if (cachedVanillaTextures) void loadVanillaAssets(() => cachedVanillaTextures, {
    failed: "上次保存的材质无法读取，请重新下载或从文件导入。",
    save: false
  });
  requestAnimationFrame(animate);
})();
