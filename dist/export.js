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
  const typeNames = new Set(("BufferBuilder BufferUploader DefaultVertexFormat PoseStack Tesselator VertexFormat "
    + "GlStateManager RenderSystem Camera ClientLevel DimensionSpecialEffects GameRenderer ShaderInstance Matrix4f "
    + "ResourceLocation FogType LivingEntity MobEffects Dist RegisterDimensionSpecialEffectsEvent SubscribeEvent "
    + "Mod Runnable Math Integer Objects Map PackResources Resource ResourceProvider RegisterShadersEvent IOException ByteArrayInputStream StandardCharsets Point Color Vertex Star RandomSequence").split(" "));
  const identifier = value => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(value) && !keywords.has(value);
  function validate({ packageName = "", className = "", modId = "", effectsPath = "" }) {
    const errors = {};
    if (!packageName || !packageName.split(".").every(identifier)) errors.packageName = "请输入有效的 Java 包名。";
    if (!identifier(className) || typeNames.has(className)) errors.className = "请输入有效且与渲染类型不重名的 Java 类名。";
    if (!/^[a-z][a-z0-9_]{1,63}$/.test(modId)) errors.modId = "Mod ID 需以小写字母开头，长度 2–64，仅可使用小写字母、数字和下划线。";
    if (!effectsPath || !effectsPath.split("/").every(part => /^[a-z0-9_.-]+$/.test(part) && part !== "." && part !== "..")) {
      errors.effectsPath = "请输入有效的资源路径，例如 custom_sky 或 sky/aurora。";
    }
    return errors;
  }

  function generate(values, config) {
    const errors = validate(config);
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    const v = SkyScene.normalize(values);
    const { packageName, className, modId, effectsPath } = config;
    const hex = value => "0x" + value.slice(1).toUpperCase();
    const shaderPath = "sky_workshop/" + effectsPath;
    const shaderName = modId + ":" + shaderPath;
    const matrixUniform = name => ({ name, type: "matrix4x4", count: 16,
      values: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] });
    const descriptor = JSON.stringify({
      blend: { func: "add", srcrgb: "one", dstrgb: "one", srcalpha: "zero", dstalpha: "one" },
      vertex: shaderName, fragment: shaderName, attributes: ["Position"], samplers: [],
      uniforms: ["ModelViewMat", "ProjMat", "AuroraView"].map(matrixUniform)
        .concat({ name: "AuroraTime", type: "float", count: 1, values: [0] })
    }, null, 2);
    const vertex = `#version 150
in vec3 Position;
uniform mat4 ModelViewMat, ProjMat, AuroraView;
out vec3 vDirection;

void main() {
    gl_Position = ProjMat * ModelViewMat * AuroraView * vec4(Position, 1.0);
    vDirection = Position;
}`;
    const fragment = `#version 150
in vec3 vDirection;
out vec4 fragColor;
${SkyAurora.fragment(v)}
void main() {
    fragColor = vec4(aurora(vDirection), 0.0);
}`;
    const javaTextBlock = source => '"""\n' + source.split("\n").map(line => "            " + line).join("\n") + '\n            """';
    return `package ${packageName};

import com.mojang.blaze3d.platform.GlStateManager;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.BufferUploader;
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
import net.minecraft.server.packs.PackResources;
import net.minecraft.server.packs.resources.Resource;
import net.minecraft.server.packs.resources.ResourceProvider;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.level.material.FogType;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RegisterDimensionSpecialEffectsEvent;
import net.minecraftforge.client.event.RegisterShadersEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.joml.Matrix4f;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Objects;

/**
 * Minecraft 1.20.1 · Forge 47.x · Java 17
 * Set "effects": "${modId}:${effectsPath}" in the target dimension type JSON.
 */
@Mod.EventBusSubscriber(modid = "${modId}", value = Dist.CLIENT, bus = Mod.EventBusSubscriber.Bus.MOD)
public final class ${className} extends DimensionSpecialEffects.OverworldEffects {
    private static final ResourceLocation EFFECTS_ID = Objects.requireNonNull(ResourceLocation.tryParse("${modId}:${effectsPath}"));
    private static final boolean AURORA_ENABLED = ${v.aurora && v.opacity > 0};
    private static final double AURORA_SPEED = ${v.speed};
    private static final ResourceLocation AURORA_SHADER_ID = Objects.requireNonNull(ResourceLocation.tryParse("${shaderName}"));
    private static final String AURORA_SHADER_JSON = ${javaTextBlock(descriptor)};
    private static final String AURORA_VERTEX_SHADER = ${javaTextBlock(vertex)};
    private static final String AURORA_FRAGMENT_SHADER = ${javaTextBlock(fragment)};
    private static ShaderInstance auroraShader;
    private static final boolean STARS_ENABLED = ${v.stars};
    private static final Color STAR_COLOR = Color.rgb(${hex(v.starColor)});
    private static final int STAR_COUNT = ${v.count};
    private static final double STAR_BRIGHTNESS = ${v.brightness};
    private static final double STAR_SIZE = ${v.size};
    private static final double TWINKLE = ${v.twinkle};
    private static final int STAR_SEED = ${v.seed};

    private static final Color ZENITH = Color.rgb(${hex(v.zenith)});
    private static final Color HORIZON = Color.rgb(${hex(v.horizon)});
    private static final Color NADIR = Color.rgb(${hex(v.nadir)});
    private static final double DEG = Math.PI / 180;
    private static final double TAU = Math.PI * 2;
    private static final int SKY_BANDS = 24;
    private static final int SKY_SLICES = 64;

    private final Vertex[][] sky = buildSky();
    private final Star[] stars = STARS_ENABLED && STAR_BRIGHTNESS > 0 ? buildStars() : new Star[0];
    private ${className}() {
    }

    @SubscribeEvent
    public static void register(RegisterDimensionSpecialEffectsEvent event) {
        event.register(EFFECTS_ID, new ${className}());
    }

    @SubscribeEvent
    public static void registerAuroraShader(RegisterShadersEvent event) throws IOException {
        if (!AURORA_ENABLED) return;
        ResourceLocation baseShader = Objects.requireNonNull(ResourceLocation.tryParse("shaders/core/position_color.json"));
        PackResources source = event.getResourceProvider().getResourceOrThrow(baseShader).source();
        ResourceProvider shaders = ResourceProvider.fromMap(Map.of(
                shaderResource(".json"), shaderSource(source, AURORA_SHADER_JSON),
                shaderResource(".vsh"), shaderSource(source, AURORA_VERTEX_SHADER),
                shaderResource(".fsh"), shaderSource(source, AURORA_FRAGMENT_SHADER)
        ));
        event.registerShader(new ShaderInstance(shaders, AURORA_SHADER_ID, DefaultVertexFormat.POSITION),
                shader -> auroraShader = shader);
    }

    private static ResourceLocation shaderResource(String extension) {
        return Objects.requireNonNull(ResourceLocation.tryBuild(
                AURORA_SHADER_ID.getNamespace(), "shaders/core/" + AURORA_SHADER_ID.getPath() + extension));
    }

    private static Resource shaderSource(PackResources pack, String source) {
        byte[] bytes = source.getBytes(StandardCharsets.UTF_8);
        return new Resource(pack, () -> new ByteArrayInputStream(bytes));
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
        RenderSystem.setShader(GameRenderer::getPositionColorShader);
        RenderSystem.depthMask(false);
        RenderSystem.disableCull();
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        try {
            Matrix4f modelView = poseStack.last().pose();
            double time = (ticks + (double) partialTick) / 20.0;
            BufferBuilder buffer = Tesselator.getInstance().getBuilder();
            buffer.begin(VertexFormat.Mode.TRIANGLES, DefaultVertexFormat.POSITION_COLOR);
            drawSky(buffer, modelView);
            drawStars(buffer, modelView, time);
            BufferUploader.drawWithShader(buffer.end());
            if (auroraShader != null) drawAurora(buffer, modelView, time);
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

    private static Vertex[][] buildSky() {
        Vertex[][] mesh = new Vertex[SKY_BANDS + 1][SKY_SLICES + 1];
        for (int row = 0; row <= SKY_BANDS; row++) {
            double elevation = Math.PI * ((double) row / SKY_BANDS - 0.5);
            double y = Math.sin(elevation);
            Color color = y > 0 ? HORIZON.mix(ZENITH, Math.pow(y, 0.56))
                    : HORIZON.mix(NADIR, Math.pow(-y, 0.35));
            for (int slice = 0; slice <= SKY_SLICES; slice++) {
                mesh[row][slice] = new Vertex(point(TAU * slice / SKY_SLICES, elevation, 96), color, 1);
            }
        }
        return mesh;
    }

    private void drawSky(BufferBuilder buffer, Matrix4f matrix) {
        for (int row = 0; row < SKY_BANDS; row++) {
            for (int slice = 0; slice < SKY_SLICES; slice++) {
                quad(buffer, matrix, sky[row][slice], sky[row][slice + 1],
                        sky[row + 1][slice + 1], sky[row + 1][slice]);
            }
        }
    }

    private void drawAurora(BufferBuilder buffer, Matrix4f modelView, double time) {
        ShaderInstance shader = auroraShader;
        shader.safeGetUniform("AuroraView").set(modelView);
        shader.safeGetUniform("AuroraTime").set((float) (time * AURORA_SPEED));
        RenderSystem.setShader(() -> shader);
        RenderSystem.blendFuncSeparate(GlStateManager.SourceFactor.ONE, GlStateManager.DestFactor.ONE,
                GlStateManager.SourceFactor.ZERO, GlStateManager.DestFactor.ONE);
        buffer.begin(VertexFormat.Mode.TRIANGLES, DefaultVertexFormat.POSITION);
        for (int row = 0; row < SKY_BANDS; row++) {
            for (int slice = 0; slice < SKY_SLICES; slice++) {
                Point a = sky[row][slice].point;
                Point b = sky[row][slice + 1].point;
                Point c = sky[row + 1][slice + 1].point;
                Point d = sky[row + 1][slice].point;
                emitPosition(buffer, a);
                emitPosition(buffer, b);
                emitPosition(buffer, c);
                emitPosition(buffer, a);
                emitPosition(buffer, c);
                emitPosition(buffer, d);
            }
        }
        BufferUploader.drawWithShader(buffer.end());
    }

    private static void emitPosition(BufferBuilder buffer, Point point) {
        buffer.vertex(point.x, point.y, point.z).endVertex();
    }

    private static Star[] buildStars() {
        Star[] field = new Star[STAR_COUNT];
        RandomSequence random = new RandomSequence(STAR_SEED);
        for (int index = 0; index < field.length; index++) {
            double angle = TAU * random.next();
            double elevation = Math.asin(-0.10 + 1.10 * random.next());
            double scale = 0.38 + 1.5 * Math.pow(random.next(), 3);
            double energy = 0.28 + 0.72 * Math.pow(random.next(), 1.6);
            double phase = TAU * random.next();
            double extent = 94 * STAR_SIZE * DEG * scale;
            Point center = point(angle, elevation, 94);
            Point east = new Point(Math.cos(angle) * extent, 0, Math.sin(angle) * extent);
            Point up = point(angle, elevation + Math.PI / 2, extent);
            Point[] rim = {center.offset(up, 1), center.offset(east, 1),
                    center.offset(up, -1), center.offset(east, -1)};
            field[index] = new Star(center, rim, energy, phase);
        }
        return field;
    }

    private void drawStars(BufferBuilder buffer, Matrix4f matrix, double time) {
        for (Star star : stars) {
            double pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + star.phase);
            double alpha = STAR_BRIGHTNESS * star.energy * (1 - TWINKLE * pulse);
            for (int i = 0; i < 4; i++) {
                emit(buffer, matrix, star.center, STAR_COLOR, alpha);
                emit(buffer, matrix, star.rim[i], STAR_COLOR, 0);
                emit(buffer, matrix, star.rim[(i + 1) % 4], STAR_COLOR, 0);
            }
        }
    }

    private static Point point(double angle, double elevation, double radius) {
        return new Point(Math.sin(angle) * Math.cos(elevation) * radius, Math.sin(elevation) * radius,
                -Math.cos(angle) * Math.cos(elevation) * radius);
    }

    private static double clamp(double value, double min, double max) {
        return Math.min(max, Math.max(min, value));
    }

    private static void quad(BufferBuilder buffer, Matrix4f matrix, Vertex a, Vertex b, Vertex c, Vertex d) {
        emit(buffer, matrix, a.point, a.color, a.alpha);
        emit(buffer, matrix, b.point, b.color, b.alpha);
        emit(buffer, matrix, c.point, c.color, c.alpha);
        emit(buffer, matrix, a.point, a.color, a.alpha);
        emit(buffer, matrix, c.point, c.color, c.alpha);
        emit(buffer, matrix, d.point, d.color, d.alpha);
    }

    private static void emit(BufferBuilder buffer, Matrix4f matrix, Point point, Color color, double alpha) {
        emit(buffer, matrix, (float) point.x, (float) point.y, (float) point.z, color, alpha);
    }

    private static void emit(BufferBuilder buffer, Matrix4f matrix, float x, float y, float z, Color color, double alpha) {
        buffer.vertex(matrix, x, y, z)
                .color((float) color.red, (float) color.green, (float) color.blue, (float) clamp(alpha, 0, 1))
                .endVertex();
    }

    private record Point(double x, double y, double z) {
        Point offset(Point delta, int direction) {
            return new Point(x + direction * delta.x, y + direction * delta.y, z + direction * delta.z);
        }
    }

    private record Color(double red, double green, double blue) {
        static Color rgb(int rgb) {
            return new Color(((rgb >> 16) & 255) / 255.0, ((rgb >> 8) & 255) / 255.0, (rgb & 255) / 255.0);
        }

        Color mix(Color to, double t) {
            return new Color(red + (to.red - red) * t, green + (to.green - green) * t, blue + (to.blue - blue) * t);
        }
    }

    private record Vertex(Point point, Color color, double alpha) {}
    private record Star(Point center, Point[] rim, double energy, double phase) {}
    private static final class RandomSequence {
        private int state;

        RandomSequence(int seed) {
            this.state = seed;
        }

        double next() {
            state = state * 1664525 + 1013904223;
            return Integer.toUnsignedLong(state) / 4294967296.0;
        }
    }
}
`.replace(/\n/g, "\r\n");
  }

  globalThis.SkyExport = Object.freeze({ identity, validate, generate });
})();
