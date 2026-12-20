import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;

/** Tiny image helper: scale a PNG into fixed square sizes, optionally on a padded canvas. */
public class ImgTool {
    public static void main(String[] args) throws Exception {
        // usage: ImgTool <in.png> <out.png> <size> [padPercent] [bgArgbHex|none]
        BufferedImage src = ImageIO.read(new File(args[0]));
        if (args.length > 5 && args[5].equals("key")) src = whiteToAlpha(src);
        int size = Integer.parseInt(args[2]);
        int pad = args.length > 3 ? Integer.parseInt(args[3]) : 0;
        String bg = args.length > 4 ? args[4] : "none";

        BufferedImage out = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        if (!bg.equals("none")) {
            g.setColor(new java.awt.Color(Integer.parseInt(bg.substring(2), 16) | 0xFF000000, true));
            g.fillRect(0, 0, size, size);
        }
        double padPx = size * (pad / 100.0);
        double avail = size - padPx * 2;
        double scale = Math.min(avail / src.getWidth(), avail / src.getHeight());
        int w = (int) Math.round(src.getWidth() * scale);
        int h = (int) Math.round(src.getHeight() * scale);
        g.drawImage(src, (size - w) / 2, (size - h) / 2, w, h, null);
        g.dispose();
        ImageIO.write(out, "png", new File(args[1]));
    }

    /** Turns a logo drawn on a flat white background into a transparent-background image. */
    private static BufferedImage whiteToAlpha(BufferedImage src) {
        BufferedImage out = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_INT_ARGB);
        for (int y = 0; y < src.getHeight(); y++) {
            for (int x = 0; x < src.getWidth(); x++) {
                int p = src.getRGB(x, y);
                int r = (p >> 16) & 0xFF, g = (p >> 8) & 0xFF, b = p & 0xFF;
                double a = 1.0 - Math.min(r, Math.min(g, b)) / 255.0;
                if (a < 0.03) {
                    out.setRGB(x, y, 0);
                    continue;
                }
                int nr = (int) Math.max(0, Math.min(255, (r - 255 * (1 - a)) / a));
                int ng = (int) Math.max(0, Math.min(255, (g - 255 * (1 - a)) / a));
                int nb = (int) Math.max(0, Math.min(255, (b - 255 * (1 - a)) / a));
                int na = (int) Math.round(a * 255);
                out.setRGB(x, y, (na << 24) | (nr << 16) | (ng << 8) | nb);
            }
        }
        return out;
    }
}
