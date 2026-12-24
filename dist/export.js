(() => {
  "use strict";

  const identity = {
    packageName: "com.example.mymod.client", className: "CustomSkyEffects",
    modId: "mymod", effectsPath: "custom_sky"
  };
  const keywords = new Set(("_ abstract assert boolean break byte case catch char class const continue default do double "
    + "else enum extends final finally float for goto if implements import instanceof int interface long native new "
    + "package private protected public return short static strictfp super switch synchronized this throw throws transient "
    + "try void volatile while true false null var yield record sealed permits").split(" "));
  const typeNames = new Set(("AuroraLayer AuroraMotion RingLayer PlanetLayer ConstellationLayer SkyGradientLayer VanillaSkyBackground StarfieldLayer SkyLayer SkyMesh SkyWorkshopMod "
    + "BufferBuilder BufferUploader DefaultVertexFormat PoseStack Tesselator VertexFormat GlStateManager "
    + "RenderSystem Camera ClientLevel DimensionSpecialEffects GameRenderer ShaderInstance Matrix4f ResourceLocation "
    + "FogType LivingEntity MobEffects Dist RegisterDimensionSpecialEffectsEvent SubscribeEvent Mod Runnable Math "
    + "Integer List Objects RegisterShadersEvent IOException Point Region Color String Override ArrayList Base64 LinkedHashMap Map").toLowerCase().split(" "));
  const identifier = value => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(value) && !keywords.has(value);
  const windowsDevice = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i;

  function normalizeIdentity(settings) {
    return Object.fromEntries(Object.entries(identity).map(([key, initial]) =>
      [key, typeof settings?.[key] === "string" ? settings[key] : initial]));
  }

  function validate({ packageName = "", className = "", modId = "", effectsPath = "" }) {
    const errors = {};
    if (!packageName || /^java(?:\.|$)/.test(packageName)
        || !packageName.split(".").every(part => identifier(part) && !windowsDevice.test(part))) {
      errors.packageName = "请输入可用于工程目录的 Java 包名。";
    }
    if (!identifier(className) || typeNames.has(className.toLowerCase()) || windowsDevice.test(className)) {
      errors.className = "请输入有效且与工程类型不重名的 Java 类名。";
    }
    if (!/^[a-z][a-z0-9_]{1,63}$/.test(modId) || /^(minecraft|forge)$/.test(modId) || windowsDevice.test(modId)) {
      errors.modId = "Mod ID 需以小写字母开头，长度 2–64，仅可使用小写字母、数字和下划线，并避开保留名称。";
    }
    if (!effectsPath || !effectsPath.split("/").every(part =>
      /^[a-z0-9_.-]+$/.test(part) && !part.endsWith(".") && !windowsDevice.test(part))) {
      errors.effectsPath = "请输入可用于工程目录的资源路径，例如 custom_sky 或 sky/aurora。";
    }
    return errors;
  }

  function normalizeReplacements(settings) {
    return {
      replaceSky: typeof settings?.replaceSky === "boolean" ? settings.replaceSky : settings?.keepVanillaSky === false,
      replaceSun: settings?.replaceSun === true,
      replaceMoon: settings?.replaceMoon === true,
      replaceClouds: settings?.replaceClouds === true
    };
  }

  function scene(packageName, className, modId, effectsId, layers, hasAurora, hasRing, hasPlanet, hasConstellation, hasCustomSky, replacements) {
    const { replaceSky, replaceSun, replaceMoon, replaceClouds } = replacements;
    const renderCelestials = "renderCelestials(buffer, rotatingView.set(view), level, partialTick, time.skyAngle());";
    const background = !replaceSky ? `
            VanillaSkyBackground.render(buffer, view, level, camera, partialTick);
            ${renderCelestials}
            VanillaSkyBackground.renderBelowHorizon(buffer, view, level, partialTick);` : hasCustomSky ? "" : `
            ${renderCelestials}`;
    return `package ${packageName};

import com.mojang.blaze3d.platform.GlStateManager;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.Tesselator;
import com.mojang.blaze3d.vertex.VertexFormat;
import net.minecraft.client.Camera;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.DimensionSpecialEffects;
import net.minecraft.client.renderer.GameRenderer;
import net.minecraft.client.renderer.ShaderInstance;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.level.material.FogType;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RegisterDimensionSpecialEffectsEvent;
${hasAurora || hasRing ? "import net.minecraftforge.client.event.RegisterShadersEvent;\n" : ""}import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.joml.Matrix4f;

${hasAurora || hasRing ? "import java.io.IOException;\n" : ""}import java.util.List;
import java.util.Objects;
${hasPlanet || hasConstellation ? `\nimport ${packageName}.SkyMesh.Point;\n` : ""}${hasPlanet ? `import ${packageName}.SkyMesh.Region;\n` : ""}

@Mod.EventBusSubscriber(modid = "${modId}", value = Dist.CLIENT, bus = Mod.EventBusSubscriber.Bus.MOD)
public final class ${className} extends DimensionSpecialEffects.OverworldEffects {
    private static final ResourceLocation EFFECTS_ID = Objects.requireNonNull(ResourceLocation.tryParse("${effectsId}"));
    private static final boolean REPLACE_SUN = ${replaceSun};
    private static final boolean REPLACE_MOON = ${replaceMoon};
    private static final boolean REPLACE_CLOUDS = ${replaceClouds};
    private static final ResourceLocation SUN = Objects.requireNonNull(ResourceLocation.tryParse("minecraft:textures/environment/sun.png"));
    private static final ResourceLocation MOON = Objects.requireNonNull(ResourceLocation.tryParse("minecraft:textures/environment/moon_phases.png"));

    private static final List<SkyLayer.Entry> LAYERS = List.of(
${layers.map(layer => "            " + layer).join(",\n")}
    );

    private ${className}() {}

    @SubscribeEvent
    public static void register(RegisterDimensionSpecialEffectsEvent event) {
        event.register(EFFECTS_ID, new ${className}());
    }

${hasAurora || hasRing ? `    @SubscribeEvent
    public static void registerShaders(RegisterShadersEvent event) throws IOException {
        for (SkyLayer.Entry entry : LAYERS) {
${hasAurora ? "            if (entry.layer() instanceof AuroraLayer aurora) aurora.registerShader(event);\n" : ""}${hasRing ? "            if (entry.layer() instanceof RingLayer ring) ring.registerShader(event);" : ""}
        }
    }

` : ""}    @Override
    public boolean renderClouds(ClientLevel level, int ticks, float partialTick, PoseStack poseStack,
                                double camX, double camY, double camZ, Matrix4f projectionMatrix) {
        return REPLACE_CLOUDS;
    }

    @Override
    public boolean renderSky(ClientLevel level, int ticks, float partialTick, PoseStack poseStack,
                             Camera camera, Matrix4f projectionMatrix, boolean isFoggy, Runnable setupFog) {
        setupFog.run();
        if (isFoggy || camera.getFluidInCamera() != FogType.NONE
                || camera.getEntity() instanceof LivingEntity living
                && (living.hasEffect(MobEffects.BLINDNESS) || living.hasEffect(MobEffects.DARKNESS))) {
            return true;
        }

        float[] shaderColor = RenderSystem.getShaderColor().clone();
        ShaderInstance previousShader = RenderSystem.getShader();
        RenderSystem.setShaderColor(1, 1, 1, 1);
        RenderSystem.depthMask(false);
        RenderSystem.disableCull();
        RenderSystem.enableBlend();
        try {
            Matrix4f view = poseStack.last().pose();
            var dimension = level.dimensionType();
            long worldDayTime = level.getDayTime();
            int dayTick = Math.floorMod(dimension.fixedTime().orElse(worldDayTime), ${SkyDaylight.ticksPerDay});
            SkyLayer.FrameTime time = new SkyLayer.FrameTime(
                    (ticks + (double) partialTick) / ${SkyDaylight.ticksPerSecond}.0, dayTick, dimension.timeOfDay(worldDayTime));
            Matrix4f rotatingView = new Matrix4f();
            double nightOpacity = time.nightOpacity();
            BufferBuilder buffer = Tesselator.getInstance().getBuilder();${background}
            for (SkyLayer.Entry entry : LAYERS) {
                float opacity = entry.period().opacity(nightOpacity);
                if (opacity <= 0) continue;
                Matrix4f layerView = view;
                if (entry.followSky()) {
                    // Vanilla's sky rotation about world +Z, relative to this layer's reference angle.
                    float rotation = (float) ((time.skyAngle() - (double) entry.referenceAngle()) * SkyMesh.TAU);
                    layerView = rotatingView.set(view).rotateZ(rotation);
                }
                entry.layer().render(buffer, layerView, time, opacity);${hasCustomSky ? `
                if (entry.layer() instanceof SkyGradientLayer) {
                    ${renderCelestials}
                }` : ""}
            }
        } finally {
            RenderSystem.defaultBlendFunc();
            RenderSystem.disableBlend();
            RenderSystem.enableCull();
            RenderSystem.depthMask(true);
            RenderSystem.setShader(() -> previousShader);
            RenderSystem.setShaderColor(shaderColor[0], shaderColor[1], shaderColor[2], shaderColor[3]);
        }

        return true;
    }

    private static void renderCelestials(BufferBuilder buffer, Matrix4f view, ClientLevel level,
                                         float partialTick, float skyAngle) {
        if (REPLACE_SUN && REPLACE_MOON) return;
        float weatherOpacity = 1 - level.getRainLevel(partialTick);
        if (weatherOpacity <= 0) return;
        view.rotateY((float) (-Math.PI / 2)).rotateX((float) (skyAngle * SkyMesh.TAU));
        int previousTexture = RenderSystem.getShaderTexture(0);
        RenderSystem.setShader(GameRenderer::getPositionTexShader);
        RenderSystem.blendFuncSeparate(GlStateManager.SourceFactor.SRC_ALPHA, GlStateManager.DestFactor.ONE,
                GlStateManager.SourceFactor.ONE, GlStateManager.DestFactor.ZERO);
        RenderSystem.setShaderColor(1, 1, 1, weatherOpacity);
        try {
            if (!REPLACE_SUN) {
                RenderSystem.setShaderTexture(0, SUN);
                drawCelestialQuad(buffer, view, 100, 30, 0, 0, 1, 1);
            }
            if (!REPLACE_MOON) {
                int phase = level.getMoonPhase();
                float u = (phase % 4) / 4.0F;
                float v = (phase / 4) / 2.0F;
                RenderSystem.setShaderTexture(0, MOON);
                drawCelestialQuad(buffer, view, -100, 20, u + 0.25F, v, u, v + 0.5F);
            }
        } finally {
            RenderSystem.setShaderTexture(0, previousTexture);
            RenderSystem.setShaderColor(1, 1, 1, 1);
            RenderSystem.defaultBlendFunc();
        }
    }

    private static void drawCelestialQuad(BufferBuilder buffer, Matrix4f view, float height, float halfSize,
                                          float left, float near, float right, float far) {
        buffer.begin(VertexFormat.Mode.QUADS, DefaultVertexFormat.POSITION_TEX);
        buffer.vertex(view, -halfSize, height, -halfSize).uv(left, near).endVertex();
        buffer.vertex(view, halfSize, height, -halfSize).uv(right, near).endVertex();
        buffer.vertex(view, halfSize, height, halfSize).uv(right, far).endVertex();
        buffer.vertex(view, -halfSize, height, halfSize).uv(left, far).endVertex();
        SkyMesh.draw(buffer);
    }
}
`;
  }

  function layerInterface(packageName) {
    const { fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd } = SkyDaylight.nightFade;
    return `package ${packageName};

import com.mojang.blaze3d.vertex.BufferBuilder;
import org.joml.Matrix4f;

interface SkyLayer {
    record Entry(SkyLayer layer, boolean followSky, DisplayPeriod period, float referenceAngle) {}

    enum DisplayPeriod {
        ${Object.keys(SkyDaylight.displayPeriods).map(period => period.toUpperCase()).join(", ")};

        float opacity(double nightOpacity) {
            return switch (this) {
                case ALL -> 1;
                case DAY -> (float) (1 - nightOpacity);
                case NIGHT -> (float) nightOpacity;
            };
        }
    }

    record FrameTime(double animationSeconds, int dayTick, float skyAngle) {
        double nightOpacity() {
            return smoothstep(${fadeInStart}, ${fadeInEnd}, dayTick) - smoothstep(${fadeOutStart}, ${fadeOutEnd}, dayTick);
        }

        private static double smoothstep(int start, int end, int tick) {
            double t = Math.max(0, Math.min(1, (double) (tick - start) / (end - start)));
            return t * t * (3 - 2 * t);
        }
    }

    void render(BufferBuilder buffer, Matrix4f view, FrameTime time, float opacity);
}
`;
  }

  const json = value => JSON.stringify(value, null, 2) + "\n";

  const matrixUniform = name => ({ name, type: "matrix4x4", count: 16,
    values: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] });

  function ringShaders(properties, shaderName) {
    const params = { ...SkyRing.uniforms(properties), RingPhase: [0], LayerOpacity: [1] };
    return {
      json: json({
        blend: { func: "add", srcrgb: "srcalpha", dstrgb: "1-srcalpha" },
        vertex: shaderName, fragment: shaderName, attributes: ["Position"], samplers: [{ name: "Sampler0" }],
        uniforms: ["ModelViewMat", "ProjMat", "RingView"].map(matrixUniform)
          .concat(Object.entries(params).map(([name, values]) => ({ name, type: "float", count: values.length, values })))
      }),
      vsh: `#version 150
in vec3 Position;
uniform mat4 ModelViewMat, ProjMat, RingView;
out vec3 vDirection;

void main() {
    gl_Position = ProjMat * ModelViewMat * RingView * vec4(Position, 1.0);
    vDirection = Position;
}
`,
      fsh: "#version 150\n" + SkyRing.fragment
    };
  }

  function auroraShaders(values, shaderName) {
    const plan = SkyAuroraMotion.plan(values);
    const pathUniforms = [];
    if (values.auroraPath && values.flowMode !== "natural") {
      pathUniforms.push({ name: "FlowTime", type: "float", count: 1, values: [0] });
    }
    if (plan) {
      pathUniforms.push({ name: "PatternScale", type: "float", count: 2, values: [1, 1] });
      plan.samples.forEach((_, i) => pathUniforms.push({
        name: `PathPoints[${i}]`, type: "float", count: 4, values: [0, 0, 0, 0]
      }));
    }
    return {
      json: json({
        blend: { func: "add", srcrgb: "one", dstrgb: "one", srcalpha: "zero", dstalpha: "one" },
        vertex: shaderName, fragment: shaderName, attributes: ["Position"], samplers: [],
        uniforms: ["ModelViewMat", "ProjMat", "AuroraView"].map(matrixUniform)
          .concat({ name: "AuroraTime", type: "float", count: 1, values: [0] },
            { name: "LayerOpacity", type: "float", count: 1, values: [1] }, pathUniforms)
      }),
      vsh: `#version 150
in vec3 Position;
uniform mat4 ModelViewMat, ProjMat, AuroraView;
out vec3 vDirection;

void main() {
    gl_Position = ProjMat * ModelViewMat * AuroraView * vec4(Position, 1.0);
    vDirection = Position;
}
`,
      fsh: `#version 150
in vec3 vDirection;
uniform float LayerOpacity;
out vec4 fragColor;
${SkyAurora.fragment(values)}
void main() {
    fragColor = vec4(aurora(vDirection${SkyAurora.isPlane(values) ? ", vec3(0.0)" : ""}) * LayerOpacity, 0.0);
}
`
    };
  }

  function modFiles(packageName, modId, projectName, effectsId, hasPlanet, hasConstellation, hasRing, replaceSky) {
    return {
      "README.md": `# ${projectName}

此 Forge 工程由天空工坊导出，需要 JDK 17 和 Gradle 8.8。首次构建需要联网下载依赖。

- 在工程目录运行 \`gradle build\`，生成的模组 JAR 位于 \`build/libs/\`。
- 运行 \`gradle runClient\`，创建开启作弊的世界。先切换旁观模式，再用以下命令进入示例维度。

\`\`\`
/gamemode spectator
/execute in ${effectsId} run tp @s 0 150 0
\`\`\`

场景类中的 LAYERS 列表按编辑器中的顺序创建图层。极光实例的着色器位于 \`src/main/resources/assets/${modId}/shaders/core/sky_workshop/\`，以对象 ID 命名。${hasPlanet ? "行星实例使用 textures/sky_workshop/ 下以对象 ID 命名的 PNG 贴图。" : ""}

${hasRing ? "星环贴图保留完整原图，裁切范围和材质参数保存在同名着色器 JSON 中。\n\n" : ""}${hasConstellation ? "星座的星星位置、颜色及连线保存在场景类中。星星自定义贴图位于 textures/sky_workshop/ 下对应的星座目录。\n\n" : ""}${replaceSky ? "天空罩使用编辑器设置的白天和夜晚配色。" : "天空背景使用游戏提供的天空色和晨昏色，在编辑器图层下方绘制原版样式的天空罩和晨昏光晕。"}各天空效果沿用各自的旋转开关、距日出时间和显示时段。图层收到的昼夜时间来自当前维度，设置了 \`fixed_time\` 的维度使用该固定时刻。

场景类的 \`REPLACE_SUN\`、\`REPLACE_MOON\` 和 \`REPLACE_CLOUDS\` 保存导出时的替换选项。相应选项为 \`true\` 时，维度跳过该项原版渲染。保留的日月使用 Minecraft 纹理、时间和当前世界月相，保留的云层遵循游戏客户端的云设置。

接入已有模组时，合并各效果、场景类和 assets 下的资源，并让导出时的 Mod ID 与实际模组一致。将目标维度类型 JSON 的 effects 字段设为 \`${effectsId}\`。
`,
      "settings.gradle": `pluginManagement {
    repositories {
        maven { url = 'https://maven.minecraftforge.net/' }
        gradlePluginPortal()
    }
}

rootProject.name = '${projectName}'
`,
      "build.gradle": `plugins {
    id 'net.minecraftforge.gradle' version '6.0.54'
}

group = '${packageName}'
version = '1.0.0'

java.toolchain.languageVersion = JavaLanguageVersion.of(17)

minecraft {
    mappings channel: 'official', version: '1.20.1'

    runs {
        client {
            workingDirectory project.file('run')
            mods {
                create('${modId}') {
                    source sourceSets.main
                }
            }
        }
    }
}

dependencies {
    minecraft 'net.minecraftforge:forge:1.20.1-47.4.10'
}

tasks.withType(JavaCompile).configureEach {
    options.encoding = 'UTF-8'
}

tasks.named('jar') {
    finalizedBy 'reobfJar'
}
`,
      "src/main/resources/META-INF/mods.toml": `modLoader = "javafml"
loaderVersion = "[47,)"
license = "All Rights Reserved"

[[mods]]
modId = "${modId}"
version = "1.0.0"
displayName = "${modId} Sky"

[[dependencies.${modId}]]
modId = "forge"
mandatory = true
versionRange = "[47,)"
ordering = "NONE"
side = "BOTH"

[[dependencies.${modId}]]
modId = "minecraft"
mandatory = true
versionRange = "[1.20.1]"
ordering = "NONE"
side = "BOTH"
`,
      "src/main/resources/pack.mcmeta": json({
        pack: { description: projectName, pack_format: 15 }
      })
    };
  }

  function generate(layers, config) {
    const errors = validate(config);
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    const { packageName, className, modId, effectsPath } = config;
    const projectName = modId + "-sky";
    const effectsId = modId + ":" + effectsPath;
    const java = "src/main/java/" + packageName.replaceAll(".", "/") + "/";
    const resources = "src/main/resources/";
    const data = resources + "data/" + modId + "/";
    const assets = resources + "assets/" + modId + "/";
    const effectsFolder = "sky_workshop/" + effectsPath + "/";
    const replacements = normalizeReplacements(config);
    const { replaceSky } = replacements;
    const hasAurora = layers.some(layer => SkyAurora.isType(layer.type));
    const hasRing = layers.some(({ type, properties }) => type === "ring" && properties.ring);
    const hasPlanet = layers.some(({ type, properties }) => type === "planet" && properties.planet && properties.planetTexture);
    const hasConstellation = layers.some(({ type, properties }) => type === "constellation" && properties.constellation &&
      properties.constellationStars.some(star => SkyConstellation.fits(star, properties.constellationRange)));
    const hasCustomSky = replaceSky && layers.some(layer => layer.type === "sky");
    const files = {
      [java + "SkyLayer.java"]: layerInterface(packageName),
      [java + "SkyMesh.java"]: ForgeSkyLayers.mesh(packageName),
      [java + "SkyWorkshopMod.java"]: `package ${packageName};

import net.minecraftforge.fml.common.Mod;

@Mod("${modId}")
public final class SkyWorkshopMod {}
`,
      ...modFiles(packageName, modId, projectName, effectsId, hasPlanet, hasConstellation, hasRing, replaceSky),
      [data + "dimension_type/" + effectsPath + ".json"]: json({
        effects: effectsId, natural: true, coordinate_scale: 1, ultrawarm: false,
        has_skylight: true, has_ceiling: false, ambient_light: 0, min_y: -64, height: 384,
        logical_height: 384, infiniburn: "#minecraft:infiniburn_overworld", piglin_safe: false,
        bed_works: true, respawn_anchor_works: false, has_raids: true,
        monster_spawn_block_light_limit: 0,
        monster_spawn_light_level: { type: "minecraft:uniform", value: { min_inclusive: 0, max_inclusive: 7 } }
      }),
      [data + "dimension/" + effectsPath + ".json"]: json({
        type: effectsId,
        generator: {
          type: "minecraft:noise", settings: "minecraft:overworld",
          biome_source: { type: "minecraft:multi_noise", preset: "minecraft:overworld" }
        }
      })
    };
    if (!replaceSky) files[java + "VanillaSkyBackground.java"] = ForgeSkyLayers.vanillaBackground(packageName);
    const instances = [];
    const addLayer = (source, { followSky = false, displayPeriod = "all", sunriseOffset } = {}) => {
      const reference = SkyDaylight.referenceAngle(sunriseOffset);
      instances.push(`new SkyLayer.Entry(${source}, ${followSky}, SkyLayer.DisplayPeriod.${(displayPeriod ?? "all").toUpperCase()}, ${reference}F)`);
    };
    const moving = layers.filter(layer => layer.type === "sine-aurora" && SkyAuroraMotion.plan(layer.properties));
    if (hasAurora) files[java + "AuroraLayer.java"] = ForgeSkyLayers.aurora(packageName, moving.length > 0);
    if (moving.length) files[java + "AuroraMotion.java"] = ForgeSkyLayers.auroraMotion(packageName, moving);
    if (hasRing) files[java + "RingLayer.java"] = ForgeSkyLayers.ring(packageName);
    if (hasPlanet) files[java + "PlanetLayer.java"] = ForgeSkyLayers.planet(packageName);
    if (hasConstellation) files[java + "ConstellationLayer.java"] = ForgeSkyLayers.constellation(packageName);
    for (const { id, type, properties } of layers) {
      if (type === "sky") {
        if (!replaceSky) continue;
        files[java + "SkyGradientLayer.java"] = ForgeSkyLayers.gradient(packageName, properties);
        addLayer("new SkyGradientLayer()");
      } else if (type === "stars") {
        files[java + "StarfieldLayer.java"] = ForgeSkyLayers.stars(packageName, properties);
        addLayer("new StarfieldLayer()", properties);
      } else if (SkyAurora.isType(type)) {
        const path = effectsFolder + id;
        const shader = modId + ":" + path;
        const motion = moving.length ? ", " + (SkyAuroraMotion.plan(properties)
          ? `AuroraMotion.path${moving.findIndex(layer => layer.id === id)}()` : "null") : "";
        addLayer(`new AuroraLayer("${shader}", ${properties.aurora && properties.opacity > 0}, ${properties.speed}${motion})`, properties);
        for (const [extension, source] of Object.entries(auroraShaders(properties, shader))) {
          files[assets + "shaders/core/" + path + "." + extension] = source;
        }
      } else if (type === "ring" && properties.ring) {
        const path = effectsFolder + id;
        const shader = modId + ":" + path;
        const texture = "textures/" + path + ".png";
        files[assets + texture] = SkyPlanet.pngBytes(SkyRing.texture(properties));
        const speed = properties.ringSpeed / 360 * properties.ringRepeat;
        addLayer(`new RingLayer("${shader}", "${modId}:${texture}", ${speed})`, properties);
        for (const [extension, source] of Object.entries(ringShaders(properties, shader))) {
          files[assets + "shaders/core/" + path + "." + extension] = source;
        }
      } else if (type === "planet" && properties.planet && properties.planetTexture) {
        const texture = "textures/" + effectsFolder + id + ".png";
        files[assets + texture] = SkyPlanet.pngBytes(properties.planetTexture);
        addLayer(`new PlanetLayer("${modId}:${texture}", ${ForgeSkyLayers.region(properties.planetRange)}, ${properties.planetTextureScale ?? 1})`, properties);
      } else if (type === "constellation" && properties.constellation) {
        const geometry = SkyConstellation.geometry(properties);
        if (!geometry.stars.some(Boolean)) continue;
        const texturePaths = new Map();
        const textureId = (texture, index) => {
          if (!texturePaths.has(texture)) {
            const path = "textures/" + effectsFolder + id + "/star-" + (index + 1) + ".png";
            texturePaths.set(texture, modId + ":" + path);
            files[assets + path] = SkyPlanet.pngBytes(texture);
          }
          return texturePaths.get(texture);
        };
        addLayer(ForgeSkyLayers.constellationInstance(geometry, textureId), properties);
      }
    }
    const source = scene(packageName, className, modId, effectsId, instances, hasAurora, hasRing, hasPlanet, hasConstellation,
      hasCustomSky, replacements);
    return { projectName, effectsId, files: { [java + className + ".java"]: source, ...files } };
  }

  globalThis.SkyExport = Object.freeze({ identity, normalizeIdentity, normalizeReplacements, validate, generate });
})();
