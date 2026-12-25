import json
import os
from PIL import Image

ROOT = r"C:\Users\86152\orca\workspaces\notebook-rampage\agy-art"
SPRITES_DIR = os.path.join(ROOT, "assets-src", "sprites")
OUT_ATLAS = os.path.join(ROOT, "public", "art", "sprites-atlas.png")
OUT_JSON = os.path.join(ROOT, "src", "skin", "sprites.json")

# All 26 frozen sprite keys from docs/PRODUCTION_SPEC_V1.md §3.11
FROZEN_KEYS = [
    # 7 hero frames (192x192)
    "hero.ranger",
    "hero.blade",
    "hero.storm",
    "hero.queen",
    "hero.berserker",
    "hero.berserker_short",
    "hero.tycoon",
    # 6 regular/elite enemies (128x128)
    "enemy.chaser",
    "enemy.dasher",
    "enemy.bomber",
    "enemy.shooter",
    "enemy.tank",
    "enemy.elite",
    # 2 W5 twins (256x256)
    "enemy.twin_red",
    "enemy.twin_blue",
    # 5 W10 cardboard boss parts
    "enemy.boss_body",
    "enemy.boss_body_broken",
    "enemy.boss_core",
    "enemy.boss_tape_head",
    "enemy.boss_tape_strip",
    # 6 field props
    "prop.eraser_shaving",
    "prop.whiteout_patch",
    "prop.red_stamp_ring",
    "prop.ink_barrel",
    "prop.blackboard_zone",
    "prop.lucky_bag",
]


def pack_atlas():
    items = []
    for k in FROZEN_KEYS:
        p = os.path.join(SPRITES_DIR, f"{k}.png")
        if not os.path.exists(p):
            raise FileNotFoundError(f"Missing sprite: {p}")
        im = Image.open(p).convert("RGBA")
        items.append((k, im, im.width, im.height))

    # Shelf packing sorted by height desc, width desc, max width 1420px, 8px gutter (>= 4px guard)
    pad = 8
    max_w = 1420
    sorted_items = sorted(items, key=lambda t: (-t[3], -t[2], t[0]))

    placements = {}
    cur_x = pad
    cur_y = pad
    shelf_h = 0
    used_w = 0

    for k, im, w, h in sorted_items:
        if cur_x + w + pad > max_w:
            cur_x = pad
            cur_y += shelf_h + pad
            shelf_h = 0
        placements[k] = (cur_x, cur_y, w, h, im)
        cur_x += w + pad
        used_w = max(used_w, cur_x)
        shelf_h = max(shelf_h, h)

    atlas_w = used_w
    atlas_h = cur_y + shelf_h + pad
    assert atlas_w <= 2048 and atlas_h <= 2048, f"Atlas exceeds 2048x2048: {atlas_w}x{atlas_h}"

    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames = {}
    # Output JSON in clean canonical FROZEN_KEYS order
    for k in FROZEN_KEYS:
        x, y, w, h, im = placements[k]
        atlas.paste(im, (x, y))
        frames[k] = {
            "x": x,
            "y": y,
            "w": w,
            "h": h,
            "anchor": [0.5, 0.5],
        }

    os.makedirs(os.path.dirname(OUT_ATLAS), exist_ok=True)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)

    # Save lossless 32-bit RGBA PNG first and check size
    atlas.save(OUT_ATLAS, format="PNG", optimize=True, compress_level=9)
    kb_32 = os.path.getsize(OUT_ATLAS) / 1024.0
    print(f"Packed {len(frames)} sprites into {atlas_w}x{atlas_h} RGBA atlas: {kb_32:.1f} KB")

    # If > 700 KB, also evaluate high-quality 256-color palette PNG with full alpha (FASTOCTREE)
    if kb_32 > 700.0:
        pal = atlas.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        pal.save(OUT_ATLAS, format="PNG", optimize=True, compress_level=9)
        kb_8 = os.path.getsize(OUT_ATLAS) / 1024.0
        print(f"Optimized to 256-color RGBA palette PNG: {kb_8:.1f} KB (saved {kb_32 - kb_8:.1f} KB)")

    manifest = {
        "version": 1,
        "atlas": "art/sprites-atlas.png",
        "paperTile": "art/paper-tile.jpg",
        "frames": frames,
    }
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Wrote {OUT_JSON} with {len(frames)} frozen keys.")


if __name__ == "__main__":
    pack_atlas()
