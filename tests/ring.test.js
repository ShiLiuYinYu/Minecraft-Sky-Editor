"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

for (const module of ["sky-range", "aurora-path", "aurora-motion", "aurora", "planet", "ring", "constellation",
  "daylight", "scene", "scene-document", "forge-layers", "export", "project-file", "zip"]) require("../dist/" + module + ".js");

const texture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAAAAABawyK/AAAAEklEQVR4nGNgZGJmYWBlY+cAAACMACUoUoLlAAAAAElFTkSuQmCC";
const settings = options => SkySceneDocument.propertiesFor("ring", SkyScene.normalize(options));
const serialize = scene => SkyProjectFile.serialize(scene, SkyExport.identity, {});

test("old scenes gain no extra layers, new rings have independent IDs and a hollow nighttime band", () => {
  const old = SkySceneDocument.restore();
  old.version = 10;
  delete old.nextIds.ring;
  const scene = SkySceneDocument.restore(old);
  const rendering = scene.root.children[0];
  assert.deepEqual(rendering.children, old.root.children[0].children);
  const ring = SkySceneDocument.addObject(scene, "ring");
  assert.equal(ring.id, "ring-1");
  const p = ring.properties;
  assert.deepEqual(p.ringRange, { ...SkyRange.sphere, inner: 75, outer: 105 });
  assert.equal(p.ringSymmetric, true);
  assert.equal(p.ringRepeat, 32);
  assert.equal(p.displayPeriod, "night");
  assert.equal(p.followSky, false);
  const area = SkyRange.region(p.ringRange);
  assert.ok(!SkyRange.contains(area, area.axis));
  assert.ok(SkyRange.contains(area, SkyRange.point(area, 1, Math.PI / 2)));
  SkySceneDocument.removeObject(rendering, ring);
  assert.equal(SkySceneDocument.addObject(SkySceneDocument.restore(scene), "ring").id, "ring-2");
});

test("only thickness adjusts symmetric edges, including after saving, until the sweep becomes partial", () => {
  const p = settings({});
  assert.equal(SkyRing.thickness(p.ringRange), 30);
  for (const edit of [{ inner: 72.3 }, { outer: 94.5 }]) {
    assert.deepEqual(SkyRing.editRange(p.ringRange, edit, true).ringRange, p.ringRange);
  }
  const a = SkyRing.editRange(p.ringRange, { thickness: 35.4 }, true);
  assert.equal(a.ringRange.inner, 72.3);
  assert.equal(a.ringRange.outer, 107.7);
  assert.equal(SkyRing.thickness(a.ringRange), 35.4);
  assert.ok(!Object.hasOwn(a.ringRange, "thickness"));
  const b = SkyRing.editRange(a.ringRange, { thickness: 9 }, true);
  assert.equal(b.ringRange.inner, 85.5);
  assert.deepEqual(settings(b).ringRange, b.ringRange);
  assert.equal(settings(b).ringSymmetric, true);
  const arc = SkyRing.editRange(b.ringRange, { sweep: 120 }, true);
  assert.equal(arc.ringSymmetric, false);
  assert.equal(arc.ringRange.sweep, 120);
  const free = SkyRing.editRange(b.ringRange, { inner: 40 }, false);
  assert.equal(free.ringRange.outer, 94.5);
  assert.equal(settings(free).ringSymmetric, false);
  const { RingAngles } = SkyRing.uniforms(settings(b));
  assert.equal(RingAngles[2] + RingAngles[3], Math.PI);
});

test("thickness limits keep a symmetric ring open at the poles and nonempty at its center", () => {
  const change = thickness => SkyRing.editRange(SkyRing.range, { thickness }, true).ringRange;
  assert.deepEqual(change(0), { ...SkyRing.range, inner: 89.9, outer: 90.1 });
  assert.deepEqual(change(180), { ...SkyRing.range, inner: 0.1, outer: 179.9 });
  assert.deepEqual(change(30), SkyRing.range);
});

test("existing ranges remain editable independently, including already centered bands", () => {
  for (const [inner, outer] of [[55, 65], [75, 105]]) {
    const scene = SkySceneDocument.restore();
    const ring = SkySceneDocument.addObject(scene, "ring");
    delete ring.properties.ringSymmetric;
    ring.properties.ringRange = { ...SkyRange.sphere, inner, outer };
    const restored = SkyProjectFile.parse(serialize(scene)).scene.root.children[0].children.at(-1);
    assert.equal(restored.properties.ringSymmetric, false);
    assert.deepEqual(restored.properties.ringRange, ring.properties.ringRange);
  }
});

test("rectangles keep both dimensions, clamp to image bounds, and survive a grouped project round trip", () => {
  assert.deepEqual(SkyPlanet.textureSize(texture), { width: 4, height: 2 });
  assert.equal(SkyPlanet.isDiskTexture(texture), false);
  assert.deepEqual(settings({ ringTexture: texture }).ringCrop, { x: 0, y: 0, width: 4, height: 2 });
  assert.deepEqual(SkyRing.crop({ x: 2, y: 20, width: 50, height: -2 }, texture), { x: 2, y: 1, width: 2, height: 1 });
  const scene = SkySceneDocument.restore();
  const group = SkySceneDocument.addObject(scene, "group");
  const ring = SkySceneDocument.addObject(scene, "ring", "薄环");
  SkySceneDocument.moveObject(scene.root.children[0], ring, group, "inside");
  ring.properties = settings({ ringTexture: texture, ringCrop: { x: 1, y: 0, width: 2, height: 1 },
    ringFlipX: true, ringSpeed: -25, ringColor: "#12ab34", ringRange: { sweep: 120, start: -45 } });
  assert.deepEqual(SkyProjectFile.parse(serialize(scene)).scene, scene);
  ring.properties.ringTexture = "data:image/png;base64,bad";
  assert.throws(() => SkyProjectFile.parse(serialize(scene)), /星环贴图/);
});

test("sweep clips a fixed pattern and spin uses full-circle degrees per second", () => {
  const p = settings({ ringRange: { sweep: 180 }, ringSpeed: -45, ringRepeat: 10, ringOffset: 0.5, ringFlipY: true });
  const uniforms = SkyRing.uniforms(p);
  assert.deepEqual(uniforms.RingTile, [10, 0.5, 0, 1]);
  assert.equal(uniforms.RingAngles[1], Math.PI);
  assert.equal(SkyRing.phase(p, 1), -0.25);
  const limited = settings({ ringSpeed: 400, ringRepeat: 999, ringOpacity: -1 });
  assert.deepEqual([limited.ringSpeed, limited.ringRepeat, limited.ringOpacity], [180, 256, 0]);
});

test("ring-only export registers shaders, includes both PNGs and skips disabled layers", async () => {
  const scene = SkySceneDocument.restore();
  const a = SkySceneDocument.addObject(scene, "ring");
  const b = SkySceneDocument.addObject(scene, "ring");
  const c = SkySceneDocument.addObject(scene, "ring");
  b.previewVisible = false;
  b.properties = settings({ ringTexture: texture, ringCrop: { x: 1, width: 2 }, ringSpeed: -90, ringRepeat: 8,
    ringColor: "#ff0000", ringBrightness: 2, ringOpacity: 0.5, followSky: true, displayPeriod: "day" });
  c.properties.ring = false;
  const { files, projectName } = SkyExport.generate([a, b, c], SkyExport.identity);
  const find = suffix => Object.keys(files).find(path => path.endsWith(suffix));
  const source = files[find("CustomSkyEffects.java")];
  assert.match(source, /instanceof RingLayer ring/);
  assert.doesNotMatch(source, /AuroraLayer/);
  assert.match(source, /ring-2.png", -2\), true, SkyLayer.DisplayPeriod.DAY/);
  assert.ok(!find("ring-3.png"));
  assert.deepEqual(files[find("ring-1.png")], SkyPlanet.pngBytes(SkyRing.texture(a.properties)));
  const { uniforms } = JSON.parse(files[find("ring-2.json")]);
  assert.deepEqual(uniforms.find(u => u.name === "RingCrop").values, [1, 0, 2, 2]);
  assert.deepEqual(uniforms.find(u => u.name === "RingTint").values, [2, 0, 0, 0.5]);
  assert.ok(files[find("ring-2.fsh")].includes(SkyRing.fragment));
  const name = projectName + "/" + find("ring-2.png");
  const zip = await SkyZip.read(SkyZip.create(projectName, files), new Set([name]), 1024);
  assert.deepEqual(zip.get(name), SkyPlanet.pngBytes(texture));
  assert.throws(() => SkyExport.generate([a], { ...SkyExport.identity, className: "RingLayer" }));
});
