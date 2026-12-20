"""Writes the holiday (Christmas) logo: ZamuVault-Holiday.svg, .png and .ico in packaging/Assets/.

Run from the project folder:  python packaging/make-holiday-logo.py
Needs Pillow and Microsoft Edge (used headless to draw the hat's gradients and shadow).

The holiday mark is the normal ZamuVault mark (from make-logo.py) with a Santa hat tilted on its
top-left corner (the icon sizes below 32 px stay plain, for a sharp tray icon). The app shows it from December 1 to January 6 (see src/shared/seasonal.ts).
"""
import importlib.util
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ASSETS = HERE / "Assets"
EDGE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")

HAT_DEFS = """    <linearGradient id="zv-hat-red" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E8484F"/>
      <stop offset="0.55" stop-color="#C8202F"/>
      <stop offset="1" stop-color="#8E1424"/>
    </linearGradient>
    <linearGradient id="zv-fur" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.7" stop-color="#F1F4FB"/>
      <stop offset="1" stop-color="#D5DCEC"/>
    </linearGradient>
    <radialGradient id="zv-pom" cx="0.38" cy="0.34" r="0.7">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.7" stop-color="#F0F3FA"/>
      <stop offset="1" stop-color="#CBD3E6"/>
    </radialGradient>
    <clipPath id="zv-hat-clip"><path d="{body}"/></clipPath>
    <filter id="zv-hat-shadow" x="-30%" y="-30%" width="160%" height="170%">
      <feDropShadow dx="0.6" dy="1.6" stdDeviation="1.3" flood-color="#0B1442" flood-opacity="0.38"/>
    </filter>
"""

# The hat in its own upright frame (brim centred on 0,0), placed by HAT_TRANSFORM.
HAT_BODY = ("M-21 -3 C-19.5 -16 -11 -27.5 2 -31 C14 -34 27.5 -29 34.5 -16 C36.6 -12 38 -8 38.4 -4.6 "
            "C36.4 -10.5 32.4 -15.6 26.5 -18.2 C22 -20 17.6 -19.2 16.2 -16.6 C15 -14 16.4 -8.4 19.5 -3 Z")
HAT_FOLD = "M38.4 -4.6 C36.4 -10.5 32.4 -15.6 26.5 -18.2 C22 -20 17.6 -19.2 16.2 -16.6 C15 -14 16.4 -8.4 19.5 -3"
HAT_TRANSFORM = "translate(28 31) rotate(-20) scale(0.72)"

HAT = f"""  <g filter="url(#zv-hat-shadow)" transform="{HAT_TRANSFORM}">
    <path d="{HAT_BODY}" fill="url(#zv-hat-red)"/>
    <path d="{HAT_FOLD}" fill="none" stroke="#5E0A17" stroke-opacity="0.5" stroke-width="6" clip-path="url(#zv-hat-clip)"/>
    <path d="M-16.6 -10 C-13 -20.6 -5.6 -27 3 -28.8" fill="none" stroke="#FF9297" stroke-opacity="0.5" stroke-linecap="round" stroke-width="1.6"/>
    <rect x="-25" y="-5.2" width="50" height="11" rx="5.5" fill="url(#zv-fur)"/>
    <path d="M-20.5 -2.6 H20.5" stroke="#FFFFFF" stroke-opacity="0.9" stroke-linecap="round" stroke-width="1.4"/>
    <circle cx="38.6" cy="-2.6" r="6" fill="url(#zv-pom)"/>
  </g>
"""


def load_make_logo():
    spec = importlib.util.spec_from_file_location("make_logo", HERE / "make-logo.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def holiday_svg(base_svg: str) -> str:
    defs = HAT_DEFS.format(body=HAT_BODY)
    out = base_svg.replace("  <defs>\n", "  <defs>\n" + defs, 1)
    return out.replace("</svg>", HAT + "</svg>", 1)


def hat_only_svg() -> str:
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n  <defs>\n'
            + HAT_DEFS.format(body=HAT_BODY) + "  </defs>\n" + HAT + "</svg>\n")


def draw_with_edge(svg_text: str, size: int) -> Image.Image:
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        (folder / "hat.svg").write_text(svg_text, encoding="utf-8")
        (folder / "page.html").write_text(
            '<!doctype html><body style="margin:0;background:transparent">'
            f'<img src="hat.svg" style="display:block;width:{size}px;height:{size}px"></body>', encoding="utf-8")
        shot = folder / "shot.png"
        subprocess.run([str(EDGE), "--headless=new", "--disable-gpu", "--hide-scrollbars",
                        "--default-background-color=00000000", f"--window-size={size},{size}",
                        f"--screenshot={shot}", (folder / "page.html").as_uri()],
                       check=True, capture_output=True, timeout=120)
        return Image.open(shot).convert("RGBA").copy()


def main():
    logo = load_make_logo()
    (ASSETS / "ZamuVault-Holiday.svg").write_text(holiday_svg(logo.svg()), encoding="utf-8")

    hat = draw_with_edge(hat_only_svg(), 2048)

    def frame(size: int) -> Image.Image:
        base = logo.render(size).convert("RGBA")
        # Below 32 px the hat can no longer be read and only blurs the Z, so those sizes stay plain.
        if size < 32:
            return base
        return Image.alpha_composite(base, hat.resize((size, size), Image.LANCZOS))

    frame(512).save(ASSETS / "ZamuVault-Holiday.png")
    ico_sizes = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]
    frames = [frame(n) for n in ico_sizes]
    frames[-1].save(ASSETS / "ZamuVault-Holiday.ico", format="ICO",
                    sizes=[(n, n) for n in ico_sizes], append_images=frames[:-1])
    print("Wrote ZamuVault-Holiday.svg, .png and .ico")


if __name__ == "__main__":
    main()
