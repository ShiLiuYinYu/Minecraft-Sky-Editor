"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

for (const module of ["sky-range", "aurora-path", "aurora-motion", "aurora", "planet", "ring", "constellation", "daylight",
  "scene", "scene-document", "forge-layers", "export", "project-file", "zip"]) require("../dist/" + module + ".js");

const settings = options => SkySceneDocument.propertiesFor("sine-aurora", SkyScene.normalize(options));
const distance = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));

test("curve labels migrate only matching numbered defaults and keep existing IDs", () => {
  const scene = SkySceneDocument.restore();
  const layer = SkySceneDocument.addObject(scene, "sine-aurora");
  assert.equal(layer.name, "曲线极光 1");
  layer.name = "正弦极光 1";
  SkySceneDocument.addObject(scene, "sine-aurora", "北境正弦极光");
  const restored = SkySceneDocument.restore(scene).root.children[0].children.slice(-2);
  assert.deepEqual(restored.map(({ id, name }) => [id, name]),
    [["sine-aurora-1", "曲线极光 1"], ["sine-aurora-2", "北境正弦极光"]]);
});

test("v9 paths retain the original static rendering and the project round-trips per-point settings", () => {
  const scene = SkySceneDocument.restore();
  const layer = SkySceneDocument.addObject(scene, "sine-aurora");
  scene.version = 9;
  layer.properties = { auroraPath: [{ yaw: 170, pitch: 20 }, { yaw: -170, pitch: 5 }] };
  const restored = SkySceneDocument.restore(scene);
  const path = restored.root.children[0].children.at(-1).properties;
  assert.equal(path.noiseType, "legacy");
  assert.equal(path.motionMode, "fixed");
  assert.equal(path.flowMode, "natural");
  assert.strictEqual(SkyAuroraMotion.path(path, 1), SkyAuroraPath.geometry(path.auroraPath));
  Object.assign(path, { motionMode: "river", flowMode: "river", reverseFlow: true });
  path.auroraPath[0].locked = true;
  path.auroraPath[1].motion = { driftSpeed: 2.5, driftX: 0, driftSeed: 234 };
  const json = SkyProjectFile.serialize(restored, SkyExport.identity, {});
  assert.deepEqual(SkyProjectFile.parse(json).scene, restored);
  assert.throws(() => SkyProjectFile.parse("invalid"));
});

for (const auroraBase of ["sphere", "plane"]) {
  for (const motionMode of ["free", "wave", "river"]) {
    test(auroraBase + " / " + motionMode + " has bounded, deterministic motion without moving the anchors", () => {
      const p = settings({ motionMode, auroraBase, driftX: 45, driftY: 33, speed: 0, auroraPath: [
        { yaw: 179, pitch: 15, locked: true }, { yaw: -179, pitch: 15 },
        { yaw: 0, pitch: 89.9, motion: { driftX: 0 } }, { yaw: 120, pitch: -60 }
      ] });
      const original = structuredClone(p);
      const { anchors } = SkyAuroraMotion.plan(p);
      const at = seconds => SkyAuroraMotion.path(p, seconds);
      assert.ok(SkyAuroraMotion.animated(p));
      assert.notDeepEqual(at(0).samples, at(3).samples);
      assert.deepEqual(at(3), SkyAuroraMotion.path(structuredClone(p), 3));
      for (const time of [0, 2.1, 7, 40, 1234]) {
        const frame = at(time);
        assert.strictEqual(frame, at(time));
        assert.equal(frame.samples.length, 1 + (anchors.length - 1) * SkyAuroraPath.subdivisions);
        assert.ok(frame.segments.every(seg => seg.start <= seg.end && Number.isFinite(seg.end)));
        assert.ok(distance(frame.samples[0], anchors[0].origin) < 1e-8);
        anchors.forEach(({ origin, x, y }, i) => {
          const sample = frame.samples[i * SkyAuroraPath.subdivisions];
          assert.ok(distance(origin, sample) <= Math.max(Math.hypot(...x), Math.hypot(...y)) + 1e-8);
          if (auroraBase === "plane") assert.equal(sample[1], p.auroraBaseHeight);
          else assert.ok(Math.abs(Math.hypot(...sample) - 1) < 1e-8);
        });
      }
      assert.deepEqual(p, original);
    });
  }
}

test("moving and fixed shaders have distinct Forge bindings in the same ZIP", async () => {
  const scene = SkySceneDocument.restore();
  const moving = SkySceneDocument.addObject(scene, "sine-aurora");
  moving.properties = settings({ motionMode: "river", flowMode: "river", reverseFlow: true });
  const fixed = SkySceneDocument.addObject(scene, "sine-aurora");
  const layers = [...SkySceneDocument.objects(scene.root.children[0])];
  const { projectName, files } = SkyExport.generate(layers, SkyExport.identity);
  const find = suffix => Object.keys(files).find(path => path.endsWith(suffix));
  assert.match(files[find(moving.id + ".fsh")], /uniform vec4 PathPoints/);
  assert.match(files[find(fixed.id + ".fsh")], /const vec4 PathPoints/);
  assert.match(files[find(moving.id + ".fsh")], /Current = vec4\(-0\.12/);
  const { uniforms } = JSON.parse(files[find(moving.id + ".json")]);
  assert.equal(uniforms.filter(u => u.name.startsWith("PathPoints[")).length, SkyAuroraMotion.plan(moving.properties).samples.length);
  const java = find("AuroraMotion.java");
  const name = projectName + "/" + java;
  const zip = await SkyZip.read(SkyZip.create(projectName, files), new Set([name]), 1024 * 1024);
  assert.equal(new TextDecoder().decode(zip.get(name)), files[java]);
  assert.throws(() => SkyExport.generate(layers, { ...SkyExport.identity, className: "AuroraMotion" }));
});
