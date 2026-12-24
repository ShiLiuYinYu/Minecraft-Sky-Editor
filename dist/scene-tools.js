(() => {
  "use strict";

  const control = (key, label, axis, angle = 0, unit = "°") => ({ keys: [key], label, axis, angle, unit });
  const move = ([yaw, pitch], labels) => [
    control(yaw, labels[0], "x"), control(pitch, labels[1], "y"),
    { keys: [yaw, pitch], label: "自由移动", axis: "free", unit: "°" }
  ];
  const planeControl = (key, label, angle = 0) => ({ ...control(key, label, "z", angle, ""), plane: true });
  const planeHeight = planeControl("auroraBaseHeight", "底部高度");
  const planeRadius = planeControl("auroraPlaneRadius", "平面半径", 135);
  const rangeMove = move(["rangeYaw", "rangePitch"], ["轴向方位", "轴向仰角"]);
  const groupMove = move(["groupYaw", "groupPitch"], ["整体方位", "整体仰角"]);
  const rangeRotate = [control("rangeRoll", "绕轴旋转", "z"), control("rangeStart", "起始角", "x", 180)];
  const rangeScale = [control("rangeSweep", "扫过角", "x"), control("rangeOuter", "范围外角", "y", -90),
    control("rangeInner", "范围内角", "y", 90)];
  const transforms = {
    aurora: {
      move: [...rangeMove, planeHeight], rotate: rangeRotate,
      scale: [...rangeScale, control("horizontalStretch", "横向拉伸", "x", 180, "%"),
        control("verticalStretch", "纵向拉伸", "y", -45, "%"), planeRadius]
    },
    "sine-aurora": {
      move: [...groupMove, planeHeight], path: move(["pathYaw", "pathPitch"], ["控制点方位", "控制点仰角"]),
      scale: [control("verticalStretch", "纵向拉伸", "y", -90, "%"), planeRadius]
    },
    stars: {
      move: rangeMove, rotate: rangeRotate,
      scale: [...rangeScale, control("size", "星星角半径", "z", 180)]
    },
    ring: { move: rangeMove, rotate: rangeRotate, scale: [...rangeScale, control("rangeThickness", "粗细", "y", -90)] },
    planet: {
      move: move(["rangeYaw", "rangePitch"], ["中心方位", "中心仰角"]),
      rotate: [control("rangeRoll", "贴图旋转", "z")],
      scale: [control("rangeRadius", "行星角半径", "x"), control("planetTextureScale", "贴图缩放", "y", -90, "%")]
    },
    constellation: {
      move: move(["rangeYaw", "rangePitch"], ["中心方位", "中心仰角"]),
      rotate: [control("rangeRoll", "绕轴旋转", "z")],
      scale: [control("rangeRadius", "星座角半径", "x")]
    },
    camera: {
      rotate: [control("yaw", "朝向", "x"), control("pitch", "俯仰", "y", 180)],
      scale: [control("fov", "视野", "z")]
    }
  };
  const shortcuts = { KeyV: "select", KeyG: "move", KeyR: "rotate", KeyT: "scale", KeyP: "path" };
  const groupTools = { move: groupMove };
  const groupMovable = node => Boolean(SkySceneDocument.rangeKeys[node.type] || node.type === "sine-aurora");
  const { DEG, clamp } = SkyRange;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const direction = angle => [Math.cos(angle), Math.sin(angle)];

  function availableTools(node) {
    if (node?.type === "group" && node.children.some(groupMovable)) return groupTools;
    return transforms[node?.type];
  }

  function projectedAxis(vector, fallback, pixelsPerUnit) {
    const length = vector ? Math.hypot(...vector) : 0;
    return length >= 0.1 ? { dir: vector.map(value => value / length), pixels: clamp(length, 0.55, 35) }
      : { dir: fallback, pixels: pixelsPerUnit };
  }

  function moveAxes({ x, y, z, pixelsPerDegree }) {
    const horizontal = projectedAxis(x, [1, 0], pixelsPerDegree);
    const vertical = projectedAxis(y, [0, -1], pixelsPerDegree);
    if (Math.abs(dot(horizontal.dir, vertical.dir)) > 0.9) vertical.dir = [horizontal.dir[1], -horizontal.dir[0]];
    const height = projectedAxis(z, direction(-135 * DEG), pixelsPerDegree);
    const overlaps = dir => [horizontal, vertical].some(axis => dot(axis.dir, dir) > 0.88);
    if (overlaps(height.dir)) {
      const opposite = height.dir.map(value => -value);
      if (!overlaps(opposite)) {
        height.dir = opposite;
        height.pixels *= -1;
      } else {
        height.dir = [0, -90, 180, 90, -45, -135, 45, 135].map(angle => direction(angle * DEG))
          .find(dir => !overlaps(dir));
      }
    }
    return { x: horizontal, y: vertical, z: height };
  }

  function create({ viewport, canvas, onSelect, read, beginEdit, ranges, redraw, readPathIndex, readGroupFacing, onPathKey }) {
    const buttons = [...viewport.querySelectorAll("[data-tool]")];
    const handles = viewport.querySelector("#scene-handles");
    const pathHandles = viewport.querySelector("#path-handles");
    const help = viewport.querySelector("#preview-help");
    const generalHelp = help.textContent;
    const helpByTool = {
      move: "拖动箭头沿轴移动 · 拖动中心自由移动 · Esc 取消拖动",
      rotate: "拖动圆弧旋转 · Esc 取消拖动",
      scale: "沿轴拖动方块调整大小 · Esc 取消拖动",
      path: "拖动控制点或手柄 · Delete 删除控制点 · V 退出"
    };
    const movement = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    let selected = null;
    let tool = "select";
    let frame;
    let geometry;
    let controls = [];
    let drag;

    function finish(cancel = false) {
      if (!drag) return;
      const { edit, button, id } = drag;
      drag = null;
      if (cancel) edit.cancel();
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
      handles.classList.remove("is-dragging");
      redraw();
    }

    function changeFrom(edit, entries) {
      edit.write(Object.fromEntries(entries.map(([key, delta]) => {
        const step = ranges[key][2];
        const value = delta ? Number((Math.round((edit.values[key] + delta) / step) * step).toFixed(2)) : edit.values[key];
        return [key, value];
      })));
    }

    function createHandle(spec) {
      const { keys, label, axis, angle } = spec;
      const [key] = keys;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "scene-handle";
      button.dataset.axis = axis;
      button.dataset.key = key;
      button.setAttribute("aria-label", label);
      if (keys.length === 1) {
        button.setAttribute("role", "slider");
        button.setAttribute("aria-valuemin", ranges[key][0]);
        button.setAttribute("aria-valuemax", ranges[key][1]);
      }

      button.addEventListener("pointerdown", event => {
        if (drag || !geometry?.origin || !event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        const { left, top } = canvas.getBoundingClientRect();
        const pivot = [left + geometry.origin[0], top + geometry.origin[1]];
        const start = [event.clientX, event.clientY];
        drag = { id: event.pointerId, button, start, pivot, origin: geometry.origin,
          edit: beginEdit(keys), axes: moveAxes(geometry),
          radians: Math.atan2(start[1] - pivot[1], start[0] - pivot[0]), turn: 0 };
        button.focus({ preventScroll: true });
        button.setPointerCapture(event.pointerId);
        handles.classList.add("is-dragging");
      });
      button.addEventListener("pointermove", event => {
        if (drag?.button !== button || drag.id !== event.pointerId) return;
        const { start, pivot, edit, axes } = drag;
        const delta = [event.clientX - start[0], event.clientY - start[1]];
        if (tool === "rotate") {
          const radians = Math.atan2(event.clientY - pivot[1], event.clientX - pivot[0]);
          drag.turn += SkyRange.wrap(radians - drag.radians + Math.PI, SkyRange.TAU) - Math.PI;
          drag.radians = radians;
          changeFrom(edit, [[key, drag.turn / DEG]]);
        } else if (axis === "free") {
          const { x, y } = axes;
          const det = x.dir[0] * y.dir[1] - x.dir[1] * y.dir[0];
          changeFrom(edit, [[keys[0], (delta[0] * y.dir[1] - delta[1] * y.dir[0]) / (det * x.pixels)],
            [keys[1], (x.dir[0] * delta[1] - x.dir[1] * delta[0]) / (det * y.pixels)]]);
        } else if (tool === "scale") {
          const [min, max] = ranges[key];
          const travel = clamp(canvas.clientHeight, 140, 320);
          changeFrom(edit, [[key, dot(delta, direction(angle * DEG)) * (max - min) / travel]]);
        } else {
          changeFrom(edit, [[key, dot(delta, axes[axis].dir) / axes[axis].pixels]]);
        }
      });
      button.addEventListener("pointerup", event => { if (drag?.id === event.pointerId) finish(); });
      button.addEventListener("pointercancel", event => { if (drag?.id === event.pointerId) finish(true); });
      button.addEventListener("lostpointercapture", () => { if (drag?.button === button) finish(); });
      button.addEventListener("keydown", event => {
        if (event.key === "Escape") {
          event.stopPropagation();
          if (drag) finish(true);
          else if (tool === "path") setTool("select");
          canvas.focus({ preventScroll: true });
          return;
        }
        if (tool === "path" && event.key === "Delete") {
          event.preventDefault();
          if (!drag) onPathKey();
          return;
        }
        const step = movement[event.key];
        const limit = keys.length === 1 && (event.key === "Home" ? ranges[key][0] : event.key === "End" ? ranges[key][1] : false);
        if (step === undefined && limit === false) return;
        event.preventDefault();
        if (drag) return;
        const edit = beginEdit(keys);
        const field = keys.length === 2 && ["ArrowUp", "ArrowDown"].includes(event.key) ? keys[1] : key;
        if (step === undefined) edit.write({ [key]: limit });
        else changeFrom(edit, [[field, step * ranges[field][2]]]);
      });
      return { ...spec, button };
    }

    function refreshHandles() {
      const planar = SkyAurora.isPlane(selected?.properties);
      handles.classList.toggle("is-planar", planar);
      for (const { button, keys, label, unit, plane } of controls) {
        const symmetric = selected?.properties?.ringSymmetric;
        const edge = keys[0] === "rangeInner" || keys[0] === "rangeOuter";
        button.hidden = Boolean((plane && !planar) || (edge && symmetric) || (keys[0] === "rangeThickness" && !symmetric));
        if (button.hidden) continue;
        const values = keys.map(key => read(key));
        const text = values.map(value => unit === "%" ? Math.round(value * 100) + unit : value + unit).join(" / ");
        button.title = `${label} ${text}（拖动或用方向键调整）`;
        if (keys.length === 1) {
          button.setAttribute("aria-valuenow", values[0]);
          button.setAttribute("aria-valuetext", text);
        }
      }
    }

    function setTool(next) {
      finish();
      const available = availableTools(selected);
      tool = available?.[next] ? next : "select";
      for (const button of buttons) {
        const name = button.dataset.tool;
        if (name === "path") button.hidden = !available?.path;
        button.disabled = name !== "select" && !available?.[name];
        button.setAttribute("aria-pressed", name === tool);
      }
      help.textContent = helpByTool[tool] ?? generalHelp;
      canvas.classList.toggle("editing-path", tool === "path");
      handles.dataset.tool = tool === "path" ? "move" : tool;
      handles.hidden = true;
      pathHandles.hidden = true;
      controls = (available?.[tool] ?? []).map(createHandle);
      handles.replaceChildren(...controls.map(({ button }) => button));
      refreshHandles();
      redraw();
    }

    function select(node) {
      selected = node;
      setTool(tool);
    }

    function layout(nextFrame) {
      frame = nextFrame;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const pathIndex = readPathIndex();
      const visible = point => point && point[0] >= 0 && point[0] <= width && point[1] >= 0 && point[1] <= height;
      const points = tool === "path" ? frame?.pathPoints(selected.id) ?? [] : [];
      const moving = points.length && SkyAuroraMotion.plan(selected.properties);
      const live = moving && frame.pathPoints(selected.id, true);
      pathHandles.hidden = points.length === 0;
      if (pathHandles.childElementCount !== points.length) {
        pathHandles.replaceChildren(...points.map((_, i) => {
          const marker = document.createElement("span");
          marker.textContent = i + 1;
          return marker;
        }));
      }
      points.forEach((point, i) => {
        const marker = pathHandles.children[i];
        marker.hidden = !visible(point);
        if (marker.hidden) return;
        marker.style.left = point[0] + "px";
        // Leave the centre of each ellipse clear for the live position.
        const offset = moving ? (point[1] > height - 30 ? -20 : 20) : 0;
        marker.style.top = point[1] + offset + "px";
        marker.dataset.offset = offset;
        marker.classList.toggle("locked", Boolean(moving && selected.properties.auroraPath[i].locked));
        marker.classList.toggle("moving", Boolean(moving && visible(live[i])));
        if (moving && visible(live[i])) {
          marker.style.setProperty("--live-x", live[i][0] - point[0] + "px");
          marker.style.setProperty("--live-y", live[i][1] - point[1] - offset + "px");
        }
        marker.classList.toggle("active", i === pathIndex);
      });
      geometry = controls.length && frame ? frame.gizmo(selected,
        tool === "move" && selected.type === "sine-aurora" ? Math.floor(selected.properties.auroraPath.length / 2) : pathIndex,
        selected.type === "group" ? readGroupFacing() : undefined) : null;
      const origin = tool === "scale" || tool === "rotate" ? drag?.origin ?? geometry?.origin : geometry?.origin;
      handles.hidden = !drag && !visible(origin);
      if (handles.hidden || !visible(origin)) return;
      handles.style.left = origin[0] + "px";
      handles.style.top = origin[1] + "px";
      const axes = handles.dataset.tool === "move" ? drag?.axes ?? moveAxes(geometry) : null;
      for (const { button, axis, angle } of controls) {
        const dir = axes?.[axis]?.dir;
        button.style.setProperty("--handle-angle", dir ? Math.atan2(dir[1], dir[0]) + "rad" : angle + "deg");
      }
    }

    buttons.forEach(button => button.addEventListener("click", () => setTool(button.dataset.tool)));
    viewport.addEventListener("keydown", event => {
      const next = shortcuts[event.code] ?? shortcuts["Key" + event.key.toUpperCase()];
      if (!next || event.altKey || event.ctrlKey || event.metaKey || drag) return;
      if (next !== "select" && !availableTools(selected)?.[next]) return;
      event.preventDefault();
      if (tool !== next) {
        setTool(next);
        if (event.target.closest(".scene-handles")) canvas.focus({ preventScroll: true });
      }
    });

    return {
      select, layout, refreshHandles, setTool,
      get tool() { return tool; },
      pathDrag(clientX, clientY) {
        if (tool !== "path" || !frame) return null;
        const { left, top } = canvas.getBoundingClientRect();
        const points = frame.pathPoints(selected.id);
        let index = -1;
        let best = 12;
        points.forEach((point, i) => {
          if (!point || pathHandles.children[i]?.hidden) return;
          const dx = clientX - left - point[0], dy = clientY - top - point[1];
          const distance = Math.min(Math.hypot(dx, dy), Math.hypot(dx, dy - Number(pathHandles.children[i].dataset.offset)));
          if (distance < best || (distance === best && i === readPathIndex())) {
            best = distance;
            index = i;
          }
        });
        if (index < 0) return null;
        const update = frame.pathDrag(selected.id, index);
        return { index, update: (x, y) => update(points[index][0] + x - clientX, points[index][1] + y - clientY) };
      },
      planetDrag(clientX, clientY) {
        if (selected?.type !== "planet" || !["move", "scale"].includes(tool)) return null;
        const { left, top } = canvas.getBoundingClientRect();
        const update = frame?.planetDrag(selected.id, clientX - left, clientY - top, tool);
        return update && ((x, y) => update(x - left, y - top));
      },
      pick(clientX, clientY) {
        if (!frame) return;
        const { left, top } = canvas.getBoundingClientRect();
        onSelect(frame.pick(clientX - left, clientY - top));
      }
    };
  }

  globalThis.SkySceneTools = Object.freeze({ create, groupMovable });
})();
