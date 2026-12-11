(() => {
  "use strict";

  const hex = value => "0x" + value.slice(1).toUpperCase();

  function gradient(packageName, values) {
    return `package ${packageName};

import com.mojang.blaze3d.vertex.BufferBuilder;
import org.joml.Matrix4f;

import ${packageName}.SkyMesh.Color;
import ${packageName}.SkyMesh.Point;

final class SkyGradientLayer implements SkyLayer {
    private static final Color ZENITH = Color.rgb(${hex(values.zenith)});
    private static final Color HORIZON = Color.rgb(${hex(values.horizon)});
    private static final Color NADIR = Color.rgb(${hex(values.nadir)});

    private final Color[] colors = new Color[SkyMesh.BANDS + 1];

    SkyGradientLayer() {
        for (int row = 0; row < colors.length; row++) {
            double y = Math.sin(SkyMesh.elevation(row));
            colors[row] = y > 0 ? HORIZON.mix(ZENITH, Math.pow(y, 0.56))
                    : HORIZON.mix(NADIR, Math.pow(-y, 0.35));
        }
    }

    @Override
    public void render(BufferBuilder buffer, Matrix4f view, double time) {
        SkyMesh.beginColor(buffer);
        for (int row = 0; row < SkyMesh.BANDS; row++) {
            for (int slice = 0; slice < SkyMesh.SLICES; slice++) {
                Point a = SkyMesh.DOME[row][slice];
                Point b = SkyMesh.DOME[row][slice + 1];
                Point c = SkyMesh.DOME[row + 1][slice + 1];
                Point d = SkyMesh.DOME[row + 1][slice];
                SkyMesh.emit(buffer, view, a, colors[row], 1);
                SkyMesh.emit(buffer, view, b, colors[row], 1);
                SkyMesh.emit(buffer, view, c, colors[row + 1], 1);
                SkyMesh.emit(buffer, view, a, colors[row], 1);
                SkyMesh.emit(buffer, view, c, colors[row + 1], 1);
                SkyMesh.emit(buffer, view, d, colors[row + 1], 1);
            }
        }
        SkyMesh.draw(buffer);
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

final class StarfieldLayer implements SkyLayer {
    private static final boolean ENABLED = ${values.stars};
    private static final Color COLOR = Color.rgb(${hex(values.starColor)});
    private static final int COUNT = ${values.count};
    private static final double BRIGHTNESS = ${values.brightness};
    private static final double SIZE = ${values.size};
    private static final double TWINKLE = ${values.twinkle};
    private static final int SEED = ${values.seed};

    private final Star[] stars = ENABLED && BRIGHTNESS > 0 ? buildStars() : new Star[0];

    private static Star[] buildStars() {
        Star[] field = new Star[COUNT];
        RandomSequence random = new RandomSequence(SEED);
        for (int index = 0; index < field.length; index++) {
            double angle = SkyMesh.TAU * random.next();
            double elevation = Math.asin(-0.10 + 1.10 * random.next());
            double scale = 0.38 + 1.5 * Math.pow(random.next(), 3);
            double energy = 0.28 + 0.72 * Math.pow(random.next(), 1.6);
            double phase = SkyMesh.TAU * random.next();
            double extent = 94 * Math.toRadians(SIZE) * scale;
            Point center = SkyMesh.point(angle, elevation, 94);
            Point east = new Point(Math.cos(angle) * extent, 0, Math.sin(angle) * extent);
            Point up = SkyMesh.point(angle, elevation + Math.PI / 2, extent);
            Point[] rim = {center.offset(up, 1), center.offset(east, 1),
                    center.offset(up, -1), center.offset(east, -1)};
            field[index] = new Star(center, rim, energy, phase);
        }
        return field;
    }

    @Override
    public void render(BufferBuilder buffer, Matrix4f view, double time) {
        if (stars.length == 0) return;

        SkyMesh.beginColor(buffer);
        for (Star star : stars) {
            double pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + star.phase);
            double alpha = BRIGHTNESS * star.energy * (1 - TWINKLE * pulse);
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

  function aurora(packageName, values, shaderName) {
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
    private static final boolean ENABLED = ${values.aurora && values.opacity > 0};
    private static final double SPEED = ${values.speed};
    private static final ResourceLocation SHADER_ID = Objects.requireNonNull(ResourceLocation.tryParse("${shaderName}"));
    private static ShaderInstance shader;

    static void registerShader(RegisterShadersEvent event) throws IOException {
        if (ENABLED) {
            event.registerShader(new ShaderInstance(event.getResourceProvider(), SHADER_ID, DefaultVertexFormat.POSITION),
                    loaded -> shader = loaded);
        }
    }

    @Override
    public void render(BufferBuilder buffer, Matrix4f view, double time) {
        ShaderInstance activeShader = shader;
        if (activeShader == null) return;

        activeShader.safeGetUniform("AuroraView").set(view);
        activeShader.safeGetUniform("AuroraTime").set((float) (time * SPEED));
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
        RenderSystem.setShader(GameRenderer::getPositionColorShader);
        RenderSystem.defaultBlendFunc();
        buffer.begin(VertexFormat.Mode.TRIANGLES, DefaultVertexFormat.POSITION_COLOR);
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

    record Point(double x, double y, double z) {
        Point offset(Point delta, int direction) {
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

  globalThis.ForgeSkyLayers = Object.freeze({ gradient, stars, aurora, mesh });
})();
