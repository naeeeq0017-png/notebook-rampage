import math
import os
import random
import tempfile
import fitz
import numpy as np
from PIL import Image, ImageDraw

ROOT = r"C:\Users\86152\orca\workspaces\notebook-rampage\agy-art"
OUT_SPRITES = os.path.join(ROOT, "assets-src", "sprites")
PAPER_PATH = os.path.join(ROOT, "public", "art", "paper-tile.jpg")
SCRATCH = r"C:\Users\86152\AppData\Roaming\orca\agy-sessions\66c55e4e99e772f08ac4c26988069459\brain\8f8774fe-2704-46d9-9cc4-a8e589e2af89\scratch"
os.makedirs(OUT_SPRITES, exist_ok=True)
os.makedirs(SCRATCH, exist_ok=True)

# Stationery palette matching PRODUCTION_SPEC_V1.md
INK = "#1F2A48"
INK_BLUE = "#3B5284"
INK_BLUE_LT = "#7C9ED0"
INK_RED = "#CE3B34"
INK_RED_DK = "#962420"
INK_RED_LT = "#EA6A60"
YELLOW = "#F2E44C"
YELLOW_DK = "#D9BE28"
GREEN = "#3F8E5B"
GREEN_DK = "#275A3A"
PAPER = "#FAF8F2"
PAPER_SH = "#E5DFD0"
PINK = "#D86875"
GRAY = "#5C626E"
GRAY_LT = "#A9B4C2"
GRID_BLUE = "#B5CFD9"


class DoodleSVG:
    """Hand-drawn ballpoint-pen SVG builder with double-pass sketchy ink & clipped diagonal cross-hatching."""

    def __init__(self, w, h, seed=42):
        self.w = w
        self.h = h
        self.rng = random.Random(seed)
        self.defs = []
        self.elems = []
        self._cid = 0

    def _jit(self, amt):
        return self.rng.uniform(-amt, amt)

    def _subdivide_pts(self, pts, closed=False, seg_len=14.0, jitter=0.9):
        out = []
        n = len(pts)
        count = n if closed else n - 1
        for i in range(count):
            x0, y0 = pts[i]
            x1, y1 = pts[(i + 1) % n]
            dist = math.hypot(x1 - x0, y1 - y0)
            steps = max(1, int(dist / seg_len))
            for s in range(steps):
                t = s / steps
                px = x0 + (x1 - x0) * t
                py = y0 + (y1 - y0) * t
                if s > 0:
                    px += self._jit(jitter)
                    py += self._jit(jitter)
                out.append((px, py))
        if not closed:
            out.append(pts[-1])
        return out

    def _pts_to_d(self, pts, closed=False):
        if not pts:
            return ""
        parts = [f"M {pts[0][0]:.2f} {pts[0][1]:.2f}"]
        for x, y in pts[1:]:
            parts.append(f"L {x:.2f} {y:.2f}")
        if closed:
            parts.append("Z")
        return " ".join(parts)

    def poly(self, pts, fill="none", stroke=INK, sw=3.2, jitter=0.9, double_ink=True, opacity=1.0, hatch=None, hatch_angle=38, hatch_step=7.5, hatch_col=INK, hatch_op=0.28):
        if fill != "none":
            p_fill = self._subdivide_pts(pts, closed=True, seg_len=16.0, jitter=jitter * 0.5)
            d_fill = self._pts_to_d(p_fill, closed=True)
            self.elems.append(f'<path d="{d_fill}" fill="{fill}" fill-opacity="{opacity:.2f}" stroke="none"/>')
        if hatch:
            # Exact mathematical line-polygon clipping in Python (100% renderer-independent, zero outside spill!)
            xs = [p[0] for p in pts]
            ys = [p[1] for p in pts]
            cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
            rad = math.hypot(max(xs) - min(xs), max(ys) - min(ys)) * 0.65 + 8
            lines = []
            angles = [hatch_angle] + ([hatch_angle + 84] if hatch == "cross" else [])
            for a_idx, deg in enumerate(angles):
                step = hatch_step * (1.25 if a_idx == 1 else 1.0)
                ang = math.radians(deg)
                dx, dy = math.cos(ang), math.sin(ang)
                nx, ny = -dy, dx
                k = -rad
                n_poly = len(pts)
                while k <= rad:
                    ox, oy = cx + nx * k, cy + ny * k
                    # Find all parametric intersections t of line O + t*D with polygon edges
                    ts = []
                    for ei in range(n_poly):
                        ax, ay = pts[ei]
                        bx, by = pts[(ei + 1) % n_poly]
                        ex, ey = bx - ax, by - ay
                        denom = dx * ey - dy * ex
                        if abs(denom) < 1e-7:
                            continue
                        rx, ry = ax - ox, ay - oy
                        t_val = (rx * ey - ry * ex) / denom
                        u_val = (rx * dy - ry * dx) / denom
                        if 0.0 <= u_val < 1.0:
                            ts.append(t_val)
                    ts.sort()
                    for pi in range(0, len(ts) - 1, 2):
                        t0, t1 = ts[pi], ts[pi + 1]
                        if t1 - t0 > 2.5:
                            # Inset slightly inside polygon stroke so hatch never pokes out
                            t0 += 1.2
                            t1 -= 1.2
                            if t1 > t0:
                                x1, y1 = ox + dx * t0, oy + dy * t0
                                x2, y2 = ox + dx * t1, oy + dy * t1
                                lines.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"/>')
                    k += step + self._jit(0.8)
            if lines:
                self.elems.append(
                    f'<g stroke="{hatch_col}" stroke-width="1.35" stroke-opacity="{hatch_op:.2f}" stroke-linecap="round">'
                    + "".join(lines) + "</g>"
                )
        if stroke != "none" and sw > 0:
            p1 = self._subdivide_pts(pts, closed=True, seg_len=14.0, jitter=jitter)
            self.elems.append(f'<path d="{self._pts_to_d(p1, True)}" fill="none" stroke="{stroke}" stroke-width="{sw:.2f}" stroke-linecap="round" stroke-linejoin="round"/>')
            if double_ink:
                p2 = self._subdivide_pts([(x + self._jit(0.8), y + self._jit(0.8)) for x, y in pts], closed=True, seg_len=14.0, jitter=jitter * 1.15)
                self.elems.append(f'<path d="{self._pts_to_d(p2, True)}" fill="none" stroke="{stroke}" stroke-width="{sw * 0.45:.2f}" stroke-opacity="0.65" stroke-linecap="round" stroke-linejoin="round"/>')

    def line(self, pts, stroke=INK, sw=2.6, jitter=0.8, double_ink=False, dash=None, opacity=1.0):
        p1 = self._subdivide_pts(pts, closed=False, seg_len=12.0, jitter=jitter)
        da = f' stroke-dasharray="{dash}"' if dash else ""
        self.elems.append(f'<path d="{self._pts_to_d(p1, False)}" fill="none" stroke="{stroke}" stroke-width="{sw:.2f}" stroke-opacity="{opacity:.2f}" stroke-linecap="round" stroke-linejoin="round"{da}/>')
        if double_ink:
            p2 = self._subdivide_pts([(x + self._jit(0.9), y + self._jit(0.9)) for x, y in pts], closed=False, seg_len=12.0, jitter=jitter * 1.2)
            self.elems.append(f'<path d="{self._pts_to_d(p2, False)}" fill="none" stroke="{stroke}" stroke-width="{sw * 0.45:.2f}" stroke-opacity="{opacity * 0.55:.2f}" stroke-linecap="round" stroke-linejoin="round"{da}/>')

    def ellipse(self, cx, cy, rx, ry, fill="none", stroke=INK, sw=3.0, n=28, jitter=0.75, **kw):
        pts = [(cx + rx * math.cos(2 * math.pi * i / n), cy + ry * math.sin(2 * math.pi * i / n)) for i in range(n)]
        self.poly(pts, fill=fill, stroke=stroke, sw=sw, jitter=jitter, **kw)

    def raw(self, s):
        self.elems.append(s)

    def render_rgba(self, out_w, out_h, supersample=3, add_grain=True, seed=101):
        svg_str = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}">'
            f'<defs>{"".join(self.defs)}</defs>'
            f'{"".join(self.elems)}'
            f'</svg>'
        )
        with tempfile.NamedTemporaryFile(suffix=".svg", delete=False) as tf:
            tf.write(svg_str.encode("utf-8"))
            tmp_path = tf.name
        try:
            doc = fitz.open(tmp_path)
            page = doc[0]
            sw = out_w * supersample
            sh = out_h * supersample
            mat = fitz.Matrix(sw / page.rect.width, sh / page.rect.height)
            pix = page.get_pixmap(matrix=mat, alpha=True)
            im = Image.frombytes("RGBA", (pix.width, pix.height), pix.samples)
            doc.close()
        finally:
            os.remove(tmp_path)

        arr = np.array(im, dtype=np.float32)
        if add_grain:
            # Add authentic subtle colored-pencil / matte paper tooth grain ONLY to colored interior pixels
            rng = np.random.default_rng(seed)
            h, w, _ = arr.shape
            noise = rng.normal(0.0, 5.5, size=(h, w, 1)).astype(np.float32)
            # Soften noise slightly to mimic paper fiber tooth
            from PIL import ImageFilter
            n_im = Image.fromarray(np.clip(noise[:, :, 0] + 128, 0, 255).astype(np.uint8), mode="L").filter(ImageFilter.GaussianBlur(0.6))
            n_arr = (np.array(n_im, dtype=np.float32) - 128.0)[:, :, None]
            lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
            interior = (arr[:, :, 3] > 140) & (lum > 75)
            arr[:, :, :3] = np.where(interior[:, :, None], np.clip(arr[:, :, :3] + n_arr * 1.15, 0, 255), arr[:, :, :3])

        # Premultiplied LANCZOS downscale to exact (out_w, out_h)
        a = arr[:, :, 3] / 255.0
        pm = np.zeros_like(arr)
        pm[:, :, :3] = arr[:, :, :3] * a[:, :, None]
        pm[:, :, 3] = arr[:, :, 3]
        chs = []
        for c in range(4):
            ci = Image.fromarray(np.clip(pm[:, :, c], 0, 255).astype(np.uint8), mode="L").resize((out_w, out_h), Image.Resampling.LANCZOS)
            chs.append(np.array(ci, dtype=np.float32))
        pr, pg, pb, pa = chs
        an = pa / 255.0
        out = np.zeros((out_h, out_w, 4), dtype=np.uint8)
        nz = pa > 2.0
        out[nz, 0] = np.clip(pr[nz] / an[nz], 0, 255).astype(np.uint8)
        out[nz, 1] = np.clip(pg[nz] / an[nz], 0, 255).astype(np.uint8)
        out[nz, 2] = np.clip(pb[nz] / an[nz], 0, 255).astype(np.uint8)
        out[nz, 3] = np.clip(pa[nz], 0, 255).astype(np.uint8)
        return Image.fromarray(out, mode="RGBA")


def draw_doodle_eyes(d, x1, y1, x2, y2, r=8, angry=True, brow_col=INK, pupil_col=INK):
    for (ex, ey, side) in [(x1, y1, -1), (x2, y2, 1)]:
        d.ellipse(ex, ey, r, r * 0.92, fill="#FFFFFF", stroke=INK, sw=2.6, jitter=0.45, double_ink=False)
        d.ellipse(ex + r * 0.25, ey, r * 0.42, r * 0.44, fill=pupil_col, stroke="none", jitter=0.2)
        if angry:
            d.line([(ex - r * 1.0, ey - r * (0.95 - side * 0.35)), (ex + r * 0.95, ey - r * (0.95 + side * 0.35))], stroke=brow_col, sw=3.6, jitter=0.4)


def make_enemy_dasher():
    # 128x128 (drawn on 256x256 canvas) — Razor folded origami paper dart facing strictly RIGHT
    d = DoodleSVG(256, 256, seed=11)
    # Upper & lower swept dart wings
    d.poly([(240, 128), (54, 42), (82, 114), (240, 128)], fill=PAPER, stroke=INK, sw=4.2, hatch="single", hatch_angle=32, hatch_step=10, hatch_op=0.14)
    d.poly([(240, 128), (54, 214), (82, 142), (240, 128)], fill=PAPER_SH, stroke=INK, sw=4.2, hatch="single", hatch_angle=-35, hatch_step=8.5, hatch_op=0.25)
    # Inner sharp center keel folds
    d.poly([(240, 128), (28, 96), (62, 128)], fill=PAPER, stroke=INK, sw=3.8, hatch="single", hatch_angle=45, hatch_step=9, hatch_op=0.18)
    d.poly([(240, 128), (28, 160), (62, 128)], fill="#DDD6C4", stroke=INK, sw=3.8, hatch="cross", hatch_angle=-40, hatch_step=9, hatch_op=0.26)
    # Bold aggressive red grading-pen racing stripes on wings
    d.poly([(165, 95), (96, 66), (112, 82), (178, 106)], fill=INK_RED, stroke=INK, sw=2.6, double_ink=False)
    d.poly([(165, 161), (96, 190), (112, 174), (178, 150)], fill=INK_RED, stroke=INK, sw=2.6, double_ink=False)
    # Small taped masking tape reinforcement on dart spine
    d.poly([(110, 116), (128, 114), (126, 142), (108, 140)], fill=YELLOW, stroke=INK, sw=2.2, opacity=0.85, double_ink=False)
    # Fierce slanted doodle eyes near front nose
    d.poly([(154, 108), (186, 118), (162, 124)], fill="#FFFFFF", stroke=INK, sw=2.6, double_ink=False)
    d.ellipse(171, 118, 3.8, 3.8, fill=INK_RED, stroke="none")
    d.poly([(154, 148), (186, 138), (162, 132)], fill="#FFFFFF", stroke=INK, sw=2.6, double_ink=False)
    d.ellipse(171, 138, 3.8, 3.8, fill=INK_RED, stroke="none")
    # Center fold ink crease
    d.line([(62, 128), (238, 128)], stroke=INK, sw=3.8, double_ink=True)
    return d.render_rgba(128, 128, supersample=3, seed=11)


def make_enemy_shooter():
    # 128x128 — Chunky Red Grading-Pen Turret facing strictly RIGHT
    d = DoodleSVG(256, 256, seed=22)
    # Rear metallic clicker cap (left)
    d.poly([(22, 106), (54, 102), (54, 154), (22, 150)], fill=GRAY_LT, stroke=INK, sw=4.0, hatch="single", hatch_step=7, hatch_op=0.32)
    # Side metallic pocket-clip stabilizer fins (top & bottom)
    d.poly([(62, 86), (156, 62), (172, 74), (156, 94), (66, 100)], fill=GRAY_LT, stroke=INK, sw=3.8, hatch="single", hatch_step=8, hatch_op=0.25)
    d.poly([(62, 170), (156, 194), (172, 182), (156, 162), (66, 156)], fill=GRAY_LT, stroke=INK, sw=3.8, hatch="single", hatch_step=8, hatch_op=0.30)
    # Main chunky red grading-pen barrel
    d.poly([(48, 86), (178, 86), (186, 128), (178, 170), (48, 170)], fill=INK_RED, stroke=INK, sw=4.6, hatch="single", hatch_angle=-35, hatch_step=9, hatch_col=INK_RED_DK, hatch_op=0.35)
    # Gloss highlight band along upper barrel
    d.poly([(56, 95), (170, 95), (170, 108), (56, 108)], fill=INK_RED_LT, stroke="none", opacity=0.7)
    # Metallic cone muzzle + sharp steel nib pointing RIGHT
    d.poly([(176, 94), (222, 114), (222, 142), (176, 162)], fill=PAPER, stroke=INK, sw=4.2, hatch="single", hatch_angle=40, hatch_step=8, hatch_op=0.24)
    d.poly([(220, 116), (244, 128), (220, 140)], fill=INK_RED, stroke=INK, sw=3.8)
    d.ellipse(240, 128, 5, 5, fill=INK_RED_LT, stroke=INK, sw=2.2)
    # Decorative chrome ring bands
    d.line([(68, 88), (68, 168)], stroke=PAPER, sw=4.0)
    d.line([(74, 88), (74, 168)], stroke=INK, sw=3.2)
    # Angry glaring eyes on the right front of barrel
    d.ellipse(134, 111, 13, 12, fill="#FFFFFF", stroke=INK, sw=3.4)
    d.ellipse(140, 112, 5.5, 5.5, fill=INK, stroke="none")
    d.ellipse(134, 145, 13, 12, fill="#FFFFFF", stroke=INK, sw=3.4)
    d.ellipse(140, 144, 5.5, 5.5, fill=INK, stroke="none")
    # Furrowed fierce eyebrows pointing toward nose
    d.line([(122, 96), (150, 108)], stroke=INK, sw=4.8)
    d.line([(122, 160), (150, 148)], stroke=INK, sw=4.8)
    return d.render_rgba(128, 128, supersample=3, seed=22)


def make_enemy_elite():
    # 128x128 — Spiky Crumpled Exam-Paper Squad Leader with red crown & 3-stripe armband badge!
    d = DoodleSVG(256, 256, seed=33)
    # Outer spiky crumpled paper silhouette
    outer = [
        (228, 124), (206, 86), (218, 58), (176, 62), (146, 36), (112, 56),
        (72, 46), (62, 84), (32, 108), (48, 144), (34, 182), (76, 198),
        (106, 224), (150, 212), (188, 222), (208, 184), (234, 162)
    ]
    d.poly(outer, fill=PAPER, stroke=INK, sw=4.8, jitter=1.4, hatch="cross", hatch_angle=30, hatch_step=12, hatch_op=0.14)
    # Crumpled internal faceted shadow folds
    d.poly([(32, 108), (94, 118), (76, 198), (34, 182)], fill=PAPER_SH, stroke=INK, sw=2.6, hatch="single", hatch_step=8, hatch_op=0.28)
    d.poly([(146, 36), (154, 92), (206, 86), (176, 62)], fill=PAPER_SH, stroke=INK, sw=2.6, hatch="single", hatch_step=8, hatch_op=0.22)
    d.poly([(106, 224), (138, 168), (208, 184), (150, 212)], fill=PAPER_SH, stroke=INK, sw=2.6, hatch="single", hatch_step=8, hatch_op=0.28)
    # Faint crumpled blue math-grid strokes inside the paper ball!
    for seg in [[(88, 86), (168, 76)], [(84, 112), (182, 104)], [(116, 64), (124, 146)], [(148, 60), (156, 138)]]:
        d.line(seg, stroke=GRID_BLUE, sw=2.0, jitter=1.6, opacity=0.85)
    # Yellow tape patches
    d.poly([(60, 144), (88, 132), (96, 148), (68, 160)], fill=YELLOW, stroke=INK, sw=2.4, opacity=0.88)
    # Bold red squad-leader 3-stripe armband / crooked paper crown on top!
    crown = [(118, 56), (126, 20), (150, 42), (168, 16), (184, 44), (204, 24), (196, 62)]
    d.poly(crown, fill=INK_RED, stroke=INK, sw=4.0, hatch="single", hatch_step=8, hatch_col=INK_RED_DK, hatch_op=0.35)
    # Three white monitor stripes across red forehead band
    d.poly([(114, 58), (198, 60), (194, 82), (110, 80)], fill=INK_RED, stroke=INK, sw=3.2)
    for sx in [132, 152, 172]:
        d.line([(sx, 62), (sx - 2, 78)], stroke=PAPER, sw=4.2, jitter=0.3)
    # Fierce scowling eyes & jagged ink mouth facing right
    d.ellipse(152, 116, 15, 14, fill="#FFFFFF", stroke=INK, sw=3.6)
    d.ellipse(158, 117, 6.5, 6.5, fill=INK_RED, stroke=INK, sw=2.0)
    d.ellipse(196, 112, 14, 13, fill="#FFFFFF", stroke=INK, sw=3.6)
    d.ellipse(202, 113, 6.0, 6.0, fill=INK_RED, stroke=INK, sw=2.0)
    d.line([(134, 96), (170, 108)], stroke=INK, sw=5.4)
    d.line([(212, 92), (180, 106)], stroke=INK, sw=5.4)
    mouth = [(134, 150), (150, 164), (166, 148), (180, 166), (196, 148), (212, 160), (198, 184), (154, 186)]
    d.poly(mouth, fill=INK, stroke=INK, sw=3.2)
    return d.render_rgba(128, 128, supersample=3, seed=33)


def make_twin_red():
    # 256x256 (drawn on 512x512 canvas) — W5 Red Grading-Pen Chinese Class Rep Boss (CRIMSON HIGH-CONTRAST)
    d = DoodleSVG(512, 512, seed=44)
    # Swept blazing red-pen cape / wing blades (top & bottom)
    d.poly([(300, 170), (112, 46), (176, 132), (82, 116), (170, 198)], fill=INK_RED, stroke=INK, sw=6.0, hatch="single", hatch_angle=35, hatch_step=12, hatch_col=INK_RED_DK, hatch_op=0.40)
    d.poly([(300, 342), (112, 466), (176, 380), (82, 396), (170, 314)], fill=INK_RED, stroke=INK, sw=6.0, hatch="single", hatch_angle=-35, hatch_step=12, hatch_col=INK_RED_DK, hatch_op=0.40)
    # Twin long red grading-pen lance cannons mounted top & bottom pointing RIGHT!
    for sy in (-1, 1):
        cy = 256 + sy * 124
        d.poly([(180, cy - 22), (382, cy - 18), (382, cy + 18), (180, cy + 22)], fill=INK_RED, stroke=INK, sw=5.5, hatch="single", hatch_step=10, hatch_col=INK_RED_DK, hatch_op=0.3)
        d.poly([(380, cy - 18), (448, cy), (380, cy + 18)], fill=PAPER, stroke=INK, sw=5.0, hatch="single", hatch_step=9, hatch_op=0.22)
        d.poly([(436, cy - 7), (476, cy), (436, cy + 7)], fill=INK_RED, stroke=INK, sw=4.2)
        # Yellow highlighter flame rings on rear of pen cannons
        d.poly([(180, cy - 16), (124, cy), (180, cy + 16)], fill=YELLOW, stroke=INK, sw=3.6)

    # Central crisp folded exam-paper armored body (cream paper with strong crimson sash)
    hull = [(118, 176), (318, 144), (424, 256), (318, 368), (118, 336), (76, 256)]
    d.poly(hull, fill=PAPER, stroke=INK, sw=6.5, hatch="single", hatch_angle=40, hatch_step=14, hatch_op=0.14)
    # Lower shadow facet
    d.poly([(76, 256), (424, 256), (318, 368), (118, 336)], fill=PAPER_SH, stroke=INK, sw=3.5, hatch="single", hatch_angle=-38, hatch_step=11, hatch_op=0.20)
    # Giant Red Class-Monitor Neckerchief & Three-Stripe Armband Sash across hull!
    d.poly([(164, 166), (236, 156), (236, 356), (164, 346)], fill=INK_RED, stroke=INK, sw=5.0, hatch="single", hatch_step=11, hatch_col=INK_RED_DK, hatch_op=0.3)
    # 3 crisp white monitor stripes
    for sx in [182, 200, 218]:
        d.line([(sx, 168), (sx, 344)], stroke=PAPER, sw=6.5, jitter=0.5)
    # Red pioneer scarf knot pointing right
    d.poly([(226, 208), (298, 256), (226, 304), (206, 256)], fill=INK_RED_LT, stroke=INK, sw=5.0)
    # Giant signature Red Grading Checkmark crest on nose!
    d.line([(336, 238), (360, 272), (402, 224)], stroke=INK_RED, sw=11.0, jitter=0.6, double_ink=True)
    # Stern authoritative twin-glasses eyes (red glare lenses!)
    for (ex, ey, sy) in [(298, 214, -1), (298, 298, 1)]:
        d.poly([(ex - 26, ey - 22), (ex + 28, ey - 18), (ex + 28, ey + 20), (ex - 26, ey + 22)], fill="#FFFFFF", stroke=INK, sw=5.0)
        d.ellipse(ex + 6, ey, 10, 10, fill=INK_RED, stroke=INK, sw=2.6)
        d.line([(ex - 30, ey - sy * 28), (ex + 32, ey - sy * 16)], stroke=INK_RED_DK, sw=7.0)
    # Yellow booster exhaust behind left rear
    d.poly([(82, 224), (24, 240), (54, 256), (24, 272), (82, 288)], fill=YELLOW, stroke=INK, sw=4.5)
    return d.render_rgba(256, 256, supersample=3, seed=44)


def make_twin_blue():
    # 256x256 (drawn on 512x512 canvas) — W5 Royal-Blue Set-Square Math Class Rep Boss (BLUE HIGH-CONTRAST)
    d = DoodleSVG(512, 512, seed=55)
    # Giant translucent/royal-blue drafting Set-Square Triangle Shield Chassis pointing strictly RIGHT!
    outer_tri = [(108, 52), (464, 256), (108, 460)]
    d.poly(outer_tri, fill="#DCE8F5", stroke=INK, sw=7.0, hatch="single", hatch_angle=45, hatch_step=16, hatch_col=INK_BLUE, hatch_op=0.22)
    # Bold royal-blue ruler rim frame around triangle edges
    d.poly([(108, 52), (464, 256), (400, 256), (144, 108)], fill=INK_BLUE, stroke=INK, sw=4.5, hatch="single", hatch_step=11, hatch_op=0.25)
    d.poly([(108, 460), (464, 256), (400, 256), (144, 404)], fill=INK_BLUE, stroke=INK, sw=4.5, hatch="single", hatch_step=11, hatch_op=0.35)
    d.poly([(108, 52), (148, 76), (148, 436), (108, 460)], fill=INK_BLUE_LT, stroke=INK, sw=4.5, hatch="single", hatch_step=10, hatch_op=0.25)
    # Ruler centimeter tick marks along the left straight edge & top hypotenuse!
    for y in range(86, 430, 22):
        tl = 24 if ((y - 86) // 22) % 2 == 0 else 14
        d.line([(110, y), (110 + tl, y)], stroke=INK, sw=3.4, jitter=0.2)
    for k in range(1, 13):
        t = k / 14.0
        px = 108 + (464 - 108) * t
        py = 52 + (256 - 52) * t
        tl = 20 if k % 2 == 0 else 12
        d.line([(px, py), (px - tl * 0.5, py + tl * 0.86)], stroke=PAPER, sw=3.2, jitter=0.2)
    # Inner drafting protractor ring & blue compass needles protruding top/bottom
    d.ellipse(234, 256, 78, 78, fill=PAPER, stroke=INK, sw=5.5, hatch="cross", hatch_step=14, hatch_col=INK_BLUE, hatch_op=0.16)
    d.ellipse(234, 256, 54, 54, fill="#E8F1FA", stroke=INK_BLUE, sw=4.0)
    # Compass steel spike cannons mounted on top & bottom corners pointing RIGHT
    for sy in (-1, 1):
        cy = 256 + sy * 158
        d.poly([(78, cy - 18), (190, cy - 14), (242, cy), (190, cy + 14), (78, cy + 18)], fill=GRAY_LT, stroke=INK, sw=4.8, hatch="single", hatch_step=9, hatch_op=0.30)
        d.poly([(190, cy - 12), (246, cy), (190, cy + 12)], fill=INK_BLUE, stroke=INK, sw=4.0)
    # Cool stern rectangular math-nerd glasses & focused royal-blue eyes inside cockpit
    for (ex, ey, sy) in [(254, 222, -1), (254, 290, 1)]:
        d.poly([(ex - 26, ey - 20), (ex + 30, ey - 18), (ex + 30, ey + 18), (ex - 26, ey + 20)], fill="#FFFFFF", stroke=INK, sw=5.0)
        d.ellipse(ex + 8, ey, 9.5, 9.5, fill=INK_BLUE, stroke=INK, sw=2.4)
        d.line([(ex - 26, ey - sy * 24), (ex + 34, ey - sy * 14)], stroke=INK, sw=6.2)
    # Bridge of glasses + right-angle geometric symbol at nose
    d.line([(256, 242), (256, 270)], stroke=INK, sw=5.5)
    d.poly([(346, 238), (378, 256), (346, 274)], fill=YELLOW, stroke=INK, sw=4.2)
    # Rear blue-white thruster cones
    for cy in (196, 316):
        d.poly([(108, cy - 22), (76, cy - 18), (76, cy + 18), (108, cy + 22)], fill=GRAY_LT, stroke=INK, sw=4.2)
        d.poly([(76, cy - 14), (24, cy), (76, cy + 14)], fill=YELLOW, stroke=INK, sw=3.6)
    return d.render_rgba(256, 256, supersample=3, seed=55)


def make_boss_core():
    # 128x128 — Glowing red-pen crumpled homework weakpoint core inside Cardboard Box King
    d = DoodleSVG(256, 256, seed=61)
    # Jagged radiant red-pen aura star burst
    pts = []
    for i in range(16):
        ang = 2 * math.pi * i / 16
        r = 108 if i % 2 == 0 else 76
        pts.append((128 + r * math.cos(ang), 128 + r * math.sin(ang)))
    d.poly(pts, fill=INK_RED, stroke=INK, sw=4.5, jitter=1.5, hatch="cross", hatch_step=10, hatch_col=INK_RED_DK, hatch_op=0.35)
    # Inner bright paper-exam core orb with bold concentric red grading rings
    d.ellipse(128, 128, 66, 66, fill=PAPER, stroke=INK, sw=4.8, hatch="single", hatch_step=10, hatch_col=INK_RED, hatch_op=0.22)
    d.ellipse(128, 128, 46, 46, fill=YELLOW, stroke=INK_RED, sw=5.5)
    # Big hand-drawn red grading X / cross inside core!
    d.line([(98, 98), (158, 158)], stroke=INK_RED, sw=11.0, jitter=1.0, double_ink=True)
    d.line([(158, 98), (98, 158)], stroke=INK_RED, sw=11.0, jitter=1.0, double_ink=True)
    d.ellipse(128, 128, 14, 14, fill="#FFFFFF", stroke=INK_RED_DK, sw=3.5)
    return d.render_rgba(128, 128, supersample=3, seed=61)


def make_boss_tape_head():
    # 128x96 (drawn on 256x192 canvas) — Yellow masking-tape roll / dispenser roller head facing RIGHT
    d = DoodleSVG(256, 192, seed=62)
    # Outer yellow masking-tape roll drum on left-center
    d.ellipse(98, 96, 76, 76, fill=YELLOW, stroke=INK, sw=5.5, hatch="single", hatch_angle=35, hatch_step=12, hatch_col=YELLOW_DK, hatch_op=0.35)
    # Inner cardboard spool core ring
    d.ellipse(98, 96, 38, 38, fill="#D4B88C", stroke=INK, sw=4.6, hatch="cross", hatch_step=8, hatch_op=0.28)
    d.ellipse(98, 96, 22, 22, fill=PAPER_SH, stroke=INK, sw=3.6)
    # Unspooling yellow tape tongue extending right into metal dispenser jaw
    d.poly([(114, 46), (224, 54), (224, 138), (114, 146)], fill=YELLOW, stroke=INK, sw=4.5, opacity=0.92, hatch="single", hatch_step=11, hatch_col=YELLOW_DK, hatch_op=0.28)
    # Metal dispenser housing clamp + serrated steel cutter teeth on far right!
    d.poly([(174, 40), (226, 44), (226, 148), (174, 152)], fill=GRAY_LT, stroke=INK, sw=4.8, hatch="single", hatch_step=8, hatch_op=0.30)
    # Serrated teeth pointing RIGHT
    teeth = [(224, 46)]
    for i in range(6):
        y0 = 46 + i * 16.5
        teeth.append((244, y0 + 8.2))
        teeth.append((224, y0 + 16.5))
    d.poly(teeth, fill=PAPER, stroke=INK, sw=3.8)
    # Bold red warning stripes on metal clamp
    d.line([(190, 56), (210, 74)], stroke=INK_RED, sw=5.0)
    d.line([(190, 88), (210, 106)], stroke=INK_RED, sw=5.0)
    d.line([(190, 120), (210, 138)], stroke=INK_RED, sw=5.0)
    return d.render_rgba(128, 96, supersample=3, seed=62)


def make_boss_tape_strip():
    # 128x48 — Mathematically HORIZONTALLY SEAMLESS translucent yellow masking-tape strip!
    w, h = 256, 96
    arr = np.zeros((h, w, 4), dtype=np.float32)
    xs = np.arange(w, dtype=np.float32)
    # Periodic gentle hand-drawn wave top & bottom edges (2 full sine periods -> exact wrap at x=0 and x=w!)
    top_y = 14.0 + 2.4 * np.sin(2 * np.pi * xs / w * 2.0 + 0.3) + 1.2 * np.cos(2 * np.pi * xs / w * 5.0)
    bot_y = 82.0 + 2.4 * np.sin(2 * np.pi * xs / w * 2.0 + 1.9) + 1.2 * np.cos(2 * np.pi * xs / w * 4.0)

    rng = np.random.default_rng(63)
    # Horizontally periodic crinkle/fiber texture via FFT or tiled noise
    base_noise = rng.normal(0.0, 1.0, size=(h, w))
    # Smooth horizontally with periodic roll
    smooth_n = (base_noise + np.roll(base_noise, 1, axis=1) + np.roll(base_noise, -1, axis=1) +
                np.roll(base_noise, 2, axis=1) + np.roll(base_noise, -2, axis=1)) / 5.0

    for y in range(h):
        inside = (y >= top_y) & (y <= bot_y)
        # Translucent warm masking-tape yellow (#F2E44C) with subtle diagonal crinkle sheen
        crinkle = 10.0 * np.sin(2 * np.pi * (xs * 3.0 / w + y * 0.045)) + smooth_n[y] * 14.0
        arr[y, inside, 0] = np.clip(242.0 + crinkle[inside] * 0.5, 200, 255)
        arr[y, inside, 1] = np.clip(226.0 + crinkle[inside] * 0.6, 185, 248)
        arr[y, inside, 2] = np.clip(82.0 + crinkle[inside] * 0.8, 50, 130)
        arr[y, inside, 3] = 208.0  # ~82% translucent masking tape!

        # Subtle darker edge sheen right inside top/bottom
        edge_inner = ((y >= top_y) & (y < top_y + 5.0)) | ((y <= bot_y) & (y > bot_y - 5.0))
        arr[y, edge_inner, 0] *= 0.94
        arr[y, edge_inner, 1] *= 0.92
        arr[y, edge_inner, 3] = 228.0

        # Hand-drawn ballpoint ink border along top & bottom edges (periodic!)
        ink_edge = (np.abs(y - top_y) <= 2.3) | (np.abs(y - bot_y) <= 2.3)
        arr[y, ink_edge, 0] = 31.0
        arr[y, ink_edge, 1] = 42.0
        arr[y, ink_edge, 2] = 72.0
        arr[y, ink_edge, 3] = 245.0

        # Subtle periodic dashed center adhesive guide / red hazard ticks (very clean!)
        mid_dash = (np.abs(y - 48.0) <= 2.2) & (((xs % 32) < 16))
        arr[y, mid_dash, 0] = 206.0
        arr[y, mid_dash, 1] = 59.0
        arr[y, mid_dash, 2] = 52.0
        arr[y, mid_dash, 3] = 175.0

    # Premultiplied resize 256x96 -> 128x48
    a = arr[:, :, 3] / 255.0
    pm = np.zeros_like(arr)
    pm[:, :, :3] = arr[:, :, :3] * a[:, :, None]
    pm[:, :, 3] = arr[:, :, 3]
    chs = [np.array(Image.fromarray(np.clip(pm[:, :, c], 0, 255).astype(np.uint8), "L").resize((128, 48), Image.Resampling.LANCZOS), np.float32) for c in range(4)]
    an = chs[3] / 255.0
    out = np.zeros((48, 128, 4), dtype=np.uint8)
    nz = chs[3] > 2.0
    for c in range(3):
        out[nz, c] = np.clip(chs[c][nz] / an[nz], 0, 255).astype(np.uint8)
    out[nz, 3] = np.clip(chs[3][nz], 0, 255).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def make_prop_eraser_shaving():
    # 64x64 (drawn on 192x192) — Curled pink & off-white rubber eraser shaving rolls
    d = DoodleSVG(192, 192, seed=71)
    # Main big S-curled pink-white rubber roll
    d.poly([(38, 118), (54, 72), (96, 54), (144, 68), (160, 102), (142, 138), (94, 146), (52, 138)], fill=PAPER, stroke=INK, sw=5.2, hatch="single", hatch_step=9, hatch_op=0.18)
    d.poly([(44, 114), (66, 86), (112, 80), (148, 96), (138, 130), (90, 138), (56, 130)], fill=PINK, stroke=INK, sw=4.2, hatch="single", hatch_step=8, hatch_op=0.25)
    # Spiral curl groove lines
    d.line([(62, 108), (96, 94), (130, 104)], stroke=INK, sw=3.6)
    d.line([(74, 124), (112, 118)], stroke=INK, sw=3.2)
    # Two tiny companion rubber crumbs attached cleanly
    d.ellipse(148, 52, 18, 12, fill=PINK, stroke=INK, sw=4.0)
    d.ellipse(46, 62, 16, 11, fill=PAPER, stroke=INK, sw=4.0)
    return d.render_rgba(64, 64, supersample=3, seed=71)


def make_prop_whiteout_patch():
    # 96x96 (drawn on 256x256) — Torn jagged thick white correction-tape swatch
    d = DoodleSVG(256, 256, seed=72)
    # Jagged torn tape rectangle with serrated left & right tear edges
    pts = [
        (36, 44), (108, 38), (176, 44), (222, 38),
        (214, 66), (226, 92), (212, 120), (224, 148), (214, 178), (222, 212),
        (164, 218), (96, 212), (38, 218),
        (46, 184), (32, 156), (48, 128), (34, 98), (46, 72)
    ]
    # Cool blue-gray thickness drop-lip right below swatch so opaque white pops cleanly on cream paper!
    lip = [(x + 5, y + 6) for x, y in pts]
    d.poly(lip, fill="#B0BECB", stroke="none", opacity=0.75)
    # Main crisp white correction-tape fill
    d.poly(pts, fill="#FDFEFF", stroke=INK, sw=4.4, jitter=1.1, double_ink=True)
    # Subtle roller gloss streaks across the correction tape
    for y in [78, 126, 174]:
        d.line([(56, y), (196, y - 4)], stroke="#DCE4EC", sw=5.5, jitter=1.2, opacity=0.85)
    # Tiny crack/peel corner fold at top-right
    d.poly([(188, 42), (222, 38), (214, 72)], fill="#E3EAF0", stroke=INK, sw=3.2)
    return d.render_rgba(96, 96, supersample=3, seed=72)


def make_prop_red_stamp_ring():
    # 128x128 (drawn on 256x256) — Distressed Teacher's Hollow Red Rubber-Stamp Ring (clean empty center!)
    d = DoodleSVG(256, 256, seed=73)
    # Outer thick crimson ring + inner thin ring (hollow center for Codex text!)
    d.ellipse(128, 128, 104, 104, fill="none", stroke=INK_RED, sw=11.0, n=44, jitter=1.2, double_ink=True)
    d.ellipse(128, 128, 86, 86, fill="none", stroke=INK_RED, sw=4.2, n=40, jitter=1.0, double_ink=False)
    # Top & bottom small 5-point teacher stars on the ring band
    for (cx, cy) in [(128, 33), (128, 223), (33, 128), (223, 128)]:
        spts = []
        for i in range(10):
            ang = -math.pi / 2 + 2 * math.pi * i / 10
            r = 12 if i % 2 == 0 else 5
            spts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
        d.poly(spts, fill=INK_RED, stroke=INK_RED, sw=1.5, double_ink=False)
    # Subtle circular red tint wash strictly on the ring band (center remains completely clear!)
    im = d.render_rgba(128, 128, supersample=3, add_grain=False, seed=73)
    # Add vintage rubber-stamp ink speckle texture (micro-voids in red ink like real dry stamp pad!)
    arr = np.array(im, dtype=np.float32)
    rng = np.random.default_rng(73)
    speckle = rng.uniform(0.68, 1.05, size=(128, 128))
    # Tiny blotches
    blot = rng.random((128, 128)) < 0.08
    arr[:, :, 3] = np.clip(arr[:, :, 3] * speckle * np.where(blot, 0.55, 1.0), 0, 255)
    return Image.fromarray(arr.astype(np.uint8), mode="RGBA")


def make_prop_ink_barrel():
    # 96x96 (drawn on 256x256) — Explosive Blue-Black Fountain Pen Ink Bottle Barrel
    d = DoodleSVG(256, 256, seed=74)
    # Bottle screw cap + sparking red fuse on top!
    d.poly([(96, 36), (160, 36), (164, 72), (92, 72)], fill=INK_RED, stroke=INK, sw=4.5, hatch="single", hatch_step=8, hatch_col=INK_RED_DK, hatch_op=0.35)
    d.line([(128, 36), (146, 16), (166, 22)], stroke=INK, sw=4.5)
    # Yellow/red spark at fuse tip
    spark = [(166, 22), (178, 8), (174, 22), (190, 26), (174, 32), (178, 44), (164, 32), (154, 36)]
    d.poly(spark, fill=YELLOW, stroke=INK_RED, sw=2.6, double_ink=False)
    # Glass bottle neck & chunky square-shouldered body
    body = [(92, 72), (164, 72), (206, 108), (202, 224), (54, 224), (50, 108)]
    d.poly(body, fill=PAPER, stroke=INK, sw=5.5, hatch="single", hatch_step=12, hatch_op=0.14)
    # Swirling deep blue-black liquid ink filling lower 70% of bottle
    ink_fill = [(54, 126), (104, 118), (152, 132), (202, 122), (200, 222), (56, 222)]
    d.poly(ink_fill, fill=INK_BLUE, stroke=INK, sw=4.0, hatch="cross", hatch_step=9, hatch_col=INK, hatch_op=0.45)
    # Paper hazard label pasted on front with bold RED X danger mark (ZERO text!)
    d.poly([(78, 138), (178, 138), (178, 202), (78, 202)], fill=YELLOW, stroke=INK, sw=4.0)
    d.line([(98, 152), (158, 188)], stroke=INK_RED, sw=9.0, double_ink=True)
    d.line([(158, 152), (98, 188)], stroke=INK_RED, sw=9.0, double_ink=True)
    # Glass reflection highlight on left shoulder
    d.line([(72, 108), (68, 134)], stroke="#FFFFFF", sw=5.0, opacity=0.85)
    return d.render_rgba(96, 96, supersample=3, seed=74)


def make_prop_blackboard_zone():
    # 128x128 (drawn on 256x256) — Green Chalkboard Capture Zone Marker (semi-translucent green chalk circle + wooden corner brackets)
    d = DoodleSVG(256, 256, seed=75)
    # Soft translucent classroom chalkboard green fill so floor grid subtly breathes & characters stay super readable
    d.ellipse(128, 128, 106, 106, fill=GREEN_DK, stroke=INK, sw=4.8, opacity=0.34, hatch="single", hatch_angle=35, hatch_step=14, hatch_col=GREEN, hatch_op=0.32)
    # Outer crisp green-chalk & dusty white chalk dashed capture ring
    d.ellipse(128, 128, 96, 96, fill="none", stroke=GREEN, sw=6.5, n=40, jitter=1.1, double_ink=False)
    d.raw('<circle cx="128" cy="128" r="82" fill="none" stroke="#FAF8F2" stroke-width="4.5" stroke-dasharray="14 10" stroke-linecap="round"/>')
    # Four warm wood chalkboard frame corner clips (north, south, east, west)
    for (x1, y1, x2, y2) in [
        (106, 12, 150, 32), (106, 224, 150, 244),
        (12, 106, 32, 150), (224, 106, 244, 150),
    ]:
        d.poly([(x1, y1), (x2, y1), (x2, y2), (x1, y2)], fill="#D7B284", stroke=INK, sw=3.6, hatch="single", hatch_step=7, hatch_op=0.22)
    # Small chalk star / chalk stick emblem at center
    spts = []
    for i in range(10):
        ang = -math.pi / 2 + 2 * math.pi * i / 10
        r = 26 if i % 2 == 0 else 12
        spts.append((128 + r * math.cos(ang), 128 + r * math.sin(ang)))
    d.poly(spts, fill=PAPER, stroke=INK, sw=3.4, opacity=0.88)
    return d.render_rgba(128, 128, supersample=3, seed=75)


def make_prop_lucky_bag():
    # 96x96 (drawn on 256x256) — Zippered Canvas Blind-Box Stationery Bag Drop!
    d = DoodleSVG(256, 256, seed=76)
    # Plump stitched canvas pencil pouch body
    bag = [(34, 86), (222, 86), (232, 196), (206, 220), (50, 220), (24, 196)]
    d.poly(bag, fill="#FFF3A8", stroke=INK, sw=5.6, hatch="single", hatch_angle=-35, hatch_step=12, hatch_col=YELLOW_DK, hatch_op=0.28)
    # Top royal-blue fabric flap & zipper track
    d.poly([(36, 70), (220, 70), (226, 108), (30, 108)], fill=INK_BLUE, stroke=INK, sw=5.2, hatch="single", hatch_step=9, hatch_op=0.30)
    # Zipper metal teeth along top seam
    for zx in range(48, 208, 14):
        d.line([(zx, 84), (zx, 96)], stroke=PAPER, sw=4.2, jitter=0.2)
    # Cute dangling red zipper pull-tab on right
    d.poly([(204, 88), (236, 76), (244, 96), (212, 106)], fill=INK_RED, stroke=INK, sw=4.0)
    d.ellipse(226, 90, 5, 5, fill=YELLOW, stroke=INK, sw=2.0)
    # Decorative canvas stitching around bottom border
    d.line([(46, 206), (210, 206)], stroke=INK, sw=2.6, dash="8 7")
    # Big lucky golden-red 5-point star badge patched right in center (zero characters!)
    spts = []
    for i in range(10):
        ang = -math.pi / 2 + 2 * math.pi * i / 10
        r = 44 if i % 2 == 0 else 20
        spts.append((128 + r * math.cos(ang), 156 + r * math.sin(ang)))
    d.poly(spts, fill=INK_RED, stroke=INK, sw=4.4, double_ink=True)
    # Inner bright yellow star core
    spts2 = [(128 + (20 if i % 2 == 0 else 9) * math.cos(-math.pi / 2 + 2 * math.pi * i / 10),
              156 + (20 if i % 2 == 0 else 9) * math.sin(-math.pi / 2 + 2 * math.pi * i / 10)) for i in range(10)]
    d.poly(spts2, fill=YELLOW, stroke=INK, sw=2.4, double_ink=False)
    # Cute peeking highlighter & pencil tips tucked on top flap? No, keep closed silhouette super clean & bouncy!
    return d.render_rgba(96, 96, supersample=3, seed=76)


BUILDERS = [
    ("enemy.dasher", make_enemy_dasher),
    ("enemy.shooter", make_enemy_shooter),
    ("enemy.elite", make_enemy_elite),
    ("enemy.twin_red", make_twin_red),
    ("enemy.twin_blue", make_twin_blue),
    ("enemy.boss_core", make_boss_core),
    ("enemy.boss_tape_head", make_boss_tape_head),
    ("enemy.boss_tape_strip", make_boss_tape_strip),
    ("prop.eraser_shaving", make_prop_eraser_shaving),
    ("prop.whiteout_patch", make_prop_whiteout_patch),
    ("prop.red_stamp_ring", make_prop_red_stamp_ring),
    ("prop.ink_barrel", make_prop_ink_barrel),
    ("prop.blackboard_zone", make_prop_blackboard_zone),
    ("prop.lucky_bag", make_prop_lucky_bag),
]


def build_all():
    for name, fn in BUILDERS:
        im = fn()
        p = os.path.join(OUT_SPRITES, f"{name}.png")
        im.save(p, optimize=True)
        print(f"Built {name}.png ({im.size[0]}x{im.size[1]}, {os.path.getsize(p)/1024:.1f} KB)")

    # Build QA sheet on graph paper + dark navy
    paper = Image.open(PAPER_PATH).convert("RGB")
    cols, rows = 5, 3
    cell = 200
    W, H = cols * cell, rows * cell
    sheet = Image.new("RGB", (W * 2, H))
    for y in range(0, H, 512):
        for x in range(0, W, 512):
            sheet.paste(paper, (x, y))
    sheet.paste(Image.new("RGB", (W, H), (30, 36, 50)), (W, 0))
    draw = ImageDraw.Draw(sheet)

    for idx, (name, _) in enumerate(BUILDERS):
        r, c = divmod(idx, cols)
        im = Image.open(os.path.join(OUT_SPRITES, f"{name}.png")).convert("RGBA")
        s = min(172 / im.width, 172 / im.height, 1.0)
        disp = im.resize((int(im.width * s), int(im.height * s)), Image.Resampling.LANCZOS) if s < 1.0 else im
        ox = c * cell + (cell - disp.width) // 2
        oy = r * cell + (cell - disp.height) // 2 + 8
        sheet.paste(disp, (ox, oy), disp)
        sheet.paste(disp, (W + ox, oy), disp)
        draw.text((c * cell + 6, r * cell + 4), name, fill=(31, 42, 72))
        draw.text((W + c * cell + 6, r * cell + 4), name, fill=(242, 228, 76))

    # Also test 3x horizontal seamless tile of enemy.boss_tape_strip in cell (2, 4)!
    tape = Image.open(os.path.join(OUT_SPRITES, "enemy.boss_tape_strip.png")).convert("RGBA")
    tx, ty = 4 * cell + 6, 2 * cell + 76
    for rep in range(3):
        sub = tape.resize((62, 24), Image.Resampling.LANCZOS)
        sheet.paste(sub, (tx + rep * 62, ty), sub)
        sheet.paste(sub, (W + tx + rep * 62, ty), sub)
    draw.text((4 * cell + 6, 2 * cell + 4), "tape_strip 3x tile", fill=(31, 42, 72))
    draw.text((W + 4 * cell + 6, 2 * cell + 4), "tape_strip 3x tile", fill=(242, 228, 76))

    out_qa = os.path.join(SCRATCH, "qa_part2_doodle.png")
    sheet.save(out_qa)
    print("Saved", out_qa)


if __name__ == "__main__":
    build_all()
