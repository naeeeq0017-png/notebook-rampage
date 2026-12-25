import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = r"C:\Users\86152\orca\workspaces\notebook-rampage\agy-art"
RAW_NANO = os.path.join(ROOT, "assets-src", "raw-nano")
OUT_SPRITES = os.path.join(ROOT, "assets-src", "sprites")
CONCEPT_PATH = os.path.join(ROOT, "docs", "art-direction", "concept-doodle.jpg")
PAPER_PATH = os.path.join(ROOT, "public", "art", "paper-tile.jpg")
SCRATCH = r"C:\Users\86152\AppData\Roaming\orca\agy-sessions\66c55e4e99e772f08ac4c26988069459\brain\8f8774fe-2704-46d9-9cc4-a8e589e2af89\scratch"

os.makedirs(OUT_SPRITES, exist_ok=True)
os.makedirs(SCRATCH, exist_ok=True)


def dilate_bool(mask, r=1):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    return cv2.dilate(mask.astype(np.uint8), k) > 0


def erode_bool(mask, r=1):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    return cv2.erode(mask.astype(np.uint8), k) > 0


def premult_resize_rgba(rgba_arr, target_size, margin_ratio=0.06):
    tw, th = target_size
    alpha = rgba_arr[:, :, 3].astype(np.float32) / 255.0
    rgb = rgba_arr[:, :, :3].astype(np.float32)

    ys, xs = np.where(alpha > 0.08)
    if len(xs) == 0:
        return Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    bw, bh = x1 - x0 + 1, y1 - y0 + 1

    avail_w = tw * (1.0 - 2.0 * margin_ratio)
    avail_h = th * (1.0 - 2.0 * margin_ratio)
    scale = min(avail_w / bw, avail_h / bh)
    new_w = max(1, int(round(bw * scale)))
    new_h = max(1, int(round(bh * scale)))

    sub_rgb = rgb[y0:y1 + 1, x0:x1 + 1]
    sub_a = alpha[y0:y1 + 1, x0:x1 + 1]

    pm = np.zeros((bh, bw, 4), dtype=np.float32)
    pm[:, :, :3] = sub_rgb * sub_a[:, :, None]
    pm[:, :, 3] = sub_a * 255.0

    chs = []
    for c in range(4):
        im_c = Image.fromarray(np.clip(pm[:, :, c], 0, 255).astype(np.uint8), mode="L")
        im_c = im_c.resize((new_w, new_h), resample=Image.Resampling.LANCZOS)
        chs.append(np.array(im_c, dtype=np.float32))

    pm_r, pm_g, pm_b, a_res = chs
    a_norm = a_res / 255.0
    out_sub = np.zeros((new_h, new_w, 4), dtype=np.uint8)
    nz = a_res > 2.0
    out_sub[nz, 0] = np.clip(pm_r[nz] / a_norm[nz], 0, 255).astype(np.uint8)
    out_sub[nz, 1] = np.clip(pm_g[nz] / a_norm[nz], 0, 255).astype(np.uint8)
    out_sub[nz, 2] = np.clip(pm_b[nz] / a_norm[nz], 0, 255).astype(np.uint8)
    out_sub[nz, 3] = np.clip(a_res[nz], 0, 255).astype(np.uint8)

    out_im = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    ox = (tw - new_w) // 2
    oy = (th - new_h) // 2
    out_im.paste(Image.fromarray(out_sub, mode="RGBA"), (ox, oy))
    return out_im


def matte_white_bg(rgb_in, punch_holes_min_area=None, punch_seeds=None, protect_flame=True, keep_components_min_area=400):
    rgb = rgb_in.astype(np.float32).copy()
    h, w, _ = rgb.shape
    min_ch = rgb.min(axis=2)
    max_ch = rgb.max(axis=2)
    chroma = max_ch - min_ch

    flame_interior = np.zeros((h, w), dtype=bool)
    if protect_flame:
        is_yellow = (rgb[:, :, 0] > 195) & (rgb[:, :, 1] > 180) & (rgb[:, :, 2] < 180)
        if is_yellow.any():
            flame_interior = erode_bool(dilate_bool(is_yellow, 14), 14)

    is_bg_cand = (min_ch >= 242) & (chroma <= 12) & (~flame_interior)

    _, labels, _, _ = cv2.connectedComponentsWithStats(is_bg_cand.astype(np.uint8), connectivity=4)
    border_labels = set(labels[0, :]) | set(labels[h - 1, :]) | set(labels[:, 0]) | set(labels[:, w - 1])
    border_labels.discard(0)
    bg = np.isin(labels, list(border_labels))

    if punch_holes_min_area is not None:
        pure_w = (min_ch >= 249) & (chroma <= 6) & (~bg) & (~flame_interior)
        n2, l2, s2, _ = cv2.connectedComponentsWithStats(pure_w.astype(np.uint8), connectivity=4)
        for lbl in range(1, n2):
            if s2[lbl, cv2.CC_STAT_AREA] >= punch_holes_min_area:
                bg |= (l2 == lbl)

    if punch_seeds:
        for (sx, sy) in punch_seeds:
            lbl = labels[sy, sx]
            if lbl != 0:
                bg |= (labels == lbl)

    if protect_flame and flame_interior.any():
        fw = flame_interior & (min_ch >= 238)
        rgb[fw, 0] = 254.0
        rgb[fw, 1] = 249.0
        rgb[fw, 2] = 188.0

    fg = ~bg
    nf, lf, sf, _ = cv2.connectedComponentsWithStats(fg.astype(np.uint8), connectivity=8)
    for lbl in range(1, nf):
        if sf[lbl, cv2.CC_STAT_AREA] < keep_components_min_area:
            bg |= (lf == lbl)

    bg_d3 = dilate_bool(bg, 3)
    fringe = bg_d3 & (~bg)

    alpha = np.where(bg, 0.0, 1.0).astype(np.float32)
    min_ch_u = rgb.min(axis=2)
    fringe_alpha = np.clip((251.0 - min_ch_u) / 112.0, 0.0, 1.0)
    alpha = np.where(fringe, np.minimum(alpha, fringe_alpha), alpha)

    out_rgb = rgb.copy()
    semi = (alpha > 0.01) & (alpha < 0.99)
    a3 = alpha[semi, None]
    out_rgb[semi] = np.clip((rgb[semi] - (1.0 - a3) * 255.0) / np.maximum(a3, 0.08), 0, 255)
    out_rgb[alpha <= 0.01] = 0.0

    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = np.clip(out_rgb, 0, 255).astype(np.uint8)
    rgba[:, :, 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)
    return rgba


def build_heroes():
    # 1..5 heroes
    specs = [
        ("hero_ranger.jpg", "hero.ranger.png", dict(punch_seeds=[(702, 605)], protect_flame=True)),
        ("hero_blade.jpg", "hero.blade.png", dict(punch_holes_min_area=1500, protect_flame=True, keep_components_min_area=200)),
        ("hero_storm.jpg", "hero.storm.png", dict(protect_flame=True)),
        ("hero_queen.jpg", "hero.queen.png", dict(protect_flame=True)),
        ("hero_tycoon.jpg", "hero.tycoon.png", dict(protect_flame=True)),
    ]
    for src, dst, kw in specs:
        im = np.array(Image.open(os.path.join(RAW_NANO, src)).convert("RGB"))
        rgba = matte_white_bg(im, **kw)
        out = premult_resize_rgba(rgba, (192, 192), margin_ratio=0.05)
        out.save(os.path.join(OUT_SPRITES, dst), optimize=True)
        print(f"Built {dst}")

    # 6. hero.berserker & 7. hero.berserker_short
    im_b = np.array(Image.open(os.path.join(RAW_NANO, "hero_berserker.jpg")).convert("RGB"))
    rgba_b = matte_white_bg(im_b, protect_flame=False)
    out_b = premult_resize_rgba(rgba_b, (192, 192), margin_ratio=0.05)
    out_b.save(os.path.join(OUT_SPRITES, "hero.berserker.png"), optimize=True)
    print("Built hero.berserker.png")

    a_b = rgba_b[:, :, 3]
    ys, xs = np.where(a_b > 20)
    bx0, bx1 = int(xs.min()), int(xs.max())
    by0, by1 = int(ys.min()), int(ys.max())
    crop = rgba_b[by0:by1 + 1, bx0:bx1 + 1]
    ch, cw, _ = crop.shape
    s1, s2 = int(cw * 0.30), int(cw * 0.73)
    p_left = Image.fromarray(crop[:, :s1], mode="RGBA").resize((int(round(s1 * 0.90)), ch), Image.Resampling.LANCZOS)
    p_mid = Image.fromarray(crop[:, s1:s2], mode="RGBA").resize((int(round((s2 - s1) * 0.62)), ch), Image.Resampling.LANCZOS)
    p_right = Image.fromarray(crop[:, s2:], mode="RGBA").resize((int(round((cw - s2) * 0.80)), ch), Image.Resampling.LANCZOS)

    pad = 50
    w1, w2, w3 = p_left.width, p_mid.width, p_right.width
    short_im = Image.new("RGBA", (w1 + w2 + w3 + pad * 2, ch + pad * 2), (0, 0, 0, 0))
    short_im.paste(p_left, (pad, pad))
    short_im.paste(p_mid, (pad + w1, pad))
    short_im.paste(p_right, (pad + w1 + w2, pad))

    s_arr = np.array(short_im, dtype=np.float32)
    mask_opaque = s_arr[:, :, 3] > 180
    s_arr[mask_opaque, 0] = np.clip(s_arr[mask_opaque, 0] * 1.07 + 12, 0, 255)
    s_arr[mask_opaque, 1] = np.clip(s_arr[mask_opaque, 1] * 0.91, 0, 255)
    s_arr[mask_opaque, 2] = np.clip(s_arr[mask_opaque, 2] * 0.85, 0, 255)
    short_im = Image.fromarray(s_arr.astype(np.uint8), mode="RGBA")

    draw = ImageDraw.Draw(short_im)
    red, red_dark = (206, 59, 52, 235), (175, 36, 32, 245)
    sw, sh = short_im.size
    for cx, cy, r in [(int(sw * 0.40), int(sh * 0.36), 24), (int(sw * 0.67), int(sh * 0.33), 20)]:
        for dx, dy in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
            draw.line([(cx + dx * r * 0.25, cy + dy * r), (cx + dx * r * 0.45, cy + dy * r * 0.45), (cx + dx * r, cy + dy * r * 0.25)], fill=red_dark, width=6, joint="curve")
    for y_sign in (-1, 1):
        base_y = int(sh * (0.5 + y_sign * 0.27))
        for i in range(4):
            x_s = int(sw * (0.28 + i * 0.14))
            draw.line([(x_s, base_y), (x_s + 26, base_y + y_sign * 16), (x_s + 42, base_y - y_sign * 4)], fill=red, width=5)
    tx, ty = int(sw * 0.91), int(sh * 0.50)
    for x1, y1, x2, y2, col, wd in [
        (tx - 38, ty - 38, tx + 16, ty - 14, red, 6),
        (tx - 38, ty + 38, tx + 16, ty + 14, red, 6),
        (tx - 55, ty - 52, tx - 10, ty - 26, red_dark, 4),
        (tx - 55, ty + 52, tx - 10, ty + 26, red_dark, 4),
    ]:
        draw.line([(x1, y1), (x2, y2)], fill=col, width=wd)

    out_bs = premult_resize_rgba(np.array(short_im), (192, 192), margin_ratio=0.14)
    out_bs.save(os.path.join(OUT_SPRITES, "hero.berserker_short.png"), optimize=True)
    print("Built hero.berserker_short.png")


def extract_from_graph_paper(crop_rgb, keep_largest_n=1, barrier_gray=162, barrier_chroma=36, close_r=1,
                             clean_bottom_shadow_y=None, clean_left_streak_x=None):
    """Extract dark-outlined hand-drawn character from concept-doodle.jpg with zero cream JPEG halo."""
    rgb = crop_rgb.astype(np.float32)
    h, w, _ = rgb.shape
    gray = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    chroma = rgb.max(axis=2) - rgb.min(axis=2)

    barrier = (gray < barrier_gray) | (chroma > barrier_chroma)
    barrier_closed = erode_bool(dilate_bool(barrier, close_r), close_r) if close_r > 0 else barrier

    bg_cand = ~barrier_closed
    _, labels, _, _ = cv2.connectedComponentsWithStats(bg_cand.astype(np.uint8), connectivity=4)
    border_lbls = set(labels[0, :]) | set(labels[h - 1, :]) | set(labels[:, 0]) | set(labels[:, w - 1])
    border_lbls.discard(0)
    bg = np.isin(labels, list(border_lbls))

    if clean_bottom_shadow_y is not None:
        sz = np.zeros((h, w), dtype=bool)
        sz[int(h * clean_bottom_shadow_y):, :] = True
        bg |= sz & (gray > 125) & (chroma < 28)

    if clean_left_streak_x is not None:
        lz = np.zeros((h, w), dtype=bool)
        lz[:, :int(w * clean_left_streak_x)] = True
        bg |= lz & (gray > 118) & (chroma < 26)

    fg = ~bg
    nf, lf, sf, _ = cv2.connectedComponentsWithStats(fg.astype(np.uint8), connectivity=8)
    if nf > 1:
        areas = sorted([(sf[i, cv2.CC_STAT_AREA], i) for i in range(1, nf)], reverse=True)
        keep_ids = {lbl for _, lbl in areas[:keep_largest_n]}
        fg = np.isin(lf, list(keep_ids))
    bg = ~fg

    # Aggressive exterior paper-halo removal: any pixel within 2px of bg that is pale cream/gray gets cleanly unmixed
    paper_ref = np.array([239.0, 233.0, 217.0], dtype=np.float32)
    bg_d2 = dilate_bool(bg, 2)
    fringe = bg_d2 & (~bg)
    dist_p = np.linalg.norm(rgb - paper_ref[None, None, :], axis=2)

    # Also treat any light exterior pixel right on the 1px outer boundary as transparent if close to paper color
    bg_d1 = dilate_bool(bg, 1) & (~bg)
    pale_outer = bg_d1 & (gray > 165) & (chroma < 32)
    bg |= pale_outer

    bg_d2 = dilate_bool(bg, 2)
    fringe = bg_d2 & (~bg)

    alpha = np.where(bg, 0.0, 1.0).astype(np.float32)
    fringe_a = np.clip((dist_p - 28.0) / 88.0, 0.0, 1.0)
    alpha = np.where(fringe, np.minimum(alpha, fringe_a), alpha)

    out_rgb = rgb.copy()
    semi = (alpha > 0.03) & (alpha < 0.98)
    a3 = alpha[semi, None]
    out_rgb[semi] = np.clip((rgb[semi] - (1.0 - a3) * paper_ref[None, :]) / np.maximum(a3, 0.16), 0, 255)
    # Clamp semi-transparent ink edge colors slightly cooler/darker toward #1F2A48 so zero warm-cream fringe remains
    out_rgb[semi] = np.clip(out_rgb[semi] * 0.86, 0, 255)
    out_rgb[alpha <= 0.03] = 0.0

    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = np.clip(out_rgb, 0, 255).astype(np.uint8)
    rgba[:, :, 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)
    return rgba


def build_concept_extractions():
    cd = np.array(Image.open(CONCEPT_PATH).convert("RGB"))

    # 1. enemy.chaser (Ink Spider, 128x128)
    crop_sp = cd[136:238, 70:198]
    rgba_sp = extract_from_graph_paper(crop_sp, keep_largest_n=1, barrier_gray=155, barrier_chroma=40, close_r=0)
    out_sp = premult_resize_rgba(rgba_sp, (128, 128), margin_ratio=0.07)
    out_sp.save(os.path.join(OUT_SPRITES, "enemy.chaser.png"), optimize=True)
    print("Built enemy.chaser.png")

    # 2. enemy.tank (Grumpy Red-Blue 2B Eraser, 128x128)
    crop_er = cd[60:186, 194:298]
    rgba_er = extract_from_graph_paper(crop_er, keep_largest_n=1, barrier_gray=160, barrier_chroma=34, close_r=1, clean_bottom_shadow_y=0.84)
    # Tint the top pale rubber cap (y < 46% of crop, bright neutral pixels) classic school-eraser sky-blue!
    er_f = rgba_er.astype(np.float32)
    h_e, w_e, _ = er_f.shape
    yy = np.arange(h_e)[:, None]
    top_rubber = (yy < int(h_e * 0.44)) & (er_f[:, :, 3] > 200) & (er_f[:, :, 0] > 185) & (er_f[:, :, 1] > 180) & (er_f[:, :, 2] > 170)
    # Tint top cap soft stationery blue #A8CBE0 while keeping pencil shading intact
    er_f[top_rubber, 0] *= 0.72
    er_f[top_rubber, 1] *= 0.88
    er_f[top_rubber, 2] = np.clip(er_f[top_rubber, 2] * 1.04, 0, 255)
    out_er = premult_resize_rgba(er_f.astype(np.uint8), (128, 128), margin_ratio=0.06)
    out_er.save(os.path.join(OUT_SPRITES, "enemy.tank.png"), optimize=True)
    print("Built enemy.tank.png")

    # 3. enemy.bomber (Correction-Fluid Slime + Snug Royal-Blue Cap, 128x128)
    crop_sl = cd[486:586, 206:332]
    rgba_sl = extract_from_graph_paper(crop_sl, keep_largest_n=1, barrier_gray=164, barrier_chroma=38, close_r=1,
                                       clean_bottom_shadow_y=0.90, clean_left_streak_x=0.20)
    sl_256 = premult_resize_rgba(rgba_sl, (256, 256), margin_ratio=0.14)
    work_sl = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    work_sl.paste(sl_256, (0, 14), sl_256)

    # Seat royal-blue bottle screw-cap snugly onto the slime's dome (y ~ 54..102, hugging the head curve!)
    cap = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    dc = ImageDraw.Draw(cap)
    ink = (31, 42, 72, 255)
    blue = (59, 82, 132, 255)
    blue_lt = (108, 142, 204, 255)
    blue_dk = (40, 56, 94, 255)
    cap_poly = [(104, 48), (174, 38), (184, 80), (100, 92)]
    dc.polygon(cap_poly, fill=blue, outline=ink)
    dc.polygon([(107, 50), (172, 41), (176, 54), (105, 63)], fill=blue_lt)
    dc.polygon([(156, 43), (174, 38), (184, 80), (165, 83)], fill=blue_dk)
    for t in [0.16, 0.30, 0.44, 0.58, 0.72, 0.86]:
        xt = int(104 + (174 - 104) * t)
        yt = int(48 + (38 - 48) * t)
        xb = int(100 + (184 - 100) * t)
        yb = int(92 + (80 - 92) * t)
        dc.line([(xt, yt + 3), (xb, yb - 3)], fill=ink, width=3)
    rim = [(94, 84), (189, 71), (191, 83), (96, 97)]
    dc.polygon(rim, fill=blue, outline=ink)
    for off in [(0, 0), (1, 1)]:
        dc.line([(p[0] + off[0], p[1] + off[1]) for p in cap_poly + [cap_poly[0]]], fill=ink, width=4)
        dc.line([(p[0] + off[0], p[1] + off[1]) for p in rim + [rim[0]]], fill=ink, width=4)
    work_sl.alpha_composite(cap)
    out_sl = premult_resize_rgba(np.array(work_sl), (128, 128), margin_ratio=0.06)
    out_sl.save(os.path.join(OUT_SPRITES, "enemy.bomber.png"), optimize=True)
    print("Built enemy.bomber.png")

    # 4. enemy.boss_body (W10 Cardboard Box King, 320x320)
    crop_boss = cd[62:350, 862:1194]
    rgba_boss = extract_from_graph_paper(crop_boss, keep_largest_n=1, barrier_gray=160, barrier_chroma=34, close_r=1, clean_bottom_shadow_y=0.89)
    boss_im = Image.fromarray(rgba_boss, mode="RGBA").transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    out_boss = premult_resize_rgba(np.array(boss_im), (320, 320), margin_ratio=0.04)
    r, g, b, a = out_boss.split()
    rgb_sharp = Image.merge("RGB", (r, g, b)).filter(ImageFilter.UnsharpMask(radius=1.2, percent=95, threshold=4))
    out_boss = Image.merge("RGBA", (*rgb_sharp.split(), a))
    out_boss.save(os.path.join(OUT_SPRITES, "enemy.boss_body.png"), optimize=True)
    print("Built enemy.boss_body.png")

    # 5. enemy.boss_body_broken (W10 Torn-Open Cardboard Fury State, 320x320)
    # Preserve 100% of original jagged cardboard teeth & torn flaps; ignite mouth interior & eyes with crimson-gold fury + sketchy cracks!
    broken = out_boss.copy()
    b_arr = np.array(broken, dtype=np.float32)
    op = b_arr[:, :, 3] > 180
    # Warm enraged tint on box
    b_arr[op, 0] = np.clip(b_arr[op, 0] * 1.06 + 8, 0, 255)
    b_arr[op, 1] = np.clip(b_arr[op, 1] * 0.93, 0, 255)
    b_arr[op, 2] = np.clip(b_arr[op, 2] * 0.88, 0, 255)

    # Recolor the existing dark cross-hatched mouth cavity (y=138..194, x=112..216) to glowing crimson-red while keeping cardboard teeth crisp!
    yy, xx = np.ogrid[:320, :320]
    mouth_roi = (yy >= 138) & (yy <= 196) & (xx >= 112) & (xx <= 216)
    lum = 0.299 * b_arr[:, :, 0] + 0.587 * b_arr[:, :, 1] + 0.114 * b_arr[:, :, 2]
    mouth_dark = mouth_roi & op & (lum < 135)
    b_arr[mouth_dark, 0] = np.clip(b_arr[mouth_dark, 0] * 0.6 + 155, 0, 255)
    b_arr[mouth_dark, 1] = np.clip(b_arr[mouth_dark, 1] * 0.35 + 16, 0, 255)
    b_arr[mouth_dark, 2] = np.clip(b_arr[mouth_dark, 2] * 0.30 + 18, 0, 255)
    broken = Image.fromarray(b_arr.astype(np.uint8), mode="RGBA")

    ov = Image.new("RGBA", (640, 640), (0, 0, 0, 0))
    db = ImageDraw.Draw(ov)
    ink = (31, 42, 72, 255)
    red = (206, 59, 52, 255)
    red_glow = (242, 92, 72, 235)
    yellow = (242, 228, 76, 240)

    # Fiery golden-red inner spark glowing deep inside the open jagged mouth
    db.line([(260, 326), (318, 314), (366, 330), (410, 312)], fill=yellow, width=7, joint="curve")

    # Glowing angry red pupils aligned precisely into the boss's two eye sockets (2x coords)
    for (ex, ey) in [(306, 240), (392, 232)]:
        db.ellipse([(ex - 13, ey - 13), (ex + 13, ey + 13)], fill=red, outline=ink, width=4)
        db.ellipse([(ex - 5, ey - 5), (ex + 5, ey + 5)], fill=yellow)
    db.line([(274, 200), (332, 228)], fill=red, width=9)
    db.line([(424, 192), (368, 224)], fill=red, width=9)

    # Sketchy jagged cardboard cracks radiating from forehead & jaw
    cracks = [
        [(344, 148), (336, 190), (350, 218)],
        [(338, 144), (294, 122), (262, 96)],
        [(352, 144), (398, 122), (432, 96)],
        [(252, 316), (210, 304), (180, 322)],
        [(430, 308), (470, 294), (502, 312)],
        [(346, 376), (336, 424), (354, 460)],
    ]
    for pts in cracks:
        db.line(pts, fill=ink, width=8, joint="curve")
        db.line([(p[0] + 2, p[1] + 2) for p in pts], fill=red_glow, width=4, joint="curve")

    # Manga red-pen anger pop-veins near top corners
    for cx, cy in [(214, 174), (470, 166)]:
        for dx, dy in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
            db.line([(cx + dx * 6, cy + dy * 24), (cx + dx * 12, cy + dy * 12), (cx + dx * 24, cy + dy * 6)], fill=red, width=6, joint="curve")

    ov_320 = ov.resize((320, 320), Image.Resampling.LANCZOS)
    broken.alpha_composite(ov_320)
    broken.save(os.path.join(OUT_SPRITES, "enemy.boss_body_broken.png"), optimize=True)
    print("Built enemy.boss_body_broken.png")


if __name__ == "__main__":
    build_heroes()
    build_concept_extractions()
