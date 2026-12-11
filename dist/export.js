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
  const typeNames = new Set(("AuroraLayer PlanetLayer SkyGradientLayer StarfieldLayer SkyLayer SkyMesh SkyWorkshopMod "
    + "BufferBuilder BufferUploader DefaultVertexFormat PoseStack Tesselator VertexFormat GlStateManager "
    + "RenderSystem Camera ClientLevel DimensionSpecialEffects GameRenderer ShaderInstance Matrix4f ResourceLocation "
    + "FogType LivingEntity MobEffects Dist RegisterDimensionSpecialEffectsEvent SubscribeEvent Mod Runnable Math "
    + "Integer List Objects RegisterShadersEvent IOException Point Color String Override").toLowerCase().split(" "));
  const identifier = value => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(value) && !keywords.has(value);
  const windowsDevice = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i;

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

  function scene(packageName, className, modId, effectsId, hasPlanet) {
    return `package ${packageName};

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.Tesselator;
import net.minecraft.client.Camera;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.DimensionSpecialEffects;
import net.minecraft.client.renderer.ShaderInstance;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.level.material.FogType;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RegisterDimensionSpecialEffectsEvent;
import net.minecraftforge.client.event.RegisterShadersEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.joml.Matrix4f;

import java.io.IOException;
import java.util.List;
import java.util.Objects;

@Mod.EventBusSubscriber(modid = "${modId}", value = Dist.CLIENT, bus = Mod.EventBusSubscriber.Bus.MOD)
public final class ${className} extends DimensionSpecialEffects.OverworldEffects {
    private static final ResourceLocation EFFECTS_ID = Objects.requireNonNull(ResourceLocation.tryParse("${effectsId}"));

    private final List<SkyLayer> layers = List.of(
            new SkyGradientLayer(),
            new StarfieldLayer(),
            new AuroraLayer()${hasPlanet ? ",\n            new PlanetLayer()" : ""}
    );

    private ${className}() {}

    @SubscribeEvent
    public static void register(RegisterDimensionSpecialEffectsEvent event) {
        event.register(EFFECTS_ID, new ${className}());
    }

    @SubscribeEvent
    public static void registerShaders(RegisterShadersEvent event) throws IOException {
        AuroraLayer.registerShader(event);
    }

    @Override
    public boolean renderSky(ClientLevel level, int ticks, float partialTick, PoseStack poseStack,
                             Camera camera, Matrix4f projectionMatrix, boolean isFoggy, Runnable setupFog) {
        if (isFoggy || camera.getFluidInCamera() != FogType.NONE
                || camera.getEntity() instanceof LivingEntity living
                && (living.hasEffect(MobEffects.BLINDNESS) || living.hasEffect(MobEffects.DARKNESS))) {
            return false;
        }

        setupFog.run();
        float[] shaderColor = RenderSystem.getShaderColor().clone();
        ShaderInstance previousShader = RenderSystem.getShader();
        RenderSystem.setShaderColor(1, 1, 1, 1);
        RenderSystem.depthMask(false);
        RenderSystem.disableCull();
        RenderSystem.enableBlend();
        try {
            Matrix4f view = poseStack.last().pose();
            double time = (ticks + (double) partialTick) / 20.0;
            BufferBuilder buffer = Tesselator.getInstance().getBuilder();
            for (SkyLayer layer : layers) {
                layer.render(buffer, view, time);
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
}
`;
  }

  function layerInterface(packageName) {
    return `package ${packageName};

import com.mojang.blaze3d.vertex.BufferBuilder;
import org.joml.Matrix4f;

interface SkyLayer {
    void render(BufferBuilder buffer, Matrix4f view, double time);
}
`;
  }

  const json = value => JSON.stringify(value, null, 2) + "\n";

  function auroraShaders(values, shaderName) {
    const matrixUniform = name => ({ name, type: "matrix4x4", count: 16,
      values: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] });
    return {
      json: json({
        blend: { func: "add", srcrgb: "one", dstrgb: "one", srcalpha: "zero", dstalpha: "one" },
        vertex: shaderName, fragment: shaderName, attributes: ["Position"], samplers: [],
        uniforms: ["ModelViewMat", "ProjMat", "AuroraView"].map(matrixUniform)
          .concat({ name: "AuroraTime", type: "float", count: 1, values: [0] })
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
out vec4 fragColor;
${SkyAurora.fragment(values)}
void main() {
    fragColor = vec4(aurora(vDirection), 0.0);
}
`
    };
  }

  function modFiles(packageName, modId, projectName, effectsId, hasPlanet) {
    return {
      "README.md": `# ${projectName}

此 Forge 工程由天空工坊导出，需要 JDK 17 和 Gradle 8.8。首次构建需要联网下载依赖。

- 在工程目录运行 \`gradle build\`，生成的模组 JAR 位于 \`build/libs/\`。
- 运行 \`gradle runClient\`，创建开启作弊的世界。先切换旁观模式，再用以下命令进入示例维度。

\`\`\`
/gamemode spectator
/execute in ${effectsId} run tp @s 0 150 0
\`\`\`

场景类中的 layers 列表决定绘制顺序。天空渐变、星空和极光各有一个 Java 文件。极光的着色器位于 \`src/main/resources/assets/${modId}/shaders/core/\`。${hasPlanet ? "行星图层使用 textures/sky_workshop/ 下的 PNG 贴图。" : ""}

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

  function generate(values, config) {
    const errors = validate(config);
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    const v = SkyScene.normalize(values);
    const { packageName, className, modId, effectsPath } = config;
    const projectName = modId + "-sky";
    const effectsId = modId + ":" + effectsPath;
    const java = "src/main/java/" + packageName.replaceAll(".", "/") + "/";
    const resources = "src/main/resources/";
    const data = resources + "data/" + modId + "/";
    const shaderPath = "sky_workshop/" + effectsPath;
    const shaderName = modId + ":" + shaderPath;
    const shaders = resources + "assets/" + modId + "/shaders/core/" + shaderPath;
    const hasPlanet = Boolean(v.planet && v.planetTexture);
    const files = {
      [java + className + ".java"]: scene(packageName, className, modId, effectsId, hasPlanet),
      [java + "SkyGradientLayer.java"]: ForgeSkyLayers.gradient(packageName, v),
      [java + "StarfieldLayer.java"]: ForgeSkyLayers.stars(packageName, v),
      [java + "AuroraLayer.java"]: ForgeSkyLayers.aurora(packageName, v, shaderName),
      [java + "SkyLayer.java"]: layerInterface(packageName),
      [java + "SkyMesh.java"]: ForgeSkyLayers.mesh(packageName),
      [java + "SkyWorkshopMod.java"]: `package ${packageName};

import net.minecraftforge.fml.common.Mod;

@Mod("${modId}")
public final class SkyWorkshopMod {}
`,
      ...modFiles(packageName, modId, projectName, effectsId, hasPlanet),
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
    for (const [extension, source] of Object.entries(auroraShaders(v, shaderName))) {
      files[shaders + "." + extension] = source;
    }
    if (hasPlanet) {
      const texture = "textures/" + shaderPath + "/planet.png";
      files[java + "PlanetLayer.java"] = ForgeSkyLayers.planet(packageName, v, modId + ":" + texture);
      files[resources + "assets/" + modId + "/" + texture] = SkyPlanet.pngBytes(v.planetTexture);
    }
    return { projectName, effectsId, files };
  }

  globalThis.SkyExport = Object.freeze({ identity, validate, generate });
})();
