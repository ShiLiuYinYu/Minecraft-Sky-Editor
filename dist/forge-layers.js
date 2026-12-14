(() => {
  "use strict";

  const hex = value => "0x" + value.slice(1).toUpperCase();
  const point = coordinates => "new Point(" + coordinates.join(", ") + ")";

  function region(range) {
    const { axis, north, east, start, sweep, inner, outer } = SkyRange.region(range);
    return "new Region(" + [point(axis), point(north), point(east), start, sweep, inner, outer].join(", ") + ")";
  }

  function gradient(packageName, values) {
    return `package ${packageName};

import com.mojang.blaze3d.vertex.BufferBuilder;
import org.joml.Matrix4f;

import ${packageName}.SkyMesh.Color;
import ${packageName}.SkyMesh.Point;

final class SkyGradientLayer implements SkyLayer {
    private static final Color[] DAY = gradient(Color.rgb(${hex(values.dayZenith)}),
            Color.rgb(${hex(values.dayHorizon)}), Color.rgb(${hex(values.dayNadir)}));
    private static final Color[] NIGHT = gradient(Color.rgb(${hex(values.zenith)}),
            Color.rgb(${hex(values.horizon)}), Color.rgb(${hex(values.nadir)}));

    private static Color[] gradient(Color zenith, Color horizon, Color nadir) {
        Color[] colors = new Color[SkyMesh.BANDS + 1];
        for (int row = 0; row < colors.length; row++) {
            double y = Math.sin(SkyMesh.elevation(row));
            colors[row] = y > 0 ? horizon.mix(zenith, Math.pow(y, 0.56))
                    : horizon.mix(nadir, Math.pow(-y, 0.35));
        }
        return colors;
    }

    @Override
    public void render(BufferBuilder buffer, Matrix4f view, FrameTime time, float opacity) {
        double night = time.nightOpacity();
        SkyMesh.beginColor(buffer);
        Color lower = DAY[0].mix(NIGHT[0], night);
        for (int row = 0; row < SkyMesh.BANDS; row++) {
            Color upper = DAY[row + 1].mix(NIGHT[row + 1], night);
            for (int slice = 0; slice < SkyMesh.SLICES; slice++) {
                Point a = SkyMesh.DOME[row][slice];
                Point b = SkyMesh.DOME[row][slice + 1];
                Point c = SkyMesh.DOME[row + 1][slice + 1];
                Point d = SkyMesh.DOME[row + 1][slice];
                SkyMesh.emit(buffer, view, a, lower, 1);
                SkyMesh.emit(buffer, view, b, lower, 1);
                SkyMesh.emit(buffer, view, c, upper, 1);
                SkyMesh.emit(buffer, view, a, lower, 1);
                SkyMesh.emit(buffer, view, c, upper, 1);
                SkyMesh.emit(buffer, view, d, upper, 1);
            }
            lower = upper;
        }
        SkyMesh.draw(buffer);
    }
}
`;
  }

  function vanillaBackground(packageName) {
    return `package ${packageName};

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.VertexFormat;
import net.minecraft.client.Camera;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.FogRenderer;
import net.minecraft.client.renderer.GameRenderer;
import net.minecraft.util.Mth;
import org.joml.Matrix4f;

final class VanillaSkyBackground {
    private VanillaSkyBackground() {}

    static void render(BufferBuilder buffer, Matrix4f view, ClientLevel level, Camera camera, float partialTick) {
        var color = level.getSkyColor(camera.getPosition(), partialTick);
        FogRenderer.levelFogColor();
        RenderSystem.defaultBlendFunc();
        drawDisc(buffer, view, 16, (float) color.x, (float) color.y, (float) color.z);

        float[] glow = level.effects().getSunriseColor(level.getTimeOfDay(partialTick), partialTick);
        if (glow == null) return;

        // Center the glow to the east at dawn and to the west at dusk.
        float direction = Mth.sin(level.getSunAngle(partialTick)) < 0 ? -Mth.HALF_PI : Mth.HALF_PI;
        Matrix4f glowView = new Matrix4f(view).rotateX(Mth.HALF_PI).rotateZ(direction);
        RenderSystem.setShader(GameRenderer::getPositionColorShader);
        buffer.begin(VertexFormat.Mode.TRIANGLE_FAN, DefaultVertexFormat.POSITION_COLOR);
        buffer.vertex(glowView, 0, 100, 0).color(glow[0], glow[1], glow[2], glow[3]).endVertex();
        for (int segment = 0; segment <= 16; segment++) {
            float angle = Mth.TWO_PI * segment / 16;
            float vertical = Mth.cos(angle);
            buffer.vertex(glowView, 120 * Mth.sin(angle), 120 * vertical, -40 * vertical * glow[3])
                    .color(glow[0], glow[1], glow[2], 0).endVertex();
        }
        SkyMesh.draw(buffer);
    }

    static void renderBelowHorizon(BufferBuilder buffer, Matrix4f view, ClientLevel level, float partialTick) {
        var player = Minecraft.getInstance().player;
        if (player != null && player.getEyePosition(partialTick).y < level.getLevelData().getHorizonHeight(level)) {
            drawDisc(buffer, view, -4, 0, 0, 0);
        }
    }

    private static void drawDisc(BufferBuilder buffer, Matrix4f view, float height, float red, float green, float blue) {
        RenderSystem.setShader(GameRenderer::getPositionShader);
        RenderSystem.setShaderColor(red, green, blue, 1);
        buffer.begin(VertexFormat.Mode.TRIANGLE_FAN, DefaultVertexFormat.POSITION);
        buffer.vertex(view, 0, height, 0).endVertex();
        float radiusX = Math.copySign(512, height);
        for (int segment = 0; segment <= 8; segment++) {
            float angle = Mth.PI * (segment - 4) / 4;
            buffer.vertex(view, radiusX * Mth.cos(angle), height, 512 * Mth.sin(angle)).endVertex();
        }
        SkyMesh.draw(buffer);
        RenderSystem.setShaderColor(1, 1, 1, 1);
    }
}
`;
  }

  function stars(packageName, values) {
    return `package ${packageName};

import com.mojang.blaze3d.vertex.BufferBuilder;
import org.joml.Matrix4f;

import ${packageName}.SkyMesh.Color;
import ${packageName}.SkyMesh.Point;
import ${packageName}.SkyMesh.Region;

final class StarfieldLayer implements SkyLayer {
    private static final boolean ENABLED = ${values.stars};
    private static final Color COLOR = Color.rgb(${hex(values.starColor)});
    private static final int COUNT = ${values.count};
    private static final double BRIGHTNESS = ${values.brightness};
    private static final double SIZE = ${values.size};
    private static final double TWINKLE = ${values.twinkle};
    private static final int SEED = ${values.seed};
    private static final Region RANGE = ${region(values.starRange)};

    private final Star[] stars = ENABLED && BRIGHTNESS > 0 && RANGE.inner() < RANGE.outer() ? buildStars() : new Star[0];

    private static Star[] buildStars() {
        Star[] field = new Star[COUNT];
        RandomSequence random = new RandomSequence(SEED);
        for (int index = 0; index < field.length; index++) {
            double along = random.next();
            double angle = RANGE.start() + along * RANGE.sweep();
            double near = Math.cos(RANGE.inner());
            double far = Math.cos(RANGE.outer());
            double distance = Math.acos(Math.max(-1, Math.min(1, far + (near - far) * random.next())));
            double scale = 0.38 + 1.5 * Math.pow(random.next(), 3);
            double energy = 0.28 + 0.72 * Math.pow(random.next(), 1.6);
            double phase = SkyMesh.TAU * random.next();
            double margin = Math.min(RANGE.inner() > 0 ? distance - RANGE.inner() : Math.PI,
                    RANGE.outer() < Math.PI ? RANGE.outer() - distance : Math.PI);
            if (RANGE.sweep() < SkyMesh.TAU) {
                double bearingMargin = Math.min(Math.min(along, 1 - along) * RANGE.sweep(), Math.PI / 2);
                margin = Math.min(margin, Math.asin(Math.sin(distance) * Math.sin(bearingMargin)));
            }
            double extent = 94 * Math.min(Math.toRadians(SIZE) * scale, Math.max(0, margin));
            Point center = RANGE.at(angle, distance, 94);
            Point east = RANGE.east().scale(Math.cos(angle)).offset(RANGE.north(), -Math.sin(angle)).scale(extent);
            Point up = RANGE.axis().scale(Math.sin(distance)).offset(RANGE.radial(angle), -Math.cos(distance)).scale(extent);
            Point[] rim = {center.offset(up, 1), center.offset(east, 1),
                    center.offset(up, -1), center.offset(east, -1)};
            field[index] = new Star(center, rim, energy, phase);
        }
        return field;
    }

    @Override
    public void render(BufferBuilder buffer, Matrix4f view, FrameTime time, float opacity) {
        if (stars.length == 0) return;

        SkyMesh.beginColor(buffer);
        for (Star star : stars) {
            double pulse = 0.5 + 0.5 * Math.sin(time.animationSeconds() * 2.4 + star.phase);
            double alpha = BRIGHTNESS * star.energy * (1 - TWINKLE * pulse) * opacity;
            for (int i = 0; i < star.rim.length; i++) {
                SkyMesh.emit(buffer, view, star.center, COLOR, alpha);
                SkyMesh.emit(buffer, view, star.rim[i], COLOR, 0);
                SkyMesh.emit(buffer, view, star.rim[(i + 1) % star.rim.length], COLOR, 0);
            }
        }
        SkyMesh.draw(buffer);
    }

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
`;
  }

  function aurora(packageName) {
    return `package ${packageName};

import com.mojang.blaze3d.platform.GlStateManager;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.VertexFormat;
import net.minecraft.client.renderer.ShaderInstance;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.client.event.RegisterShadersEvent;
import org.joml.Matrix4f;

import java.io.IOException;
import java.util.Objects;

import ${packageName}.SkyMesh.Point;

final class AuroraLayer implements SkyLayer {
    private final ResourceLocation shaderId;
    private final boolean enabled;
    private final double speed;
    private ShaderInstance shader;

    AuroraLayer(String shaderId, boolean enabled, double speed) {
        this.shaderId = Objects.requireNonNull(ResourceLocation.tryParse(shaderId));
        this.enabled = enabled;
        this.speed = speed;
    }

    void registerShader(RegisterShadersEvent event) throws IOException {
        if (enabled) {
            event.registerShader(new ShaderInstance(event.getResourceProvider(), shaderId, DefaultVertexFormat.POSITION),
                    loaded -> shader = loaded);
        }
    }

    @Override
    public void render(BufferBuilder buffer, Matrix4f view, FrameTime time, float opacity) {
        ShaderInstance activeShader = shader;
        if (activeShader == null) return;

        activeShader.safeGetUniform("AuroraView").set(view);
        activeShader.safeGetUniform("AuroraTime").set((float) (time.animationSeconds() * speed));
        activeShader.safeGetUniform("LayerOpacity").set(opacity);
        RenderSystem.setShader(() -> activeShader);
        RenderSystem.blendFuncSeparate(GlStateManager.SourceFactor.ONE, GlStateManager.DestFactor.ONE,
                GlStateManager.SourceFactor.ZERO, GlStateManager.DestFactor.ONE);

        buffer.begin(VertexFormat.Mode.TRIANGLES, DefaultVertexFormat.POSITION);
        for (int row = 0; row < SkyMesh.BANDS; row++) {
            for (int slice = 0; slice < SkyMesh.SLICES; slice++) {
                Point a = SkyMesh.DOME[row][slice];
                Point b = SkyMesh.DOME[row][slice + 1];
                Point c = SkyMesh.DOME[row + 1][slice + 1];
                Point d = SkyMesh.DOME[row + 1][slice];
                emit(buffer, a);
                emit(buffer, b);
                emit(buffer, c);
                emit(buffer, a);
                emit(buffer, c);
                emit(buffer, d);
            }
        }
        SkyMesh.draw(buffer);
    }

    private static void emit(BufferBuilder buffer, Point point) {
        buffer.vertex(point.x(), point.y(), point.z()).endVertex();
    }
}
`;
  }

  function planet(packageName) {
    return `package ${packageName};

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.VertexFormat;
import net.minecraft.client.renderer.GameRenderer;
import net.minecraft.resources.ResourceLocation;
import org.joml.Matrix4f;

import java.util.Objects;

import ${packageName}.SkyMesh.Point;
import ${packageName}.SkyMesh.Region;

final class PlanetLayer implements SkyLayer {
    private static final int RINGS = ${SkyPlanet.rings};
    private static final int SLICES = ${SkyPlanet.slices};
    private final ResourceLocation texture;
    private final Vertex[][] disk = new Vertex[RINGS + 1][SLICES + 1];

    PlanetLayer(String textureId, Region range, double textureScale) {
        texture = Objects.requireNonNull(ResourceLocation.tryParse(textureId));
        for (int row = 0; row <= RINGS; row++) {
            double fraction = (double) row / RINGS;
            for (int slice = 0; slice <= SLICES; slice++) {
                double angle = SkyMesh.TAU * slice / SLICES;
                double x = Math.sin(angle);
                double y = Math.cos(angle);
                double radial = fraction * Math.min(1.0, textureScale / Math.max(Math.abs(x), Math.abs(y)));
                Point point = range.at(angle, range.outer() * radial, ${SkyPlanet.radius});
                disk[row][slice] = new Vertex(point, (float) (0.5 + x * radial * 0.5 / textureScale),
                        (float) (0.5 + y * radial * 0.5 / textureScale));
            }
        }
    }

    @Override
    public void render(BufferBuilder buffer, Matrix4f view, FrameTime time, float opacity) {
        int previousTexture = RenderSystem.getShaderTexture(0);
        RenderSystem.setShaderTexture(0, texture);
        RenderSystem.setShader(GameRenderer::getPositionTexShader);
        RenderSystem.defaultBlendFunc();
        RenderSystem.setShaderColor(1, 1, 1, opacity);
        try {
            buffer.begin(VertexFormat.Mode.TRIANGLES, DefaultVertexFormat.POSITION_TEX);
            for (int row = 0; row < RINGS; row++) {
                for (int slice = 0; slice < SLICES; slice++) {
                    Vertex a = disk[row][slice];
                    Vertex b = disk[row][slice + 1];
                    Vertex c = disk[row + 1][slice + 1];
                    Vertex d = disk[row + 1][slice];
                    a.emit(buffer, view);
                    b.emit(buffer, view);
                    c.emit(buffer, view);
                    a.emit(buffer, view);
                    c.emit(buffer, view);
                    d.emit(buffer, view);
                }
            }
            SkyMesh.draw(buffer);
        } finally {
            RenderSystem.setShaderTexture(0, previousTexture);
            RenderSystem.setShaderColor(1, 1, 1, 1);
        }
    }

    private record Vertex(Point point, float u, float v) {
        void emit(BufferBuilder buffer, Matrix4f view) {
            buffer.vertex(view, (float) point.x(), (float) point.y(), (float) point.z()).uv(u, v).endVertex();
        }
    }
}
`;
  }

  function constellationInstance({ stars, links }, textureId) {
    const members = stars.map((star, index) => {
      if (!star) return "null";
      const texture = star.texture ? '"' + textureId(star.texture, index) + '"' : "null";
      const args = [point(star.center), point(star.right), point(star.down), hex(star.color), texture];
      return "new ConstellationLayer.Star(" + args.join(", ") + ")";
    });
    const pairs = btoa(String.fromCharCode(...links.flat()));
    return `new ConstellationLayer(new ConstellationLayer.Star[]{
                ${members.join(",\n                ")}
            }, "${pairs}")`;
  }

  function constellation(packageName) {
    return `package ${packageName};

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.VertexFormat;
import net.minecraft.client.renderer.GameRenderer;
import net.minecraft.resources.ResourceLocation;
import org.joml.Matrix4f;

import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import ${packageName}.SkyMesh.Color;
import ${packageName}.SkyMesh.Point;

final class ConstellationLayer implements SkyLayer {
    private static final Color LINE_COLOR = Color.rgb(0xFFFFFF);
    private final Star[] stars;
    private final byte[] links;
    private final List<Star> solid = new ArrayList<>();
    private final Map<ResourceLocation, List<Star>> materials = new LinkedHashMap<>();

    ConstellationLayer(Star[] stars, String encodedLinks) {
        this.stars = stars;
        links = Base64.getDecoder().decode(encodedLinks);
        for (Star star : stars) {
            if (star == null) continue;
            if (star.texture == null) solid.add(star);
            else materials.computeIfAbsent(star.texture, key -> new ArrayList<>()).add(star);
        }
    }

    @Override
    public void render(BufferBuilder buffer, Matrix4f view, FrameTime time, float opacity) {
        if (links.length > 0) {
            SkyMesh.beginColor(buffer, VertexFormat.Mode.DEBUG_LINES);
            for (byte index : links) {
                SkyMesh.emit(buffer, view, stars[index].center, LINE_COLOR, ${SkyConstellation.lineOpacity} * opacity);
            }
            SkyMesh.draw(buffer);
        }
        if (!solid.isEmpty()) {
            SkyMesh.beginColor(buffer, VertexFormat.Mode.QUADS);
            for (Star star : solid) {
                star.drawSolid(buffer, view, 1, ${SkyConstellation.haloOpacity} * opacity);
                star.drawSolid(buffer, view, ${SkyConstellation.coreScale}, opacity);
            }
            SkyMesh.draw(buffer);
        }
        if (materials.isEmpty()) return;

        int previousTexture = RenderSystem.getShaderTexture(0);
        RenderSystem.setShader(GameRenderer::getPositionTexShader);
        RenderSystem.defaultBlendFunc();
        RenderSystem.setShaderColor(1, 1, 1, opacity);
        try {
            for (var material : materials.entrySet()) {
                RenderSystem.setShaderTexture(0, material.getKey());
                buffer.begin(VertexFormat.Mode.QUADS, DefaultVertexFormat.POSITION_TEX);
                for (Star star : material.getValue()) star.drawTexture(buffer, view);
                SkyMesh.draw(buffer);
            }
        } finally {
            RenderSystem.setShaderTexture(0, previousTexture);
            RenderSystem.setShaderColor(1, 1, 1, 1);
        }
    }

    record Star(Point center, Point right, Point down, Color color, ResourceLocation texture) {
        private static final int[][] CORNERS = {{-1, -1}, {1, -1}, {1, 1}, {-1, 1}};

        Star(Point center, Point right, Point down, int rgb, String texture) {
            this(center, right, down, Color.rgb(rgb), texture == null ? null : ResourceLocation.tryParse(texture));
        }

        void drawSolid(BufferBuilder buffer, Matrix4f view, double scale, double opacity) {
            for (int[] corner : CORNERS) {
                Point position = center.offset(right, corner[0] * scale).offset(down, corner[1] * scale);
                SkyMesh.emit(buffer, view, position, color, opacity);
            }
        }

        void drawTexture(BufferBuilder buffer, Matrix4f view) {
            for (int[] corner : CORNERS) {
                Point position = center.offset(right, corner[0]).offset(down, corner[1]);
                buffer.vertex(view, (float) position.x(), (float) position.y(), (float) position.z())
                        .uv((corner[0] + 1) * 0.5F, (corner[1] + 1) * 0.5F).endVertex();
            }
        }
    }
}
`;
  }

  function mesh(packageName) {
    return `package ${packageName};

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.BufferUploader;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.VertexFormat;
import net.minecraft.client.renderer.GameRenderer;
import org.joml.Matrix4f;

final class SkyMesh {
    static final int BANDS = 24;
    static final int SLICES = 64;
    static final double TAU = Math.PI * 2;
    static final Point[][] DOME = buildDome();

    private SkyMesh() {}

    private static Point[][] buildDome() {
        Point[][] mesh = new Point[BANDS + 1][SLICES + 1];
        for (int row = 0; row <= BANDS; row++) {
            for (int slice = 0; slice <= SLICES; slice++) {
                mesh[row][slice] = point(TAU * slice / SLICES, elevation(row), 96);
            }
        }
        return mesh;
    }

    static double elevation(int row) {
        return Math.PI * ((double) row / BANDS - 0.5);
    }

    static Point point(double angle, double elevation, double radius) {
        return new Point(Math.sin(angle) * Math.cos(elevation) * radius, Math.sin(elevation) * radius,
                -Math.cos(angle) * Math.cos(elevation) * radius);
    }

    static void beginColor(BufferBuilder buffer) {
        beginColor(buffer, VertexFormat.Mode.TRIANGLES);
    }

    static void beginColor(BufferBuilder buffer, VertexFormat.Mode mode) {
        RenderSystem.setShader(GameRenderer::getPositionColorShader);
        RenderSystem.defaultBlendFunc();
        buffer.begin(mode, DefaultVertexFormat.POSITION_COLOR);
    }

    static void draw(BufferBuilder buffer) {
        BufferUploader.drawWithShader(buffer.end());
    }

    static void emit(BufferBuilder buffer, Matrix4f view, Point point, Color color, double alpha) {
        buffer.vertex(view, (float) point.x, (float) point.y, (float) point.z)
                .color((float) color.red, (float) color.green, (float) color.blue,
                        (float) Math.min(1, Math.max(0, alpha)))
                .endVertex();
    }

    record Region(Point axis, Point north, Point east, double start, double sweep, double inner, double outer) {
        Point radial(double angle) {
            return north.scale(Math.cos(angle)).offset(east, Math.sin(angle));
        }

        Point at(double angle, double distance, double radius) {
            return axis.scale(Math.cos(distance)).offset(radial(angle), Math.sin(distance)).scale(radius);
        }
    }

    record Point(double x, double y, double z) {
        Point scale(double factor) {
            return new Point(x * factor, y * factor, z * factor);
        }

        Point offset(Point delta, double direction) {
            return new Point(x + direction * delta.x, y + direction * delta.y, z + direction * delta.z);
        }
    }

    record Color(double red, double green, double blue) {
        static Color rgb(int rgb) {
            return new Color(((rgb >> 16) & 255) / 255.0, ((rgb >> 8) & 255) / 255.0, (rgb & 255) / 255.0);
        }

        Color mix(Color to, double t) {
            return new Color(red + (to.red - red) * t, green + (to.green - green) * t, blue + (to.blue - blue) * t);
        }
    }
}
`;
  }

  globalThis.ForgeSkyLayers = Object.freeze({ gradient, vanillaBackground, stars, aurora, planet, constellation, constellationInstance,
    mesh, region });
})();
