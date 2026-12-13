(() => {
  "use strict";

  const ticksPerDay = 24000;
  const ticksPerSecond = 20;
  const noonTick = 6000;
  // The closest tick to 0.75 turns, when the vanilla sun crosses the eastern horizon.
  const sunriseTick = 23215;
  const defaultSunriseOffset = (ticksPerDay - sunriseTick + noonTick) / ticksPerSecond;
  const maxSunriseOffset = ticksPerDay / (2 * ticksPerSecond);
  const periods = Object.freeze([
    { id: "day", label: "白天", start: 0, sample: noonTick },
    { id: "dusk", label: "黄昏", start: 12000, sample: 12500 },
    { id: "night", label: "夜晚", start: 13000, sample: 18000 },
    { id: "dawn", label: "黎明", start: 23000, sample: 23500 }
  ]);
  const displayPeriods = Object.freeze({ all: "全天", day: "白天", night: "夜晚" });
  const defaultDisplayPeriod = "night";
  const [, dusk, night, dawn] = periods;
  const nightFade = Object.freeze({
    fadeInStart: dusk.start, fadeInEnd: night.start, fadeOutStart: dawn.start, fadeOutEnd: ticksPerDay
  });

  function wrap(tick) {
    return tick - Math.floor(tick / ticksPerDay) * ticksPerDay;
  }

  function format(tick) {
    const seconds = Math.floor(tick / ticksPerSecond);
    return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, "0")).join(":");
  }

  function smoothstep(start, end, tick) {
    const t = Math.max(0, Math.min(1, (tick - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function opacity(displayPeriod, { nightOpacity }) {
    if (displayPeriod === "night") return nightOpacity;
    if (displayPeriod === "day") return 1 - nightOpacity;
    return 1;
  }

  // Minecraft 1.20.1 DimensionType.timeOfDay, in turns from noon.
  function skyAngleAt(tick) {
    const shifted = tick / ticksPerDay - 0.25;
    const linear = shifted - Math.floor(shifted);
    const eased = (1 - Math.cos(Math.PI * linear)) / 2;
    return Math.fround(Math.fround(linear * 2 + eased) / 3);
  }

  function referenceTick(sunriseOffset = defaultSunriseOffset) {
    return wrap(sunriseTick + Math.round(sunriseOffset * ticksPerSecond));
  }

  function referenceAngle(sunriseOffset) {
    return skyAngleAt(referenceTick(sunriseOffset));
  }

  function rotation(skyAngle, sunriseOffset) {
    const radians = (skyAngle - referenceAngle(sunriseOffset)) * 2 * Math.PI;
    // Vanilla's Y(-90°), X(sky angle) rotations expressed about world +Z.
    return [Math.cos(radians), Math.sin(radians)];
  }

  function sample(tick) {
    const dayTick = wrap(tick);
    const period = periods.findLast(({ start }) => dayTick >= start);
    const { fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd } = nightFade;
    const nightOpacity = smoothstep(fadeInStart, fadeInEnd, dayTick) - smoothstep(fadeOutStart, fadeOutEnd, dayTick);
    return { dayTick, period, skyAngle: skyAngleAt(dayTick), nightOpacity };
  }

  globalThis.SkyDaylight = Object.freeze({ ticksPerDay, ticksPerSecond, periods, displayPeriods, defaultDisplayPeriod,
    defaultSunriseOffset, maxSunriseOffset, referenceTick, referenceAngle, rotation,
    nightFade, wrap, format, opacity, sample });
})();
