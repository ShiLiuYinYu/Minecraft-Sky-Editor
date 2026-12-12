(() => {
  "use strict";

  const ticksPerDay = 24000;
  const ticksPerSecond = 20;
  const periods = Object.freeze([
    { id: "day", label: "白天", start: 0, sample: 6000 },
    { id: "dusk", label: "黄昏", start: 12000, sample: 12500 },
    { id: "night", label: "夜晚", start: 13000, sample: 18000 },
    { id: "dawn", label: "黎明", start: 23000, sample: 23500 }
  ]);

  function wrap(tick) {
    return tick - Math.floor(tick / ticksPerDay) * ticksPerDay;
  }

  function format(tick) {
    const seconds = Math.floor(tick / ticksPerSecond);
    return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, "0")).join(":");
  }

  function sample(tick) {
    const dayTick = wrap(tick);
    const period = periods.findLast(({ start }) => dayTick >= start);
    // Minecraft 1.20.1 DimensionType.timeOfDay, in turns from noon.
    const shifted = dayTick / ticksPerDay - 0.25;
    const linear = shifted - Math.floor(shifted);
    const eased = (1 - Math.cos(Math.PI * linear)) / 2;
    const skyAngle = Math.fround(Math.fround(linear * 2 + eased) / 3);
    return { dayTick, period, skyAngle };
  }

  globalThis.SkyDaylight = Object.freeze({ ticksPerDay, ticksPerSecond, periods, wrap, format, sample });
})();
