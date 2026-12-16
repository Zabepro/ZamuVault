"""Draws the ZamuVault logo and writes every icon file the app and installer use.

Run from the project folder:  python packaging/make-logo.py
Needs Pillow. Output goes to packaging/Assets/.

The mark is a white geometric Z on an indigo rounded square. Large sizes add a light-blue band
behind the diagonal; sizes up to 32 px use a thicker Z without the band so it stays sharp on the
taskbar and in the notification area. Every size is drawn on its own (not scaled down from one
image) at 8x and then reduced, which keeps edges clean.
"""
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ASSETS = Path(__file__).resolve().parent / "Assets"

TOP = (0x3B, 0x5B, 0xF0)      # gradient start (top-left)
BOTTOM = (0x1B, 0x2A, 0x86)   # gradient end (bottom-right)
BAND = (0x9D, 0xB4, 0xFF)     # band behind the diagonal
WHITE = (0xFF, 0xFF, 0xFF)


def geometry(small: bool):
    """Shapes in a 0..1 square. Returns the plate radius and the Z parts."""
    margin = 0.025 if small else 0.04
    radius = 0.23
    # Z box and stroke thickness
    x0, x1 = (0.2, 0.8) if small else (0.285, 0.715)
    y0, y1 = (0.215, 0.785) if small else (0.285, 0.715)
    t = 0.15 if small else 0.118
    bar_r = t * 0.22
    # Horizontal width w of the diagonal so its perpendicular thickness is about t.
    w = t
    for _ in range(20):
        theta = math.atan2(y1 - y0, (x1 - x0) - w)
        w = t / math.sin(theta) * (1.2 if small else 0.92)
    # The diagonal runs between the middles of the two bars, so its ends stay hidden inside them.
    def along(y):  # left edge of the diagonal at height y
        return (x1 - w) + ((x0) - (x1 - w)) * (y - y0) / (y1 - y0)
    ya, yb = y0 + t / 2, y1 - t / 2
    diagonal = [(along(ya), ya), (along(ya) + w, ya), (along(yb) + w, yb), (along(yb), yb)]
    band_shift = w * 0.62
    band = [(x - band_shift, y) for x, y in diagonal]
    return {
        "margin": margin, "radius": radius, "t": t, "bar_r": bar_r,
        "top": (x0, y0, x1, y0 + t), "bottom": (x0, y1 - t, x1, y1),
        "diagonal": diagonal, "band": band, "inner": (y0 + t, y1 - t),
    }


def render(size: int, small: bool | None = None) -> Image.Image:
    small = size <= 32 if small is None else small
    g = geometry(small)
    scale = 8
    s = size * scale
    px = lambda v: v * s  # noqa: E731

    # Diagonal gradient plate: k = (x + y) / 2, built from two linear gradients
    vertical = Image.linear_gradient("L").resize((s, s))
    k = ImageChops.add(vertical.point(lambda value: value // 2), vertical.transpose(Image.Transpose.ROTATE_90).transpose(Image.Transpose.FLIP_TOP_BOTTOM).point(lambda value: value // 2))
    channels = [k.point(lambda value, i=i: round(TOP[i] + (BOTTOM[i] - TOP[i]) * value / 255)) for i in range(3)]
    gradient = Image.merge("RGBA", channels + [Image.new("L", (s, s), 255)])
    mask = Image.new("L", (s, s), 0)
    m = px(g["margin"])
    ImageDraw.Draw(mask).rounded_rectangle((m, m, s - m, s - m), radius=px(g["radius"]) * (1 - 2 * g["margin"]), fill=255)
    image = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    image.paste(gradient, (0, 0), mask)

    draw = ImageDraw.Draw(image)
    if not small:
        # Band behind the diagonal, only between the bars
        band_layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        ImageDraw.Draw(band_layer).polygon([(px(x), px(y)) for x, y in g["band"]], fill=BAND + (255,))
        clip = Image.new("L", (s, s), 0)
        top_inner, bottom_inner = g["inner"]
        ImageDraw.Draw(clip).rectangle((0, px(top_inner), s, px(bottom_inner)), fill=255)
        image.paste(band_layer, (0, 0), Image.composite(band_layer.getchannel("A"), Image.new("L", (s, s), 0), clip))
        draw = ImageDraw.Draw(image)

    r = px(g["bar_r"])
    draw.rounded_rectangle(tuple(px(v) for v in g["top"]), radius=r, fill=WHITE + (255,))
    draw.rounded_rectangle(tuple(px(v) for v in g["bottom"]), radius=r, fill=WHITE + (255,))
    draw.polygon([(px(x), px(y)) for x, y in g["diagonal"]], fill=WHITE + (255,))
    return image.resize((size, size), Image.LANCZOS)


def render_wide(width: int, height: int) -> Image.Image:
    """Wide tile (310x150 and its scale variants): full brand plate with the Z centred."""
    g = geometry(False)
    scale = 8
    sw, sh = width * scale, height * scale

    # Diagonal gradient across the rectangle, built from vertical and horizontal gradients.
    vertical = Image.linear_gradient("L").resize((sw, sh))
    horizontal = vertical.transpose(Image.Transpose.ROTATE_90).transpose(
        Image.Transpose.FLIP_TOP_BOTTOM
    ).resize((sw, sh))
    k = ImageChops.add(
        vertical.point(lambda value: value // 2),
        horizontal.point(lambda value: value // 2),
    )
    channels = [
        k.point(lambda value, i=i: round(TOP[i] + (BOTTOM[i] - TOP[i]) * value / 255))
        for i in range(3)
    ]
    gradient = Image.merge("RGBA", channels + [Image.new("L", (sw, sh), 255)])
    margin = round(0.035 * sh)
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (margin, margin, sw - margin, sh - margin), radius=round(0.16 * sh), fill=255
    )
    image = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    image.paste(gradient, (0, 0), mask)

    # The Z is drawn inside a centred square of side 0.62 * height.
    z = 0.62 * sh
    cx, cy = sw / 2, sh / 2
    tx = lambda x: cx + (x - 0.5) * z  # noqa: E731
    ty = lambda y: cy + (y - 0.5) * z  # noqa: E731

    band_layer = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    ImageDraw.Draw(band_layer).polygon(
        [(tx(x), ty(y)) for x, y in g["band"]], fill=BAND + (255,)
    )
    clip = Image.new("L", (sw, sh), 0)
    top_inner, bottom_inner = g["inner"]
    ImageDraw.Draw(clip).rectangle((0, ty(top_inner), sw, ty(bottom_inner)), fill=255)
    image.paste(
        band_layer,
        (0, 0),
        Image.composite(band_layer.getchannel("A"), Image.new("L", (sw, sh), 0), clip),
    )

    draw = ImageDraw.Draw(image)
    radius = g["bar_r"] * z
    x0, y0, x1, y1 = g["top"]
    draw.rounded_rectangle((tx(x0), ty(y0), tx(x1), ty(y1)), radius=radius, fill=WHITE + (255,))
    x0, y0, x1, y1 = g["bottom"]
    draw.rounded_rectangle((tx(x0), ty(y0), tx(x1), ty(y1)), radius=radius, fill=WHITE + (255,))
    draw.polygon([(tx(x), ty(y)) for x, y in g["diagonal"]], fill=WHITE + (255,))
    return image.resize((width, height), Image.LANCZOS)


def svg() -> str:
    """The large-size mark as SVG (viewBox 0 0 100 100), for use inside the app."""
    g = geometry(False)
    v = lambda n: f"{n * 100:.2f}"  # noqa: E731
    m = g["margin"] * 100
    side = 100 - 2 * m
    radius = g["radius"] * side
    pts = lambda poly: " ".join(f"{v(x)},{v(y)}" for x, y in poly)  # noqa: E731
    x0, y0, x1, yt = g["top"]
    bx0, by0, bx1, by1 = g["bottom"]
    top_inner, bottom_inner = g["inner"]
    r = v(g["bar_r"])
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="ZamuVault">
  <defs>
    <linearGradient id="zv-plate" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#{TOP[0]:02X}{TOP[1]:02X}{TOP[2]:02X}"/>
      <stop offset="1" stop-color="#{BOTTOM[0]:02X}{BOTTOM[1]:02X}{BOTTOM[2]:02X}"/>
    </linearGradient>
    <clipPath id="zv-between"><rect x="0" y="{v(top_inner)}" width="100" height="{v(bottom_inner - top_inner)}"/></clipPath>
  </defs>
  <rect x="{m:.2f}" y="{m:.2f}" width="{side:.2f}" height="{side:.2f}" rx="{radius:.2f}" fill="url(#zv-plate)"/>
  <polygon points="{pts(g['band'])}" fill="#{BAND[0]:02X}{BAND[1]:02X}{BAND[2]:02X}" clip-path="url(#zv-between)"/>
  <rect x="{v(x0)}" y="{v(y0)}" width="{v(x1 - x0)}" height="{v(yt - y0)}" rx="{r}" fill="#fff"/>
  <rect x="{v(bx0)}" y="{v(by0)}" width="{v(bx1 - bx0)}" height="{v(by1 - by0)}" rx="{r}" fill="#fff"/>
  <polygon points="{pts(g['diagonal'])}" fill="#fff"/>
</svg>
"""


def main():
    ASSETS.mkdir(exist_ok=True)
    render(512).save(ASSETS / "ZamuVault.png")
    ico_sizes = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]
    frames = [render(n) for n in ico_sizes]
    frames[-1].save(ASSETS / "ZamuVault.ico", format="ICO", sizes=[(n, n) for n in ico_sizes], append_images=frames[:-1])
    # Base tiles (100% scale) and the scale variants Windows picks per display DPI.
    square_tiles = {
        "Square150x150Logo": (150, [100, 125, 150, 200, 400]),
        "Square44x44Logo": (44, [100, 125, 150, 200, 400]),
        "Square310x310Logo": (310, [100, 125, 150, 200]),
        "StoreLogo": (50, [100, 125, 150, 200, 400]),
    }
    for name, (base, scales) in square_tiles.items():
        render(base).save(ASSETS / f"{name}.png")
        for sc in scales:
            render(round(base * sc / 100)).save(ASSETS / f"{name}.scale-{sc}.png")
    wide_tiles = [(100, 310, 150), (125, 388, 188), (150, 465, 225), (200, 620, 300)]
    for sc, w, h in wide_tiles:
        render_wide(w, h).save(ASSETS / f"Wide310x150Logo.scale-{sc}.png")
    render_wide(310, 150).save(ASSETS / "Wide310x150Logo.png")
    # 300x300 logo for the Partner Center Store listing (not used by the package manifest).
    render(300).save(ASSETS / "StoreListingLogo.png")
    (ASSETS / "ZamuVault.svg").write_text(svg(), encoding="utf-8")
    # Preview sheet (not shipped)
    sheet = Image.new("RGBA", (16 + sum(n + 16 for n in [256, 128, 64, 48, 32, 24, 16]), 288), (243, 245, 249, 255))
    x = 16
    for n in [256, 128, 64, 48, 32, 24, 16]:
        sheet.alpha_composite(render(n), (x, 16 + (256 - n)))
        x += n + 16
    return sheet


if __name__ == "__main__":
    import sys
    preview = main()
    if len(sys.argv) > 1:
        preview.save(sys.argv[1])
    print("Logo files written to", ASSETS)
