import json
import os
import re
from PIL import Image, ImageDraw

ROOT = r"C:\Users\86152\orca\workspaces\notebook-rampage\agy-art"
PAPER_PATH = os.path.join(ROOT, "public", "art", "paper-tile.jpg")
SPRITES_ATLAS = os.path.join(ROOT, "public", "art", "sprites-atlas.png")
SPRITES_JSON = os.path.join(ROOT, "src", "skin", "sprites.json")
ICONS_ATLAS = os.path.join(ROOT, "public", "art", "icons-atlas.png")
ICONS_JSON = os.path.join(ROOT, "src", "skin", "icons.json")
THEME_JSON = os.path.join(ROOT, "src", "skin", "theme.json")
OUT_QA = os.path.join(ROOT, "assets-src", "qa-contact.png")

EXPECTED_SPRITES = [
    "hero.ranger", "hero.blade", "hero.storm", "hero.queen",
    "hero.berserker", "hero.berserker_short", "hero.tycoon",
    "enemy.chaser", "enemy.dasher", "enemy.bomber", "enemy.shooter", "enemy.tank", "enemy.elite",
    "enemy.twin_red", "enemy.twin_blue",
    "enemy.boss_body", "enemy.boss_body_broken", "enemy.boss_core", "enemy.boss_tape_head", "enemy.boss_tape_strip",
    "prop.eraser_shaving", "prop.whiteout_patch", "prop.red_stamp_ring",
    "prop.ink_barrel", "prop.blackboard_zone", "prop.lucky_bag",
]

EXPECTED_ICONS = (
    [f"weapon.{k}" for k in ["pulse", "orbit", "lightning", "missile", "frost", "laser", "drone", "venom", "boomerang", "blackhole"]]
    + [f"evo.{k}" for k in ["pulse", "orbit", "lightning", "missile", "frost", "laser", "drone", "venom", "boomerang", "blackhole"]]
    + [f"passive.{k}" for k in ["haste", "might", "magnet", "vamp", "boots"]]
    + [f"synergy.{k}" for k in ["shatter", "detonate", "bladeStorm", "swarmArc", "voidInferno", "omniBlade"]]
    + [f"relic.{k}" for k in ["corpse", "dashZap", "berserk", "critEye", "cryoArm", "chrono", "midas", "phoenix"]]
    + [f"route.{k}" for k in ["gold", "elite", "obelisk", "overclk", "barrels", "discount"]]
    + [f"meta.{k}" for k in ["atk", "hp", "haste", "gold", "reroll", "greed"]]
    + [f"ui.{k}" for k in ["coin", "flower", "heart", "staple", "dice", "wheel", "sound_on", "sound_off", "trophy"]]
)


def optimize_icons_atlas():
    im = Image.open(ICONS_ATLAS).convert("RGBA")
    pal = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    pal.save(ICONS_ATLAS, format="PNG", optimize=True, compress_level=9)
    print(f"Optimized icons-atlas.png -> {os.path.getsize(ICONS_ATLAS)/1024:.1f} KB")


def validate_contracts():
    # Validate sprites.json
    with open(SPRITES_JSON, encoding="utf-8") as f:
        sdata = json.load(f)
    satlas = Image.open(SPRITES_ATLAS)
    sw, sh = satlas.size
    assert sw <= 2048 and sh <= 2048, f"sprites-atlas too large: {sw}x{sh}"
    assert set(sdata["frames"].keys()) == set(EXPECTED_SPRITES), "Sprite key mismatch!"
    rects = []
    for k, fr in sdata["frames"].items():
        x, y, w, h = fr["x"], fr["y"], fr["w"], fr["h"]
        assert 0 <= x and 0 <= y and x + w <= sw and y + h <= sh, f"Out of bounds sprite: {k}"
        assert fr.get("anchor") == [0.5, 0.5], f"Bad anchor on {k}"
        for ok, ox, oy, ow, oh in rects:
            # Verify >= 4px guard gap between frames
            overlap = not (x + w + 4 <= ox or ox + ow + 4 <= x or y + h + 4 <= oy or oy + oh + 4 <= y)
            assert not overlap, f"Insufficient guard gap between {k} and {ok}"
        rects.append((k, x, y, w, h))

    # Validate icons.json
    with open(ICONS_JSON, encoding="utf-8") as f:
        idata = json.load(f)
    iatlas = Image.open(ICONS_ATLAS)
    iw, ih = iatlas.size
    assert set(idata["frames"].keys()) == set(EXPECTED_ICONS), "Icon key mismatch!"
    irects = []
    for k, fr in idata["frames"].items():
        x, y, w, h = fr["x"], fr["y"], fr["w"], fr["h"]
        assert w == 64 and h == 64, f"Icon not 64x64: {k}"
        assert 0 <= x and 0 <= y and x + w <= iw and y + h <= ih, f"Out of bounds icon: {k}"
        for ok, ox, oy, ow, oh in irects:
            overlap = not (x + w + 2 <= ox or ox + ow + 2 <= x or y + h + 2 <= oy or oy + oh + 2 <= y)
            assert not overlap, f"Overlap between icons {k} and {ok}"
        irects.append((k, x, y, w, h))

    # Validate theme.json and zero Emoji across all skin JSON + SVGs
    emoji_re = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]")
    for path in [SPRITES_JSON, ICONS_JSON, THEME_JSON]:
        txt = open(path, encoding="utf-8").read()
        assert not emoji_re.search(txt), f"Emoji found in {path}"
        json.loads(txt)

    svg_dir = os.path.join(ROOT, "assets-src", "icons-svg")
    svgs = [f for f in os.listdir(svg_dir) if f.endswith(".svg")]
    assert len(svgs) == 60, f"Expected 60 SVGs, got {len(svgs)}"
    for fn in svgs:
        txt = open(os.path.join(svg_dir, fn), encoding="utf-8").read()
        assert "<text" not in txt.lower(), f"<text> tag found in {fn}"
        assert not emoji_re.search(txt), f"Emoji found in {fn}"

    print("ALL CONTRACT CHECKS PASSED (26 sprites, 60 icons, 60 SVGs, zero Emoji, zero overlaps).")
    return sdata, idata


def build_qa_contact(sdata, idata):
    paper = Image.open(PAPER_PATH).convert("RGB")
    satlas = Image.open(SPRITES_ATLAS).convert("RGBA")
    iatlas = Image.open(ICONS_ATLAS).convert("RGBA")

    # Layout: 2 columns side-by-side (Left = Graph Paper, Right = Dark Slate #1E2432)
    # Top band: 26 sprites in 7 cols x 4 rows (cell 144x156 -> 1008 x 624 per half)
    # Mid band: 60 icons at 64px in 10 cols x 6 rows (cell 100x84 -> 1000 x 504 per half)
    # Bottom band: 60 icons shrunk to 28px in 15 cols x 4 rows (readability check!)
    half_w = 1020
    top_h = 4 * 156 + 32
    mid_h = 6 * 86 + 32
    bot_h = 4 * 46 + 32
    total_h = top_h + mid_h + bot_h

    sheet = Image.new("RGB", (half_w * 2, total_h))
    # Fill left half with tiled paper-tile.jpg
    for y in range(0, total_h, 512):
        for x in range(0, half_w, 512):
            crop_w = min(512, half_w - x)
            crop_h = min(512, total_h - y)
            sheet.paste(paper.crop((0, 0, crop_w, crop_h)), (x, y))
    # Fill right half with dark navy
    sheet.paste(Image.new("RGB", (half_w, total_h), (28, 34, 48)), (half_w, 0))
    draw = ImageDraw.Draw(sheet)

    # Headers (ASCII-only for PIL default bitmap font)
    draw.text((12, 8), "26 FROZEN SPRITES - GRAPH PAPER CHECK", fill=(31, 42, 72))
    draw.text((half_w + 12, 8), "26 FROZEN SPRITES - DARK NAVY HALO CHECK", fill=(242, 228, 76))

    # 1. Draw 26 sprites
    for idx, k in enumerate(EXPECTED_SPRITES):
        r, c = divmod(idx, 7)
        fr = sdata["frames"][k]
        spr = satlas.crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"]))
        scale = min(124 / spr.width, 124 / spr.height, 1.0)
        disp = spr.resize((int(spr.width * scale), int(spr.height * scale)), Image.Resampling.LANCZOS) if scale < 1.0 else spr
        cx = 6 + c * 144 + (144 - disp.width) // 2
        cy = 32 + r * 156 + 18 + (130 - disp.height) // 2
        sheet.paste(disp, (cx, cy), disp)
        sheet.paste(disp, (half_w + cx, cy), disp)
        lbl = k.replace("enemy.", "e.").replace("hero.", "h.").replace("prop.", "p.")
        draw.text((10 + c * 144, 34 + r * 156), lbl, fill=(31, 42, 72))
        draw.text((half_w + 10 + c * 144, 34 + r * 156), lbl, fill=(242, 228, 76))

    # 2. Draw 60 icons at 64px
    y_mid = top_h
    draw.text((12, y_mid + 8), "60 HAND-DRAWN ICONS (64px) - GRAPH PAPER", fill=(31, 42, 72))
    draw.text((half_w + 12, y_mid + 8), "60 HAND-DRAWN ICONS (64px) - DARK NAVY", fill=(242, 228, 76))
    for idx, k in enumerate(EXPECTED_ICONS):
        r, c = divmod(idx, 10)
        fr = idata["frames"][k]
        ico = iatlas.crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"]))
        ix = 10 + c * 100 + 18
        iy = y_mid + 30 + r * 86 + 16
        sheet.paste(ico, (ix, iy), ico)
        sheet.paste(ico, (half_w + ix, iy), ico)
        short_k = k.split(".")[1][:10]
        draw.text((12 + c * 100, y_mid + 30 + r * 86), short_k, fill=(31, 42, 72))
        draw.text((half_w + 12 + c * 100, y_mid + 30 + r * 86), short_k, fill=(242, 228, 76))

    # 3. Draw 60 icons shrunk to 28px (mobile/HUD readability check!)
    y_bot = top_h + mid_h
    draw.text((12, y_bot + 8), "60 ICONS SHRUNK TO 28px (HUD READABILITY CHECK)", fill=(31, 42, 72))
    draw.text((half_w + 12, y_bot + 8), "60 ICONS SHRUNK TO 28px - DARK NAVY", fill=(242, 228, 76))
    for idx, k in enumerate(EXPECTED_ICONS):
        r, c = divmod(idx, 15)
        fr = idata["frames"][k]
        ico = iatlas.crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"])).resize((28, 28), Image.Resampling.LANCZOS)
        ix = 18 + c * 66
        iy = y_bot + 34 + r * 44
        sheet.paste(ico, (ix, iy), ico)
        sheet.paste(ico, (half_w + ix, iy), ico)

    sheet.save(OUT_QA, format="PNG", optimize=True)
    print(f"Saved {OUT_QA} ({sheet.width}x{sheet.height}, {os.path.getsize(OUT_QA)/1024:.1f} KB)")

    # Print exact public/art/ delivery size summary
    print("\n=== public/art/ FINAL BYTE BUDGET ===")
    total_runtime = 0
    for fn in ["paper-tile.jpg", "sprites-atlas.png", "icons-atlas.png"]:
        fp = os.path.join(ROOT, "public", "art", fn)
        sz = os.path.getsize(fp)
        total_runtime += sz
        print(f"  public/art/{fn:20s}: {sz:8d} B ({sz/1024:.1f} KB)")
    print(f"  TOTAL RUNTIME ART (3 files): {total_runtime:8d} B ({total_runtime/1024:.1f} KB)")


if __name__ == "__main__":
    optimize_icons_atlas()
    sdata, idata = validate_contracts()
    build_qa_contact(sdata, idata)
