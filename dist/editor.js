(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);
  const icons = {
    brand: '<path d="M12 2v5m0 10v5M2 12h5m10 0h5M12 7l1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5L12 7Z"/><path d="M4 4h2M5 3v2m13 15h2m-1-1v2"/>',
    reset: '<path d="M3 12a9 9 0 1 1 2.6 6.4M3 12V5m0 7h7"/>',
    code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/>',
    view: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    cube: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10"/>',
    camera: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>',
    bounds: '<path d="M8 3H3v5m13-5h5v5m0 8v5h-5m-8 0H3v-5"/>',
    terrain: '<path d="m2 18 6-9 4 6 3-4 7 7H2Z"/><path d="M17 6h.01"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    home: '<circle cx="12" cy="12" r="6"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
    expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    shrink: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5m-16 0h5v5"/>',
    sliders: '<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11M10 4v4m9 2v4m-9 2v4"/>',
    aurora: '<path d="M2 14c3 0 3-6 6-6s3 8 6 8 3-5 8-5M3 19c4 0 4-5 6-5m6 6c3 0 4-3 6-3"/>',
    stars: '<path d="m11 3 1.7 5.3L18 10l-5.3 1.7L11 17l-1.7-5.3L4 10l5.3-1.7L11 3Zm7 12v6m-3-3h6"/>',
    sky: '<path d="M7 17H5a3 3 0 0 1 0-6 5 5 0 0 1 9.5-1.8A4 4 0 1 1 17 17H7Z"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'
  };
  function updateIcon(element, name) {
    element.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
  }
  document.querySelectorAll("[data-icon]").forEach(element => updateIcon(element, element.dataset.icon));

  const storageKey = "minecraft-sky-workshop/v1";
  const storageStatus = $("footer > span:first-child");
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    stored = null;
  }
  let settings = SkyScene.normalize(stored?.settings);
  let exportIdentity = Object.fromEntries(Object.entries(SkyExport.identity).map(([key, initial]) =>
    [key, typeof stored?.identity?.[key] === "string" ? stored.identity[key] : initial]));
  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ settings, identity: exportIdentity }));
    } catch {
      storageStatus.textContent = "浏览器无法保存本次设置";
    }
  }

  const percent = value => Math.round(value * 100) + "%";
  const degrees = value => value + "°";
  const decimal = value => value.toFixed(2);
  const groups = {
    aurora: {
      title: "极光帷幕", enable: "aurora",
      sections: [
        { title: "数量与强度", open: true, sliders: [
          ["auroraCount", "极光组数"], ["ribbons", "每组帷幕数"], ["opacity", "强度", percent]
        ] },
        { title: "边缘与纹理", open: true, sliders: [
          ["lowerSoftness", "下缘模糊度", percent], ["upperSoftness", "上缘模糊度", percent],
          ["streakDensity", "光栅密度", value => value ? String(value) : "关闭"],
          ["gapDensity", "竖向空隙密度"], ["gapDepth", "空隙深度", percent]
        ] },
        { title: "位置与流动", open: false, sliders: [
          ["azimuth", "首组方位", degrees], ["span", "水平跨度", degrees],
          ["altitude", "基底高度", degrees], ["height", "帷幕高度", degrees],
          ["wave", "波动幅度", decimal], ["speed", "流动速度", decimal]
        ] }
      ]
    },
    stars: {
      title: "星星渲染", enable: "stars",
      colors: [["starColor", "星光颜色"]],
      sliders: [["count", "星星数量"], ["brightness", "亮度", percent], ["size", "角半径", degrees], ["twinkle", "闪烁强度", percent]]
    },
    sky: {
      title: "天空渐变",
      colors: [["zenith", "天顶颜色"], ["horizon", "地平线颜色"], ["nadir", "天底颜色"]],
      sliders: [],
      help: "这三种颜色构成天空罩的球面渐变。玩家视角中的参照山脊仅供预览。"
    }
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const presetButtons = SkyScene.presets.map(({ name, settings: preset }) => {
    const button = element("button", "preset");
    button.type = "button";
    const swatch = element("span", "preset-swatch");
    swatch.style.backgroundImage = SkyScene.gradientCss(preset.gradient);
    button.append(swatch, element("span", "", name));
    button.addEventListener("click", () => {
      setSettings(preset);
      selectTab("aurora", false);
      playerView = { ...playerHome, yaw: wrapYaw(preset.azimuth) };
      updateCameraReadout();
    });
    $("#presets").append(button);
    return button;
  });
  const presetSignatures = SkyScene.presets.map(({ settings: preset }) => JSON.stringify(SkyScene.normalize(preset)));
  function markPresets() {
    const signature = JSON.stringify(settings);
    presetButtons.forEach((button, index) => button.setAttribute("aria-pressed", signature === presetSignatures[index]));
  }

  const panel = $("#settings-content");
  const tabs = [...document.querySelectorAll("[data-tab]")];
  let activeTab = "aurora";

  function setSettings(newSettings) {
    settings = SkyScene.normalize(newSettings);
    persist();
    markPresets();
    updateGuideLabel();
    redraw = true;
  }

  function change(key, value) {
    setSettings({ ...settings, [key]: value });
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

  function slider([key, label, format = String]) {
    const wrapper = element("label", "slider");
    const input = element("input");
    const output = element("output");
    const [min, max, step] = SkyScene.ranges[key];
    input.type = "range";
    input.setAttribute("aria-label", label);
    input.min = min;
    input.max = max;
    input.step = step;
    input.value = settings[key];
    output.setAttribute("aria-hidden", "true");
    function showValue() {
      const value = settings[key];
      const text = format(value);
      output.value = text;
      input.setAttribute("aria-valuetext", text);
      input.style.setProperty("--fill", ((value - min) / (max - min) * 100) + "%");
    }
    showValue();
    input.addEventListener("input", () => {
      change(key, Number(input.value));
      showValue();
    });
    wrapper.append(element("span", "", label), output, input);
    return wrapper;
  }

  function gradientEditor() {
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
      change("gradient", settings.gradient.map((entry, i) => i === index ? { ...entry, ...edits } : entry));
      bar.style.backgroundImage = SkyScene.gradientCss(settings.gradient);
    }

    function drawStops() {
      bar.style.backgroundImage = SkyScene.gradientCss(settings.gradient);
      add.disabled = settings.gradient.length >= SkyScene.maxStops;
      const positions = [];
      function updateLimits() {
        positions.forEach(({ input, index }) => {
          input.min = settings.gradient[index - 1].at + 1;
          input.max = settings.gradient[index + 1].at - 1;
        });
      }
      list.replaceChildren(...settings.gradient.map(({ at, color }, index, stops) => {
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
          const value = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : settings.gradient[index].at;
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
          change("gradient", settings.gradient.filter((_, i) => i !== index));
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
      const stops = settings.gradient;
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
      const index = settings.gradient.findIndex(entry => entry.at === at);
      list.children[index].querySelector('input[type="number"]').focus();
    });
    drawStops();
    return editor;
  }

  function drawControls() {
    const group = groups[activeTab];
    const title = element("div", "group-title");
    title.append(element("h3", "", group.title));
    if (group.enable) {
      const toggle = element("button", "switch");
      toggle.type = "button";
      toggle.setAttribute("role", "switch");
      toggle.setAttribute("aria-label", "启用" + group.title);
      toggle.setAttribute("aria-checked", settings[group.enable]);
      toggle.addEventListener("click", () => {
        change(group.enable, !settings[group.enable]);
        toggle.setAttribute("aria-checked", settings[group.enable]);
      });
      title.append(toggle);
    }

    const controls = element("div", "controls");
    if (activeTab === "aurora") {
      controls.append(gradientEditor());
      for (const section of group.sections) {
        const details = element("details", "control-section");
        const fields = element("div", "controls section-fields");
        details.open = section.open;
        fields.append(...section.sliders.map(slider));
        details.append(element("summary", "", section.title), fields);
        controls.append(details);
      }
    } else {
      const colors = element("div", "colors");
      colors.append(...group.colors.map(([key, label]) => colorControl(label, settings[key], value => change(key, value))));
      controls.append(colors, ...group.sliders.map(slider));
    }

    if (activeTab === "stars") {
      const wrapper = element("label", "number-field");
      const input = element("input");
      const [min, max, step] = SkyScene.ranges.seed;
      input.type = "number";
      input.min = min;
      input.max = max;
      input.step = step;
      input.value = settings.seed;
      input.addEventListener("input", () => {
        if (Number.isFinite(input.valueAsNumber)) change("seed", input.valueAsNumber);
      });
      input.addEventListener("change", () => { input.value = settings.seed; });
      wrapper.append("星图种子", input);
      controls.append(wrapper);
    }
    if (group.help) controls.append(element("p", "help", group.help));
    panel.replaceChildren(title, controls);
  }

  function selectTab(name, focus) {
    activeTab = name;
    updateGuideLabel();
    redraw = true;
    for (const tab of tabs) {
      const selected = tab.dataset.tab === name;
      tab.setAttribute("aria-selected", selected);
      tab.tabIndex = selected ? 0 : -1;
      if (selected) {
        panel.setAttribute("aria-labelledby", tab.id);
        if (focus) tab.focus();
      }
    }
    drawControls();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab.dataset.tab, false));
    tab.addEventListener("keydown", event => {
      const keys = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
      if (!Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      selectTab(tabs[(keys[event.key] + tabs.length) % tabs.length].dataset.tab, true);
    });
  });

  const viewport = $("#viewport");
  const canvas = $("#sky");
  const modeButtons = [...document.querySelectorAll("[data-view]")];
  const headingReadout = $("#heading");
  const fovReadout = $("#fov");
  const positionReadout = $("#camera-position");
  const marker = $("#player-marker");
  const guideLabel = $("#guide-label");
  const guideLabels = { aurora: "极光范围", stars: "星空下缘", sky: "天空罩范围" };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const playerHome = { yaw: 0, pitch: 17, fov: 52 };
  const wrapYaw = yaw => ((yaw % 360) + 360) % 360;
  let playerView = { ...playerHome, yaw: wrapYaw(settings.azimuth) };
  let sceneView = framedScene({ yaw: wrapYaw(settings.azimuth + 26), pitch: -22, fov: 48 });
  let mode = "scene";
  let showTerrain = true;
  let showSkybox = true;
  let showBounds = true;
  let paused = reducedMotion.matches;
  let redraw = true;
  let seconds = 0;
  let previousFrame;
  let render;
  let frameId;
  const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE"]);
  const pressedKeys = new Set();
  let fastMove = false;

  function framedScene(view) {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const corner = Math.atan(Math.tan(view.fov * Math.PI / 360) * SkyScene.clamp(aspect, 0.25, 1) * 0.83);
    const distance = SkyScene.radius / Math.sin(corner);
    return { ...view, position: SkyScene.cameraAxes(view).forward.map(axis => -axis * distance) };
  }

  function activeView() {
    return mode === "scene" ? sceneView : playerView;
  }

  function updateCameraReadout() {
    const view = activeView();
    const directions = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
    const heading = Math.round(view.yaw) % 360;
    headingReadout.textContent = directions[Math.round(heading / 45) % 8] + " · " + String(heading).padStart(3, "0") + "°";
    fovReadout.textContent = "FOV " + Math.round(view.fov) + "°";
    if (mode === "scene") {
      positionReadout.textContent = view.position.map((value, i) => "XYZ"[i] + " " + Math.round(value)).join("   ");
    }
    redraw = true;
  }

  function setView(changes) {
    const view = { ...activeView(), ...changes };
    view.yaw = wrapYaw(view.yaw);
    view.pitch = SkyScene.clamp(view.pitch, -89, 89);
    view.fov = SkyScene.clamp(view.fov, 24, 95);
    if (mode === "scene") sceneView = view;
    else playerView = view;
    updateCameraReadout();
  }

  function resetView() {
    if (mode === "scene") setView(framedScene({ yaw: wrapYaw(settings.azimuth + 26), pitch: -22, fov: 48 }));
    else setView({ ...playerHome, yaw: settings.azimuth });
  }

  function setMode(next) {
    mode = next;
    pressedKeys.clear();
    fastMove = false;
    const scene = mode === "scene";
    modeButtons.forEach(button => button.setAttribute("aria-pressed", button.dataset.view === mode));
    $("#scene-options").hidden = !scene;
    $("#terrain").hidden = scene;
    positionReadout.hidden = !scene;
    marker.hidden = true;
    $("#preview-help").textContent = scene
      ? "拖动转向 · 中键平移 · WASD / QE 移动 · 滚轮推进 · F 聚焦"
      : "拖动或方向键转向 · 滚轮缩放 · Home 重置朝向";
    updateGuideLabel();
    updateCameraReadout();
  }

  function translateScene(x, y, z, distance, upAxis = [0, 1, 0]) {
    const { right, forward } = SkyScene.cameraAxes(sceneView);
    setView({ position: sceneView.position.map((coordinate, i) =>
      SkyScene.clamp(coordinate + (x * right[i] + y * upAxis[i] + z * forward[i]) * distance, -1200, 1200)) });
  }

  function updatePlayerMarker(point) {
    marker.hidden = !point || point.x < 0.05 || point.x > 0.95 || point.y < 0.08 || point.y > 0.95;
    if (marker.hidden) return;
    marker.style.left = point.x * 100 + "%";
    marker.style.top = point.y * 100 + "%";
  }

  function updateGuideLabel() {
    const guides = {
      aurora: settings.aurora && settings.opacity > 0,
      stars: settings.stars && settings.count > 0 && settings.brightness > 0,
      sky: true
    };
    guideLabel.hidden = !showBounds || !guides[activeTab];
    guideLabel.dataset.layer = activeTab;
    guideLabel.textContent = guideLabels[activeTab];
  }
  function showPauseState() {
    const button = $("#pause");
    button.setAttribute("aria-pressed", paused);
    updateIcon(button.firstElementChild, paused ? "play" : "pause");
    button.title = paused ? "播放动画" : "暂停动画";
    button.setAttribute("aria-label", button.title);
    $("#live").classList.toggle("paused", paused);
    $("#live").lastChild.textContent = paused ? "已暂停" : "实时";
  }
  function animate(now) {
    const elapsed = previousFrame === undefined ? 0 : Math.min((now - previousFrame) / 1000, 0.05);
    if (mode === "scene" && pressedKeys.size && elapsed) {
      const movement = (positive, negative) => Number(pressedKeys.has(positive)) - Number(pressedKeys.has(negative));
      const x = movement("KeyD", "KeyA");
      const y = movement("KeyE", "KeyQ");
      const z = movement("KeyW", "KeyS");
      const length = Math.hypot(x, y, z);
      if (length) translateScene(x, y, z, elapsed * (fastMove ? 128 : 40) / length);
    }
    const animated = (settings.aurora && settings.opacity > 0 && settings.speed > 0)
      || (settings.stars && settings.count > 0 && settings.brightness > 0 && settings.twinkle > 0);
    if (!paused && animated && previousFrame !== undefined) {
      seconds += Math.min((now - previousFrame) / 1000, 0.1);
      redraw = true;
    }
    previousFrame = now;
    if (redraw) {
      const point = render(settings, activeView(), seconds, { playerView, showTerrain, showSkybox, showBounds, layer: activeTab });
      updatePlayerMarker(point);
      redraw = false;
    }
    frameId = requestAnimationFrame(animate);
  }
  function startRenderer() {
    try {
      render = SkyScene.createRenderer(canvas);
      $("#render-error").hidden = true;
      redraw = true;
      frameId = requestAnimationFrame(animate);
    } catch {
      $("#render-error").textContent = "当前浏览器无法启用 WebGL 2 预览。仍可调整参数并导出 Java。";
      $("#render-error").hidden = false;
    }
  }

  new ResizeObserver(() => { redraw = true; }).observe(canvas);
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    cancelAnimationFrame(frameId);
    $("#render-error").textContent = "预览暂时中断，正在等待浏览器恢复。";
    $("#render-error").hidden = false;
  });
  canvas.addEventListener("webglcontextrestored", startRenderer);

  let drag;
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || (event.button !== 0 && (mode !== "scene" || ![1, 2].includes(event.button)))) return;
    event.preventDefault();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, pan: event.button === 1 };
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const view = activeView();
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const height = Math.max(1, canvas.clientHeight);
    if (mode === "scene" && (drag.pan || event.shiftKey)) {
      const { up } = SkyScene.cameraAxes(sceneView);
      const distance = Math.max(18, Math.hypot(...sceneView.position));
      const scale = 2 * distance * Math.tan(sceneView.fov * Math.PI / 360) / height;
      translateScene(-dx, dy, 0, scale, up);
    } else {
      const sensitivity = view.fov / height;
      setView({ yaw: view.yaw - dx * sensitivity, pitch: view.pitch + dy * sensitivity });
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; });
  canvas.addEventListener("contextmenu", event => { if (mode === "scene") event.preventDefault(); });
  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    if (mode === "scene") {
      const delta = event.deltaY * (event.deltaMode === 0 ? 1 : event.deltaMode === 1 ? 16 : canvas.clientHeight);
      const scale = SkyScene.clamp(Math.hypot(...sceneView.position) * 0.0008, 0.025, 0.55);
      translateScene(0, 0, 1, -SkyScene.clamp(delta, -160, 160) * scale);
    } else {
      setView({ fov: playerView.fov + Math.sign(event.deltaY) * 3.5 });
    }
  }, { passive: false });
  canvas.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Home" || (mode === "scene" && event.code === "KeyF")) {
      event.preventDefault();
      if (event.key === "Home") resetView();
      else setView(framedScene(sceneView));
      return;
    }
    fastMove = event.shiftKey;
    if (mode === "scene" && movementKeys.has(event.code)) {
      event.preventDefault();
      pressedKeys.add(event.code);
      return;
    }
    const view = activeView();
    const step = event.shiftKey ? 12 : 4;
    const changes = {
      ArrowLeft: { yaw: view.yaw - step }, ArrowRight: { yaw: view.yaw + step },
      ArrowUp: { pitch: view.pitch + step }, ArrowDown: { pitch: view.pitch - step },
      "+": { fov: view.fov - step }, "=": { fov: view.fov - step }, "-": { fov: view.fov + step }
    };
    if (!Object.hasOwn(changes, event.key)) return;
    event.preventDefault();
    setView(changes[event.key]);
  });
  canvas.addEventListener("keyup", event => {
    pressedKeys.delete(event.code);
    fastMove = event.shiftKey;
  });
  canvas.addEventListener("blur", () => { pressedKeys.clear(); fastMove = false; });
  window.addEventListener("blur", () => { pressedKeys.clear(); fastMove = false; });

  modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.view)));
  $("#skybox").addEventListener("click", event => {
    showSkybox = !showSkybox;
    event.currentTarget.setAttribute("aria-pressed", showSkybox);
    redraw = true;
  });
  $("#bounds").addEventListener("click", event => {
    showBounds = !showBounds;
    event.currentTarget.setAttribute("aria-pressed", showBounds);
    updateGuideLabel();
    redraw = true;
  });
  $("#terrain").addEventListener("click", event => {
    showTerrain = !showTerrain;
    event.currentTarget.setAttribute("aria-pressed", showTerrain);
    redraw = true;
  });
  $("#pause").addEventListener("click", () => {
    paused = !paused;
    showPauseState();
  });
  $("#home-view").addEventListener("click", resetView);
  $("#reset").addEventListener("click", () => {
    setSettings(SkyScene.defaults);
    playerView = { ...playerHome };
    sceneView = framedScene({ yaw: 26, pitch: -22, fov: 48 });
    updateCameraReadout();
    seconds = 0;
    showTerrain = true;
    $("#terrain").setAttribute("aria-pressed", "true");
    selectTab("aurora", false);
  });

  const fullscreen = $("#fullscreen");
  function fullscreenState() {
    const active = document.fullscreenElement === viewport || viewport.classList.contains("expanded");
    updateIcon(fullscreen.firstElementChild, active ? "shrink" : "expand");
    fullscreen.title = active ? "退出全屏" : "全屏预览";
    fullscreen.setAttribute("aria-label", fullscreen.title);
  }
  fullscreen.addEventListener("click", async () => {
    if (document.fullscreenElement === viewport) {
      await document.exitFullscreen();
    } else if (viewport.classList.contains("expanded")) {
      viewport.classList.remove("expanded");
    } else {
      try {
        await viewport.requestFullscreen();
      } catch {
        viewport.classList.add("expanded");
      }
    }
    fullscreenState();
  });
  document.addEventListener("fullscreenchange", fullscreenState);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && viewport.classList.contains("expanded")) {
      viewport.classList.remove("expanded");
      fullscreenState();
    }
  });

  const dialog = $("#export");
  const fields = {
    packageName: $("#package-name"), className: $("#class-name"),
    modId: $("#mod-id"), effectsPath: $("#effects-path")
  };
  const status = $("#export-status");
  const filePicker = $("#project-files");
  const preview = $("#file-preview");
  const saveProject = $("#save-project");
  const exportActions = [filePicker, $("#copy-file"), $("#copy-markdown"), saveProject];
  let project = null;

  function previewFile() {
    $("#file-content").textContent = project?.files[filePicker.value] ?? "";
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
    exportActions.forEach(button => { button.disabled = Boolean(messages.length); });
    project = messages.length ? null : SkyExport.generate(settings, config);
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
    if (project) {
      exportIdentity = config;
      persist();
    }
  }
  Object.entries(fields).forEach(([key, input]) => {
    input.value = exportIdentity[key];
    input.addEventListener("input", updateExport);
  });
  $("#export-fields").addEventListener("submit", event => event.preventDefault());
  filePicker.addEventListener("change", previewFile);
  $("#open-export").addEventListener("click", () => {
    updateExport();
    dialog.showModal();
  });
  $("#close-export").addEventListener("click", () => dialog.close());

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
  $("#copy-file").addEventListener("click", () => copy(project.files[filePicker.value]));
  $("#copy-markdown").addEventListener("click", () => {
    const path = filePicker.value;
    const source = project.files[path];
    const longestFence = Math.max(2, ...Array.from(source.matchAll(/`+/g), match => match[0].length));
    const fence = "`".repeat(longestFence + 1);
    const suffix = path.split(".").at(-1);
    const language = { mcmeta: "json", gradle: "groovy", vsh: "glsl", fsh: "glsl", md: "markdown" }[suffix] ?? suffix;
    void copy(fence + language + "\n" + source + fence + "\n");
  });
  saveProject.addEventListener("click", () => {
    const url = URL.createObjectURL(SkyZip.create(project.projectName, project.files));
    const link = element("a");
    link.href = url;
    link.download = project.projectName + ".zip";
    dialog.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = "已开始下载 " + link.download;
  });

  setMode(mode);
  showPauseState();
  markPresets();
  drawControls();
  persist();
  startRenderer();
})();
