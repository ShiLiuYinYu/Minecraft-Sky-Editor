(() => {
  "use strict";

  const transforms = {
    aurora: {
      move: [["rangeYaw", "轴向方位", "x"], ["rangePitch", "轴向仰角", "y"]],
      rotate: [["rangeRoll", "绕轴旋转", "x"]],
      scale: [["rangeSweep", "扫过角", "x"], ["rangeInner", "内角", "y"], ["rangeOuter", "外角", "y"]]
    },
    "sine-aurora": { path: [] },
    stars: {
      move: [["rangeYaw", "轴向方位", "x"], ["rangePitch", "轴向仰角", "y"]],
      rotate: [["rangeRoll", "绕轴旋转", "x"]],
      scale: [["size", "星星角半径", "x"], ["rangeInner", "范围内角", "y"], ["rangeOuter", "范围外角", "y"]]
    },
    planet: {
      move: [["rangeYaw", "中心方位", "y", -1], ["rangePitch", "中心仰角", "x", -1]],
      rotate: [["rangeRoll", "贴图旋转", "x"]],
      scale: [["rangeRadius", "行星角半径", "x"]]
    },
    camera: {
      rotate: [["yaw", "朝向", "x"], ["pitch", "俯仰", "y"]],
      scale: [["fov", "视野", "x"]]
    }
  };
  const shortcuts = { KeyV: "select", KeyG: "move", KeyR: "rotate", KeyT: "scale", KeyP: "path" };
  const groupTools = { move: [] };
  const groupMovable = node => Boolean(SkySceneDocument.rangeKeys[node.type] || node.type === "sine-aurora");

  function availableTools(node) {
    if (node?.type === "group" && node.children.some(groupMovable)) return groupTools;
    return transforms[node?.type];
  }

  function create({ viewport, canvas, onSelect, read, write, ranges, redraw, readPathIndex }) {
    const buttons = [...viewport.querySelectorAll("[data-tool]")];
    const handles = viewport.querySelector("#scene-handles");
    const pathHandles = viewport.querySelector("#path-handles");
    const help = viewport.querySelector("#preview-help");
    const generalHelp = help.textContent;
    let selected = null;
    let tool = "select";
    let frame;

    function createHandle([key, label, axis, dragSign = 1]) {
      const node = selected;
      const handle = document.createElement("button");
      const [min, max, step] = ranges[key];
      handle.type = "button";
      handle.className = "scene-handle";
      handle.dataset.key = key;
      handle.dataset.axis = axis;
      handle.textContent = (axis === "x" ? "↔ " : "↕ ") + label;
      handle.title = label + "（拖动或用方向键调整）";
      handle.setAttribute("role", "slider");
      handle.setAttribute("aria-label", label);
      handle.setAttribute("aria-valuemin", min);
      handle.setAttribute("aria-valuemax", max);
      handle.setAttribute("aria-orientation", axis === "x" ? "horizontal" : "vertical");
      let drag;
      const coordinate = event => axis === "x" ? event.clientX : -event.clientY;

      handle.addEventListener("pointerdown", event => {
        if (selected !== node || !event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        drag = { id: event.pointerId, start: coordinate(event), value: read(key) };
        handle.focus({ preventScroll: true });
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener("pointermove", event => {
        if (selected !== node || drag?.id !== event.pointerId) return;
        const travel = Math.max(180, Math.min(360, canvas.clientHeight));
        const delta = dragSign * (coordinate(event) - drag.start) * (max - min) / travel;
        write(key, Math.round((drag.value + delta) / step) * step);
      });
      const cancel = () => {
        if (!drag) return;
        if (selected === node) write(key, drag.value);
        if (handle.hasPointerCapture(drag.id)) handle.releasePointerCapture(drag.id);
        drag = null;
      };
      handle.addEventListener("pointercancel", cancel);
      handle.addEventListener("lostpointercapture", () => { drag = null; });
      handle.addEventListener("keydown", event => {
        if (selected !== node) return;
        if (event.key === "Escape" && drag) {
          event.stopPropagation();
          cancel();
          return;
        }
        const values = { Home: min, End: max, ArrowRight: read(key) + step, ArrowUp: read(key) + step,
          ArrowLeft: read(key) - step, ArrowDown: read(key) - step };
        if (!Object.hasOwn(values, event.key)) return;
        event.preventDefault();
        write(key, Math.round(values[event.key] / step) * step);
      });
      return handle;
    }

    function refreshHandles() {
      for (const handle of handles.children) {
        const value = read(handle.dataset.key);
        handle.setAttribute("aria-valuenow", value);
        handle.setAttribute("aria-valuetext", value + "°");
      }
    }

    function setTool(next) {
      tool = next;
      const available = availableTools(selected);
      if (tool !== "select" && !available?.[tool]) tool = "select";
      for (const button of buttons) {
        const name = button.dataset.tool;
        if (name === "path") button.hidden = !available?.path;
        button.disabled = name !== "select" && !available?.[name];
        button.setAttribute("aria-pressed", name === tool);
      }
      help.textContent = tool === "path" ? "拖动控制点 · 中键平移 · 右键旋转 · Delete 删除控制点 · V 退出" : generalHelp;
      canvas.classList.toggle("editing-path", tool === "path");
      handles.replaceChildren(...(available?.[tool] ?? []).map(createHandle));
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
      const points = tool === "path" ? frame?.pathPoints(selected.id) ?? [] : [];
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
        marker.hidden = !point || point[0] < 0 || point[0] > width || point[1] < 0 || point[1] > height;
        if (marker.hidden) return;
        marker.style.left = point[0] + "px";
        marker.style.top = point[1] + "px";
        marker.classList.toggle("active", i === readPathIndex());
      });
      const [x, y] = frame?.anchors.get(selected?.id) ?? [-1, -1];
      handles.hidden = !handles.childElementCount || x < 0 || x > width || y < 0 || y > height;
      if (handles.hidden) return;
      const inset = Math.min(handles.offsetWidth / 2 + 4, width / 2);
      handles.style.left = SkyScene.clamp(x, inset, width - inset) + "px";
      handles.style.top = SkyScene.clamp(y + 10, 4, Math.max(4, height - handles.offsetHeight - 4)) + "px";
    }

    buttons.forEach(button => button.addEventListener("click", () => setTool(button.dataset.tool)));
    viewport.addEventListener("keydown", event => {
      const next = shortcuts[event.code] ?? shortcuts["Key" + event.key.toUpperCase()];
      if (!next || event.altKey || event.ctrlKey || event.metaKey) return;
      if (next !== "select" && !availableTools(selected)?.[next]) return;
      event.preventDefault();
      if (tool !== next) setTool(next);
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
          const distance = Math.hypot(clientX - left - point[0], clientY - top - point[1]);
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
