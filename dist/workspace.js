(() => {
  "use strict";

  const defaultSlots = { hierarchy: "left", scene: "upper", player: "lower", inspector: "right" };
  const defaultSizes = { left: 17, right: 25, center: 56 };
  const limits = { left: [14, 33], right: [20, 36], center: [31, 68] };
  const adjacent = {
    left: { ArrowRight: "upper" },
    upper: { ArrowLeft: "left", ArrowRight: "right", ArrowDown: "lower" },
    lower: { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "upper" },
    right: { ArrowLeft: "upper" }
  };

  function create(workspace, saved, onChange) {
    const panes = [...workspace.querySelectorAll("[data-pane]")];
    const dividers = [...workspace.querySelectorAll("[data-divider]")];
    const names = Object.keys(defaultSlots);
    const expected = Object.values(defaultSlots);
    const savedSlots = names.map(name => saved?.slots?.[name]);
    const validSlots = new Set(savedSlots).size === names.length && savedSlots.every(slot => expected.includes(slot));
    let slots = { ...(validSlots ? saved.slots : defaultSlots) };
    let sizes = Object.fromEntries(Object.entries(defaultSizes).map(([key, value]) => [
      key, Number.isFinite(saved?.sizes?.[key]) ? SkyScene.clamp(saved.sizes[key], ...limits[key]) : value
    ]));
    let docking;

    function layout() {
      for (const pane of panes) pane.dataset.slot = slots[pane.dataset.pane];
      for (const divider of dividers) {
        const axis = divider.dataset.divider;
        workspace.style.setProperty("--" + axis + "-size", sizes[axis] + "%");
        divider.setAttribute("aria-valuenow", Math.round(sizes[axis]));
        divider.setAttribute("aria-valuemin", limits[axis][0]);
        divider.setAttribute("aria-valuemax", limits[axis][1]);
      }
    }

    function snapshot() {
      return { slots: { ...slots }, sizes: { ...sizes } };
    }

    function swap(pane, target) {
      if (!target || target === pane) return;
      const from = pane.dataset.pane;
      const to = target.dataset.pane;
      [slots[from], slots[to]] = [slots[to], slots[from]];
      layout();
      onChange(snapshot());
    }

    function endDock() {
      if (!docking) return;
      docking.pane.classList.remove("is-docking");
      docking.target?.classList.remove("dock-target");
      docking = null;
    }

    for (const pane of panes) {
      const handle = pane.querySelector("[data-dock-handle]");
      handle.addEventListener("pointerdown", event => {
        if (!event.isPrimary || event.button !== 0 || docking) return;
        docking = { id: event.pointerId, pane, target: null, x: event.clientX, y: event.clientY };
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener("pointermove", event => {
        if (docking?.id !== event.pointerId) return;
        if (Math.hypot(event.clientX - docking.x, event.clientY - docking.y) < 6 &&
            !pane.classList.contains("is-docking")) return;
        pane.classList.add("is-docking");
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-pane]");
        const next = panes.includes(target) && target !== pane ? target : null;
        if (docking.target === next) return;
        docking.target?.classList.remove("dock-target");
        docking.target = next;
        next?.classList.add("dock-target");
      });
      handle.addEventListener("pointerup", event => {
        if (docking?.id !== event.pointerId) return;
        const target = docking.target;
        endDock();
        swap(pane, target);
      });
      handle.addEventListener("lostpointercapture", endDock);
      handle.addEventListener("keydown", event => {
        const slot = adjacent[pane.dataset.slot][event.key];
        if (!slot) return;
        event.preventDefault();
        swap(pane, panes.find(candidate => candidate.dataset.slot === slot));
      });
    }

    for (const divider of dividers) {
      const axis = divider.dataset.divider;
      const verticalMotion = axis === "center";
      const direction = axis === "right" ? -1 : 1;
      const coordinate = event => verticalMotion ? event.clientY : event.clientX;
      let resize;
      function setSize(value) {
        sizes[axis] = SkyScene.clamp(value, ...limits[axis]);
        layout();
      }
      divider.addEventListener("pointerdown", event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        divider.focus({ preventScroll: true });
        resize = { id: event.pointerId, start: coordinate(event), size: sizes[axis],
          extent: verticalMotion ? workspace.clientHeight : workspace.clientWidth };
        divider.setPointerCapture(event.pointerId);
      });
      divider.addEventListener("pointermove", event => {
        if (resize?.id !== event.pointerId) return;
        setSize(resize.size + direction * (coordinate(event) - resize.start) * 100 / resize.extent);
      });
      divider.addEventListener("lostpointercapture", () => {
        if (!resize) return;
        resize = null;
        onChange(snapshot());
      });
      divider.addEventListener("pointercancel", () => { if (resize) setSize(resize.size); });
      divider.addEventListener("keydown", event => {
        const change = (verticalMotion ? { ArrowUp: -2, ArrowDown: 2 } : { ArrowLeft: -2, ArrowRight: 2 })[event.key];
        if (change === undefined) return;
        event.preventDefault();
        setSize(sizes[axis] + direction * change);
        onChange(snapshot());
      });
    }

    layout();
    return {
      reset() {
        slots = { ...defaultSlots };
        sizes = { ...defaultSizes };
        layout();
        onChange(snapshot());
      }
    };
  }

  globalThis.SkyWorkspace = Object.freeze({ create });
})();
