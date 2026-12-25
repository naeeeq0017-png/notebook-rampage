import json
import math
import os
import fitz
import numpy as np
from PIL import Image

ROOT = r"C:\Users\86152\orca\workspaces\notebook-rampage\agy-art"
SVG_DIR = os.path.join(ROOT, "assets-src", "icons-svg")
OUT_ATLAS = os.path.join(ROOT, "public", "art", "icons-atlas.png")
OUT_JSON = os.path.join(ROOT, "src", "skin", "icons.json")

os.makedirs(SVG_DIR, exist_ok=True)
os.makedirs(os.path.dirname(OUT_ATLAS), exist_ok=True)
os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)

# Stationery Palette
INK = "#1F2A48"
BLUE = "#3B5284"
BLUE_LT = "#8CB2DF"
RED = "#CE3B34"
RED_LT = "#F27970"
YEL = "#F2E44C"
YEL_DK = "#E0C32E"
GRN = "#3F8E5B"
GRN_LT = "#8BD1A1"
PAP = "#FAF8F2"
PINK = "#D86875"
GRAY = "#707887"
GRAY_LT = "#B9C3D0"


def wrap_svg(body):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" '
        'fill="none" stroke-linecap="round" stroke-linejoin="round">\n'
        + body
        + "\n</svg>\n"
    )


def star_pts(cx, cy, r_out, r_in, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180.0 / n)
        r = r_out if i % 2 == 0 else r_in
        pts.append(f"{cx + r * math.cos(a):.2f},{cy + r * math.sin(a):.2f}")
    return " ".join(pts)


def evo_ring():
    """Awakened red teacher-pen double halo + yellow spark corners (goes BEHIND evo silhouette)."""
    return (
        f'<circle cx="12" cy="12" r="10.4" fill="{PAP}" fill-opacity="0.72" stroke="{RED}" stroke-width="1.35" stroke-dasharray="4.2 1.8"/>'
        f'<circle cx="12" cy="12" r="8.6" stroke="{YEL}" stroke-width="1.2" stroke-opacity="0.9"/>'
        f'<path d="M2.5 5.5 L4.5 3.5 M19.5 3.5 L21.5 5.5 M2.5 18.5 L4.5 20.5 M19.5 20.5 L21.5 18.5" stroke="{RED}" stroke-width="1.5"/>'
    )


# 60 hand-drawn zero-Emoji zero-text stationery vector icons (exact PRODUCTION_SPEC_V1 §3.12 keys)
ICONS = {
    # --- 10 Weapons ---
    "weapon.pulse": (
        # Blue ballpoint pen firing ink dots
        f'<path d="M3.5 19.5 L6.2 13.8 L15.8 4.2 L19.8 8.2 L10.2 17.8 Z" fill="{BLUE}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M3.5 19.5 L6.2 13.8 L10.2 17.8 Z" fill="{PAP}" stroke="{INK}" stroke-width="1.7"/>'
        f'<path d="M13.5 6.5 L17.5 10.5" stroke="{PAP}" stroke-width="1.5"/>'
        f'<circle cx="19.8" cy="15.5" r="1.5" fill="{BLUE}" stroke="{INK}" stroke-width="1.2"/>'
        f'<circle cx="16.2" cy="19.2" r="1.3" fill="{YEL}" stroke="{INK}" stroke-width="1.2"/>'
    ),
    "weapon.orbit": (
        # Shiny bent metallic paperclip with orbital swoosh
        f'<path d="M4.5 14.5 C2.5 9.5 6 4 12 3.8 C18 3.6 21.2 8.2 19.5 13.5" stroke="{BLUE_LT}" stroke-width="1.6" stroke-dasharray="2.5 2"/>'
        f'<path d="M9.5 15.8 L15.8 9.5 C17.3 8 17.3 5.6 15.8 4.2 C14.3 2.8 11.8 2.8 10.3 4.3 L5.2 9.4 C3.2 11.4 3.2 14.6 5.2 16.6 C7.2 18.6 10.4 18.6 12.4 16.6 L18.5 10.5" stroke="{INK}" stroke-width="2.3"/>'
        f'<path d="M9.5 15.8 L15.8 9.5 C17.3 8 17.3 5.6 15.8 4.2 C14.3 2.8 11.8 2.8 10.3 4.3 L5.2 9.4 C3.2 11.4 3.2 14.6 5.2 16.6 C7.2 18.6 10.4 18.6 12.4 16.6 L18.5 10.5" stroke="{GRAY_LT}" stroke-width="0.9"/>'
    ),
    "weapon.lightning": (
        # Crimson teacher red-pen lightning bolt
        f'<polygon points="14,2.5 5.5,13 11.2,13 9.5,21.5 18.8,10.5 13,10.5" fill="{RED}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M12.5 5.5 L9.2 10.5" stroke="{YEL}" stroke-width="1.5"/>'
    ),
    "weapon.missile": (
        # Flying white chalk stick with puff trail
        f'<path d="M4 17.5 C5 15 7.5 15.5 8.5 14.2" stroke="{GRAY_LT}" stroke-width="2.0"/>'
        f'<circle cx="4.8" cy="19.2" r="1.4" fill="{PAP}" stroke="{INK}" stroke-width="1.2"/>'
        f'<path d="M7.5 13.5 L16.2 4.8 C17.4 3.6 19.6 5.8 18.4 7 L9.7 15.7 C8.5 16.9 6.3 14.7 7.5 13.5 Z" fill="{PAP}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M12.8 8.2 L15 10.4" stroke="{YEL}" stroke-width="2.2"/>'
        f'<path d="M18.2 4.2 L20.5 3.5 M19.8 6.8 L21.2 8.2" stroke="{RED}" stroke-width="1.5"/>'
    ),
    "weapon.frost": (
        # Correction-tape dispenser rolling frosty white ribbon
        f'<path d="M13 15.5 C16.5 15.5 19 16.8 21 15.2 L21 19.5 C18.5 21 15.5 19.8 12.5 19.8 Z" fill="{PAP}" stroke="{INK}" stroke-width="1.7"/>'
        f'<path d="M3.5 12 C3.5 7 7 4 11.5 4.8 L16.5 9.2 L14.5 16.5 L8.2 16.8 C5 16.8 3.5 14.8 3.5 12 Z" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.9"/>'
        f'<circle cx="8.8" cy="10.8" r="2.6" fill="{PAP}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M15.8 11.8 L19.8 13.8 L16.5 15.8 Z" fill="{PAP}" stroke="{INK}" stroke-width="1.6"/>'
    ),
    "weapon.laser": (
        # Drafting triangle set-square firing golden laser ray
        f'<polygon points="3.5,19.5 3.5,5.5 17.5,19.5" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.9"/>'
        f'<polygon points="6.8,16.5 6.8,11.8 11.5,16.5" fill="{PAP}" stroke="{INK}" stroke-width="1.5"/>'
        f'<path d="M12.5 14.5 L21.2 5.8" stroke="{YEL}" stroke-width="3.2"/>'
        f'<path d="M12.5 14.5 L21.2 5.8" stroke="{RED}" stroke-width="1.2"/>'
        f'<path d="M3.5 9.5 H5.3 M3.5 13.5 H5.3 M3.5 17.2 H5.3" stroke="{INK}" stroke-width="1.3"/>'
    ),
    "weapon.drone": (
        # Twin flying mechanical pencil tips
        f'<path d="M3.5 10.5 L12.5 4.2 L15.5 7.2 L6.5 13.5 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.8"/>'
        f'<polygon points="12.5,4.2 16.8,3.2 15.5,7.2" fill="{PAP}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M7.5 17.5 L16.5 11.2 L19.5 14.2 L10.5 20.5 Z" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.8"/>'
        f'<polygon points="16.5,11.2 20.8,10.2 19.5,14.2" fill="{PAP}" stroke="{INK}" stroke-width="1.6"/>'
        f'<circle cx="16.8" cy="3.2" r="1.0" fill="{INK}"/>'
        f'<circle cx="20.8" cy="10.2" r="1.0" fill="{INK}"/>'
    ),
    "weapon.venom": (
        # Spilled ink bottle with bubbling green-navy splash puddle
        f'<ellipse cx="14.2" cy="18.2" rx="6.8" ry="2.8" fill="{GRN}" stroke="{INK}" stroke-width="1.8"/>'
        f'<circle cx="17.5" cy="14.5" r="1.4" fill="{GRN_LT}" stroke="{INK}" stroke-width="1.2"/>'
        f'<path d="M4.2 11.2 L10.2 5.2 L15.2 10.2 L9.2 16.2 Z" fill="{BLUE}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M11.8 6.8 L14.2 4.4 L16.6 6.8 L14.2 9.2" fill="{PAP}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="13.5" cy="18" r="1.1" fill="{GRN_LT}"/>'
    ),
    "weapon.boomerang": (
        # Yellow masking-tape roll ring with return swoosh
        f'<circle cx="12" cy="12.5" r="7.5" fill="{YEL}" stroke="{INK}" stroke-width="2.0"/>'
        f'<circle cx="12" cy="12.5" r="3.4" fill="{PAP}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M16.2 6.8 L20.8 4.2 L19.2 9.2" stroke="{RED}" stroke-width="1.8"/>'
        f'<path d="M4.2 18.8 C7 21.2 13 21.5 17.5 19" stroke="{INK}" stroke-width="1.5" stroke-dasharray="2.5 2"/>'
    ),
    "weapon.blackhole": (
        # Classroom stapler jaws crushing a vortex
        f'<ellipse cx="12.5" cy="18.2" rx="6.8" ry="2.6" fill="{BLUE}" stroke="{INK}" stroke-width="1.7"/>'
        f'<path d="M9.5 18.2 C10.5 17 14.5 17 15.5 18.2" stroke="{YEL}" stroke-width="1.4"/>'
        f'<path d="M4 13.8 L19.5 13.8 L20.2 16.2 L3.8 16.2 Z" fill="{GRAY_LT}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M4.5 13.5 L18.5 5.2 L20.5 8.6 L7.5 14.2 Z" fill="{RED}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M16.5 9.8 L16.5 13.5" stroke="{INK}" stroke-width="2.0"/>'
    ),

    # --- 10 Awakened Evo Weapons (Red-gold halo + supercharged weapon!) ---
    "evo.pulse": evo_ring() + (
        f'<path d="M4.5 18.5 L7.5 13.5 L14.5 6.5 L17.5 9.5 L10.5 16.5 Z" fill="{BLUE}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M15.5 5.5 L19.5 3.5 M17 8.5 L21 8.5 M16 11.5 L20.5 13.5 M13.5 14.5 L17.5 18.5" stroke="{RED}" stroke-width="1.8"/>'
        f'<circle cx="18.2" cy="6.2" r="1.4" fill="{YEL}" stroke="{INK}" stroke-width="1.1"/>'
    ),
    "evo.orbit": evo_ring() + (
        f'<polygon points="{star_pts(12, 12, 7.6, 4.2, 6, 0)}" fill="{YEL}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M9.2 14.8 L14.6 9.4 C15.8 8.2 15.8 6.4 14.6 5.2 C13.4 4 11.6 4 10.4 5.2 L6.8 8.8 C5.4 10.2 5.4 12.6 6.8 14 C8.2 15.4 10.6 15.4 12 14 L16.2 9.8" stroke="{INK}" stroke-width="2.0"/>'
    ),
    "evo.lightning": evo_ring() + (
        f'<polygon points="13.8,3.2 6.8,12.2 11.4,12.2 9.8,20.8 17.6,10.2 12.8,10.2" fill="{RED}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M6.2 6.2 L10.2 10.2 M14.2 14.2 L18.2 18.2" stroke="{YEL}" stroke-width="1.9"/>'
    ),
    "evo.missile": evo_ring() + (
        f'<polygon points="{star_pts(15.5, 8.5, 5.2, 2.6, 7, 0)}" fill="{YEL}" stroke="{RED}" stroke-width="1.4"/>'
        f'<path d="M5.5 12.5 L12.5 5.5 L14.8 7.8 L7.8 14.8 Z" fill="{PAP}" stroke="{INK}" stroke-width="1.7"/>'
        f'<path d="M8.8 16.5 L15.8 9.5 L18.1 11.8 L11.1 18.8 Z" fill="{PAP}" stroke="{INK}" stroke-width="1.7"/>'
    ),
    "evo.frost": evo_ring() + (
        f'<path d="M12 4.5 V19.5 M4.5 12 H19.5 M6.8 6.8 L17.2 17.2 M17.2 6.8 L6.8 17.2" stroke="{BLUE}" stroke-width="2.1"/>'
        f'<circle cx="12" cy="12" r="3.4" fill="{PAP}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="12" cy="12" r="1.4" fill="{BLUE_LT}"/>'
    ),
    "evo.laser": evo_ring() + (
        f'<path d="M12 3.2 V20.8 M3.2 12 H20.8" stroke="{YEL}" stroke-width="3.6"/>'
        f'<path d="M12 3.2 V20.8 M3.2 12 H20.8" stroke="{RED}" stroke-width="1.3"/>'
        f'<polygon points="7.5,16.5 7.5,7.5 16.5,16.5" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.8"/>'
    ),
    "evo.drone": evo_ring() + (
        f'<path d="M6.5 17.5 L12 5.2 L17.5 17.5 L12 14.2 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M12 5.2 V14.2" stroke="{INK}" stroke-width="1.5"/>'
        f'<circle cx="6.8" cy="9.2" r="2.0" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.5"/>'
        f'<circle cx="17.2" cy="9.2" r="2.0" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.5"/>'
    ),
    "evo.venom": evo_ring() + (
        f'<circle cx="12" cy="13.2" r="6.2" fill="{GRN}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M8.5 7.5 L10 4.5 L14 4.5 L15.5 7.5" fill="{BLUE}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="9.8" cy="12.5" r="1.5" fill="{YEL}"/>'
        f'<circle cx="14.2" cy="14.5" r="1.8" fill="{GRN_LT}" stroke="{INK}" stroke-width="1.0"/>'
    ),
    "evo.boomerang": evo_ring() + (
        f'<circle cx="12" cy="12" r="6.4" fill="{YEL}" stroke="{INK}" stroke-width="1.9"/>'
        f'<circle cx="12" cy="12" r="2.6" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M5.5 8.5 L8.5 5.5 M15.5 18.5 L18.5 15.5 M15.5 5.5 L18.5 8.5 M5.5 15.5 L8.5 18.5" stroke="{INK}" stroke-width="1.8"/>'
    ),
    "evo.blackhole": evo_ring() + (
        f'<circle cx="12" cy="12.5" r="5.8" fill="{INK}" stroke="{RED}" stroke-width="1.9"/>'
        f'<path d="M9.5 12.5 C9.5 10.5 14.5 10.5 14.5 12.5 C14.5 14.5 10.5 14.5 10.5 12.5" stroke="{YEL}" stroke-width="1.6"/>'
        f'<path d="M5.5 8.5 L18.5 8.5 L17.2 6.2 L6.8 6.2 Z" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
    ),

    # --- 5 Passives ---
    "passive.haste": (
        f'<polygon points="4,5.5 12.5,12 4,18.5 6.8,12" fill="{YEL}" stroke="{INK}" stroke-width="1.9"/>'
        f'<polygon points="12.2,5.5 20.8,12 12.2,18.5 15,12" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.9"/>'
    ),
    "passive.might": (
        f'<polygon points="{star_pts(12, 12, 9.5, 4.8, 8, -90)}" fill="{RED}" stroke="{INK}" stroke-width="1.9"/>'
        f'<polygon points="{star_pts(12, 12, 5.2, 2.5, 5, -90)}" fill="{YEL}" stroke="{INK}" stroke-width="1.5"/>'
    ),
    "passive.magnet": (
        f'<path d="M6 5.5 V13.5 C6 17.2 8.7 20 12 20 C15.3 20 18 17.2 18 13.5 V5.5 H14.5 V13.2 C14.5 14.9 13.4 16.2 12 16.2 C10.6 16.2 9.5 14.9 9.5 13.2 V5.5 Z" fill="{RED}" stroke="{INK}" stroke-width="1.9"/>'
        f'<rect x="6" y="5.5" width="3.5" height="3.6" fill="{PAP}" stroke="{INK}" stroke-width="1.6"/>'
        f'<rect x="14.5" y="5.5" width="3.5" height="3.6" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M10.2 3.2 L12 4.8 L13.8 3.2" stroke="{YEL_DK}" stroke-width="1.8"/>'
    ),
    "passive.vamp": (
        f'<path d="M12 20.2 C7 16.6 3.5 13.2 3.5 9 C3.5 6.1 5.8 4 8.4 4 C10.1 4 11.4 4.9 12 6.2 C12.6 4.9 13.9 4 15.6 4 C18.2 4 20.5 6.1 20.5 9 C20.5 13.2 17 16.6 12 20.2 Z" fill="{RED}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M12 8.8 V14.2 M9.3 11.5 H14.7" stroke="{PAP}" stroke-width="2.2"/>'
    ),
    "passive.boots": (
        f'<path d="M4.5 15.5 L6.2 8.5 L10.8 8.5 L12.5 12.2 L19.2 13.5 C20.4 13.8 20.8 15.2 20.5 16.8 L19.8 18.2 L4.5 18.2 Z" fill="{BLUE}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M4.5 16.2 H20.2" stroke="{PAP}" stroke-width="1.8"/>'
        f'<path d="M3.2 8.5 L7.5 6.2 L5.8 10.5 L9.2 9.5" fill="{YEL}" stroke="{INK}" stroke-width="1.6"/>'
    ),

    # --- 6 Synergies ---
    "synergy.shatter": (
        # Ice block pierced by crimson red X
        f'<polygon points="12,3.2 19.8,7.8 19.8,16.2 12,20.8 4.2,16.2 4.2,7.8" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M7.2 7.2 L16.8 16.8 M16.8 7.2 L7.2 16.8" stroke="{RED}" stroke-width="2.8"/>'
        f'<path d="M7.2 7.2 L16.8 16.8 M16.8 7.2 L7.2 16.8" stroke="{PAP}" stroke-width="0.9"/>'
    ),
    "synergy.detonate": (
        # Ink splash igniting with red-yellow flame
        f'<ellipse cx="12" cy="17.8" rx="7.8" ry="3.2" fill="{INK}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M12 3.5 C15.2 7.2 17.5 10 17.5 13.5 C17.5 16.4 15 18.4 12 18.4 C9 18.4 6.5 16.4 6.5 13.5 C6.5 10.6 8.6 8.4 9.6 7 C10 8.5 11.2 8.5 12 3.5 Z" fill="{RED}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M12 10 C13.8 11.8 14.5 13.2 14.5 14.8 C14.5 16.2 13.4 17.2 12 17.2 C10.6 17.2 9.5 16.2 9.5 14.8 C9.5 13.2 10.6 11.8 12 10 Z" fill="{YEL}"/>'
    ),
    "synergy.bladeStorm": (
        # Paperclip blade spinning in cyclone
        f'<path d="M4.5 8 C7 4.2 14 3.5 18.2 6.8 C21 9 20.5 14.5 17 17.5 C13.5 20.5 7 20 4.5 16.5" stroke="{BLUE}" stroke-width="2.1"/>'
        f'<polygon points="12,5.5 15.2,12 12,18.5 8.8,12" fill="{PAP}" stroke="{INK}" stroke-width="1.8"/>'
        f'<circle cx="12" cy="12" r="2.2" fill="{RED}" stroke="{INK}" stroke-width="1.5"/>'
    ),
    "synergy.swarmArc": (
        # Pencil tip with bright crackling electric arc
        f'<path d="M3.5 15.5 L12.2 6.8 L15.5 10.1 L6.8 18.8 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.8"/>'
        f'<polygon points="12.2,6.8 16.8,5.5 15.5,10.1" fill="{PAP}" stroke="{INK}" stroke-width="1.7"/>'
        f'<path d="M16.8 5.5 L19.8 8.2 L17.2 11.5 L20.8 14.8 L16.2 19.2" stroke="{RED}" stroke-width="2.1"/>'
    ),
    "synergy.voidInferno": (
        # Heavy staple bracket wrapped in blazing flames
        f'<path d="M12 3.2 C15.8 6.8 18.5 10.2 18.5 14.2 C18.5 17.8 15.6 20.5 12 20.5 C8.4 20.5 5.5 17.8 5.5 14.2 C5.5 10.2 8.2 6.8 12 3.2 Z" fill="{RED}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M7.8 16.2 V11.2 H16.2 V16.2" stroke="{YEL}" stroke-width="2.6"/>'
        f'<path d="M7.8 16.2 V11.2 H16.2 V16.2" stroke="{INK}" stroke-width="1.1"/>'
    ),
    "synergy.omniBlade": (
        # Four-way compass rose slashing cross
        f'<polygon points="12,2.8 14.2,9.8 21.2,12 14.2,14.2 12,21.2 9.8,14.2 2.8,12 9.8,9.8" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.9"/>'
        f'<circle cx="12" cy="12" r="2.6" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
    ),

    # --- 8 Relics ---
    "relic.corpse": (
        # Ink-drop bomb with yellow-red spark fuse
        f'<circle cx="11" cy="14.2" r="6.4" fill="{INK}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M8.2 11.8 C8.8 10.6 10.2 10 11.4 10.2" stroke="{BLUE_LT}" stroke-width="1.7"/>'
        f'<path d="M14.2 8.5 L16.5 6.2 L18.8 6.8" stroke="{INK}" stroke-width="1.8"/>'
        f'<polygon points="{star_pts(19.2, 5.5, 3.2, 1.4, 5, 0)}" fill="{YEL}" stroke="{RED}" stroke-width="1.2"/>'
    ),
    "relic.dashZap": (
        # Dash arrow leaving crackling lightning bolt
        f'<path d="M3.5 12 H11.5 L8.8 8.8 M11.5 12 L8.8 15.2" stroke="{BLUE}" stroke-width="2.2"/>'
        f'<polygon points="17.5,3.5 11.8,12.2 15.5,12.2 13.8,20.5 20.5,10.5 16.6,10.5" fill="{YEL}" stroke="{INK}" stroke-width="1.8"/>'
    ),
    "relic.berserk": (
        # Stubby angry short pencil radiating red fury
        f'<path d="M5.5 9.2 H13.5 L18.8 12 L13.5 14.8 H5.5 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.9"/>'
        f'<rect x="3.5" y="9.2" width="2.8" height="5.6" fill="{PINK}" stroke="{INK}" stroke-width="1.7"/>'
        f'<polygon points="16.5,10.8 19.5,12 16.5,13.2" fill="{INK}"/>'
        f'<path d="M7.5 5.2 L9.5 7.2 M13.5 4.8 L12.5 7.2 M7.5 18.8 L9.5 16.8 M13.5 19.2 L12.5 16.8 M19.5 7.5 L21.2 6.2 M19.5 16.5 L21.2 17.8" stroke="{RED}" stroke-width="1.8"/>'
    ),
    "relic.critEye": (
        # Teacher's red-framed watchful eye + reticle crosshair
        f'<path d="M3 12 C5.8 7.2 18.2 7.2 21 12 C18.2 16.8 5.8 16.8 3 12 Z" fill="{PAP}" stroke="{INK}" stroke-width="1.9"/>'
        f'<circle cx="12" cy="12" r="3.4" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
        f'<circle cx="12" cy="12" r="1.2" fill="{YEL}"/>'
        f'<path d="M12 4.2 V7.2 M12 16.8 V19.8 M3.5 12 H6.2 M17.8 12 H20.5" stroke="{RED}" stroke-width="1.6"/>'
    ),
    "relic.cryoArm": (
        # Frosted blue kite shield with snowflake core
        f'<path d="M12 3.2 L19.2 6.2 V12.5 C19.2 16.8 15.8 19.6 12 21 C8.2 19.6 4.8 16.8 4.8 12.5 V6.2 Z" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M12 7.5 V16.2 M8.2 11.8 H15.8 M9.4 9.2 L14.6 14.4 M14.6 9.2 L9.4 14.4" stroke="{PAP}" stroke-width="1.7"/>'
    ),
    "relic.chrono": (
        # Schoolyard brass bell with red ring waves
        f'<path d="M12 4.5 C8.5 4.5 6.5 7.2 6.5 11.2 L5 16.5 H19 L17.5 11.2 C17.5 7.2 15.5 4.5 12 4.5 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.9"/>'
        f'<circle cx="12" cy="18.2" r="2.0" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M3.5 8.5 C2.8 10.5 2.8 12.5 3.5 14.2 M20.5 8.5 C21.2 10.5 21.2 12.5 20.5 14.2" stroke="{RED}" stroke-width="1.7"/>'
    ),
    "relic.midas": (
        # Gleaming stack of yellow gold coins
        f'<ellipse cx="10.2" cy="16.5" rx="5.8" ry="2.6" fill="{YEL_DK}" stroke="{INK}" stroke-width="1.8"/>'
        f'<ellipse cx="10.2" cy="13.2" rx="5.8" ry="2.6" fill="{YEL}" stroke="{INK}" stroke-width="1.8"/>'
        f'<ellipse cx="14.2" cy="9.5" rx="5.2" ry="2.4" fill="{YEL}" stroke="{INK}" stroke-width="1.8"/>'
        f'<polygon points="{star_pts(18.5, 4.8, 2.8, 1.1, 4, 0)}" fill="{RED}"/>'
    ),
    "relic.phoenix": (
        # Origami crimson-gold paper phoenix wing rising
        f'<path d="M4 18.5 C5 11.5 9.5 6.2 19.5 4.5 C17.2 9.2 15.5 11.5 19 12 C14.5 14.8 11.5 15.5 14 18.2 C9.5 19.2 6.8 19 4 18.5 Z" fill="{RED}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M6.8 16.5 C9.2 12.2 12.2 9.2 16.5 7.5" stroke="{YEL}" stroke-width="2.0"/>'
    ),

    # --- 6 Routes ---
    "route.gold": (
        # Bulging tied coin pouch
        f'<path d="M9 5.5 L7.5 3.8 H16.5 L15 5.5 L14.2 8.2 H9.8 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M9.5 8.2 C5.8 9.8 4.8 13.5 5.2 16.8 C5.6 19.4 8.2 20.5 12 20.5 C15.8 20.5 18.4 19.4 18.8 16.8 C19.2 13.5 18.2 9.8 14.5 8.2 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.9"/>'
        f'<circle cx="12" cy="14.5" r="2.6" fill="{PAP}" stroke="{INK}" stroke-width="1.5"/>'
        f'<path d="M9.2 8.5 H14.8" stroke="{RED}" stroke-width="2.0"/>'
    ),
    "route.elite": (
        # Red-crowned skull/elite squad-leader badge
        f'<polygon points="6.5,8.2 7.5,3.8 10.5,6.2 12,3.2 13.5,6.2 16.5,3.8 17.5,8.2" fill="{RED}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="12" cy="13.8" r="6.2" fill="{PAP}" stroke="{INK}" stroke-width="1.9"/>'
        f'<circle cx="9.8" cy="13.2" r="1.4" fill="{RED}"/>'
        f'<circle cx="14.2" cy="13.2" r="1.4" fill="{RED}"/>'
        f'<path d="M9.5 16.8 H14.5" stroke="{INK}" stroke-width="1.7"/>'
    ),
    "route.obelisk": (
        # Classroom green chalkboard with chalk star
        f'<rect x="3.5" y="5.2" width="17" height="12.2" rx="1.2" fill="{GRN}" stroke="{INK}" stroke-width="2.0"/>'
        f'<path d="M3.5 17.8 H20.5" stroke="#C89D6C" stroke-width="2.2"/>'
        f'<polygon points="{star_pts(12, 11.2, 4.0, 1.8, 5, -90)}" fill="{PAP}" stroke="{INK}" stroke-width="1.2"/>'
    ),
    "route.overclk": (
        # Flying exam sheet + lightning bolt speed
        f'<path d="M5 4.2 H14.5 L18.5 8.2 V19.8 H5 Z" fill="{PAP}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M7.8 9.2 H13.5 M7.8 12.8 H15.5 M7.8 16.2 H12.5" stroke="{BLUE_LT}" stroke-width="1.6"/>'
        f'<polygon points="17.2,10.2 12.5,15.8 15.6,15.8 14.5,20.8 20.2,14.2 16.8,14.2" fill="{RED}" stroke="{INK}" stroke-width="1.5"/>'
    ),
    "route.barrels": (
        # Explosive blue ink bottle with yellow-red danger diamond
        f'<rect x="9" y="3.5" width="6" height="3.2" fill="{RED}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M8.5 6.8 H15.5 L18.5 10.2 V19.8 H5.5 V10.2 Z" fill="{BLUE}" stroke="{INK}" stroke-width="1.9"/>'
        f'<polygon points="12,10.5 15.8,14.2 12,17.9 8.2,14.2" fill="{YEL}" stroke="{INK}" stroke-width="1.5"/>'
        f'<path d="M10.5 12.7 L13.5 15.7 M13.5 12.7 L10.5 15.7" stroke="{RED}" stroke-width="1.6"/>'
    ),
    "route.discount": (
        # Green price tag with yellow star cutout
        f'<path d="M4.2 12.2 L12.2 4.2 H19.8 V11.8 L11.8 19.8 Z" fill="{GRN}" stroke="{INK}" stroke-width="1.9"/>'
        f'<circle cx="16.2" cy="7.8" r="1.5" fill="{PAP}" stroke="{INK}" stroke-width="1.4"/>'
        f'<polygon points="{star_pts(11.2, 12.8, 3.3, 1.5, 5, -90)}" fill="{YEL}" stroke="{INK}" stroke-width="1.2"/>'
    ),

    # --- 6 Meta Workshop Upgrades ---
    "meta.atk": (
        # Crossed sharpened doodle pencils
        f'<path d="M5 19 L16.5 7.5 L19 5 L16.5 7.5" stroke="{INK}" stroke-width="2.0"/>'
        f'<path d="M4.5 17 L15.5 6 L18 8.5 L7 19.5 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M19.5 17 L8.5 6 L6 8.5 L17 19.5 Z" fill="{RED}" stroke="{INK}" stroke-width="1.8"/>'
        f'<polygon points="15.5,6 19.2,4.8 18,8.5" fill="{PAP}" stroke="{INK}" stroke-width="1.5"/>'
        f'<polygon points="8.5,6 4.8,4.8 6,8.5" fill="{PAP}" stroke="{INK}" stroke-width="1.5"/>'
    ),
    "meta.hp": (
        # Notebook armor shield + glowing heart
        f'<path d="M12 3.2 L19.2 6 V12.5 C19.2 16.8 15.8 19.6 12 21 C8.2 19.6 4.8 16.8 4.8 12.5 V6 Z" fill="{PAP}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M12 16.5 C9.4 14.5 7.8 12.8 7.8 10.8 C7.8 9.3 9 8.2 10.3 8.2 C11.1 8.2 11.7 8.7 12 9.4 C12.3 8.7 12.9 8.2 13.7 8.2 C15 8.2 16.2 9.3 16.2 10.8 C16.2 12.8 14.6 14.5 12 16.5 Z" fill="{RED}" stroke="{INK}" stroke-width="1.5"/>'
    ),
    "meta.haste": (
        # Gear + yellow lightning bolt
        f'<circle cx="12" cy="12" r="6.8" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M12 3.2 V5.2 M12 18.8 V20.8 M3.2 12 H5.2 M18.8 12 H20.8 M5.8 5.8 L7.2 7.2 M16.8 16.8 L18.2 18.2 M18.2 5.8 L16.8 7.2 M7.2 16.8 L5.8 18.2" stroke="{INK}" stroke-width="2.1"/>'
        f'<polygon points="13.2,7.2 9.2,12.5 12,12.5 10.8,16.8 14.8,11.5 12,11.5" fill="{YEL}" stroke="{INK}" stroke-width="1.4"/>'
    ),
    "meta.gold": (
        # Golden treasure box overflowing with coins
        f'<rect x="4.5" y="10.5" width="15" height="9.2" rx="1.2" fill="{YEL}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M4.5 10.5 L7.5 6.2 H16.5 L19.5 10.5" fill="{YEL_DK}" stroke="{INK}" stroke-width="1.9"/>'
        f'<circle cx="12" cy="14.2" r="2.0" fill="{RED}" stroke="{INK}" stroke-width="1.4"/>'
        f'<circle cx="12" cy="5.8" r="1.8" fill="{YEL}" stroke="{INK}" stroke-width="1.4"/>'
    ),
    "meta.reroll": (
        # Circular refresh arrows around dotted die
        f'<path d="M18.8 9.2 C17.6 5.8 14.2 3.8 10.5 4.2 C6.8 4.6 4.2 7.8 4.2 11.5" stroke="{BLUE}" stroke-width="2.0"/>'
        f'<path d="M16.2 8.8 L19.2 9.8 L19.8 6.8" stroke="{BLUE}" stroke-width="2.0"/>'
        f'<path d="M5.2 14.8 C6.4 18.2 9.8 20.2 13.5 19.8 C17.2 19.4 19.8 16.2 19.8 12.5" stroke="{GRN}" stroke-width="2.0"/>'
        f'<path d="M7.8 15.2 L4.8 14.2 L4.2 17.2" stroke="{GRN}" stroke-width="2.0"/>'
        f'<rect x="8.8" y="8.8" width="6.4" height="6.4" rx="1.2" fill="{PAP}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="10.8" cy="10.8" r="0.8" fill="{RED}"/>'
        f'<circle cx="13.2" cy="13.2" r="0.8" fill="{INK}"/>'
    ),
    "meta.greed": (
        # Radiant Little Red Flower + golden star sparkle
        f'<circle cx="12" cy="7.2" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="16.6" cy="10.6" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="14.8" cy="15.8" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="9.2" cy="15.8" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="7.4" cy="10.6" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="12" cy="12" r="3.0" fill="{YEL}" stroke="{INK}" stroke-width="1.7"/>'
        f'<polygon points="{star_pts(19.2, 5.2, 2.5, 1.0, 4, 0)}" fill="{YEL}" stroke="{INK}" stroke-width="1.0"/>'
    ),

    # --- 9 Common HUD / Achievement Icons ---
    "ui.coin": (
        f'<circle cx="12" cy="12" r="8.2" fill="{YEL}" stroke="{INK}" stroke-width="2.0"/>'
        f'<circle cx="12" cy="12" r="5.6" fill="none" stroke="{YEL_DK}" stroke-width="1.4" stroke-dasharray="2.5 1.8"/>'
        f'<polygon points="{star_pts(12, 12, 3.6, 1.5, 4, 0)}" fill="{PAP}" stroke="{INK}" stroke-width="1.3"/>'
    ),
    "ui.flower": (
        # Iconic Chinese School Little Red Flower (小红花) + tiny green leaf!
        f'<path d="M12 16.5 L12 20.5 M12 19.2 C14.5 19.5 16.5 18.2 17.5 16.8" stroke="{GRN}" stroke-width="2.0"/>'
        f'<circle cx="12" cy="6.6" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
        f'<circle cx="16.5" cy="9.8" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
        f'<circle cx="14.8" cy="14.8" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
        f'<circle cx="9.2" cy="14.8" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
        f'<circle cx="7.5" cy="9.8" r="3.1" fill="{RED}" stroke="{INK}" stroke-width="1.6"/>'
        f'<circle cx="12" cy="11.2" r="2.9" fill="{YEL}" stroke="{INK}" stroke-width="1.6"/>'
    ),
    "ui.heart": (
        f'<path d="M12 20.2 C6.8 16.4 3.5 13 3.5 8.8 C3.5 5.9 5.8 3.8 8.4 3.8 C10.1 3.8 11.4 4.8 12 6.2 C12.6 4.8 13.9 3.8 15.6 3.8 C18.2 3.8 20.5 5.9 20.5 8.8 C20.5 13 17.2 16.4 12 20.2 Z" fill="{RED}" stroke="{INK}" stroke-width="2.0"/>'
        f'<path d="M7.2 7.5 C7.8 6.6 8.8 6.2 9.6 6.5" stroke="{PAP}" stroke-width="1.8"/>'
    ),
    "ui.staple": (
        # Metal twin-prong lock staple gripping paper holes
        f'<circle cx="5.2" cy="15.8" r="1.4" fill="{INK}"/>'
        f'<circle cx="18.8" cy="15.8" r="1.4" fill="{INK}"/>'
        f'<path d="M5.2 15.5 V9.5 C5.2 8.2 6.2 7.2 7.5 7.2 H16.5 C17.8 7.2 18.8 8.2 18.8 9.5 V15.5" stroke="{INK}" stroke-width="3.6"/>'
        f'<path d="M5.2 15.5 V9.5 C5.2 8.2 6.2 7.2 7.5 7.2 H16.5 C17.8 7.2 18.8 8.2 18.8 9.5 V15.5" stroke="{GRAY_LT}" stroke-width="1.6"/>'
    ),
    "ui.dice": (
        # Tilted cream-paper 6-sided die with bold pips
        f'<rect x="4.5" y="4.5" width="15" height="15" rx="2.6" fill="{PAP}" stroke="{INK}" stroke-width="2.0"/>'
        f'<circle cx="8.5" cy="8.5" r="1.35" fill="{INK}"/>'
        f'<circle cx="15.5" cy="8.5" r="1.35" fill="{INK}"/>'
        f'<circle cx="12" cy="12" r="1.55" fill="{RED}"/>'
        f'<circle cx="8.5" cy="15.5" r="1.35" fill="{INK}"/>'
        f'<circle cx="15.5" cy="15.5" r="1.35" fill="{INK}"/>'
    ),
    "ui.wheel": (
        # 4-wedge colorful schoolyard prize wheel + top red pointer
        f'<path d="M12 12.8 L12 5.2 A7.6 7.6 0 0 1 19.6 12.8 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M12 12.8 L19.6 12.8 A7.6 7.6 0 0 1 12 20.4 Z" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M12 12.8 L12 20.4 A7.6 7.6 0 0 1 4.4 12.8 Z" fill="{GRN_LT}" stroke="{INK}" stroke-width="1.6"/>'
        f'<path d="M12 12.8 L4.4 12.8 A7.6 7.6 0 0 1 12 5.2 Z" fill="{PINK}" stroke="{INK}" stroke-width="1.6"/>'
        f'<circle cx="12" cy="12.8" r="2.2" fill="{PAP}" stroke="{INK}" stroke-width="1.6"/>'
        f'<polygon points="9.8,2.6 14.2,2.6 12,6.5" fill="{RED}" stroke="{INK}" stroke-width="1.5"/>'
    ),
    "ui.sound_on": (
        f'<path d="M4.2 9.5 H8.2 L13.2 5.5 V18.5 L8.2 14.5 H4.2 Z" fill="{BLUE_LT}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M16.2 9 C17.6 10.6 17.6 13.4 16.2 15" stroke="{GRN}" stroke-width="2.0"/>'
        f'<path d="M18.8 6.8 C21 9.6 21 14.4 18.8 17.2" stroke="{GRN}" stroke-width="2.0"/>'
    ),
    "ui.sound_off": (
        f'<path d="M4.2 9.5 H8.2 L13.2 5.5 V18.5 L8.2 14.5 H4.2 Z" fill="{GRAY_LT}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M16.2 9.2 L20.8 14.8 M20.8 9.2 L16.2 14.8" stroke="{RED}" stroke-width="2.3"/>'
    ),
    "ui.trophy": (
        f'<path d="M7 4.8 H17 V10.2 C17 13.4 14.8 15.6 12 15.6 C9.2 15.6 7 13.4 7 10.2 Z" fill="{YEL}" stroke="{INK}" stroke-width="1.9"/>'
        f'<path d="M7 6.8 H4.5 C4.5 9.8 5.5 11.4 7.2 11.6 M17 6.8 H19.5 C19.5 9.8 18.5 11.4 16.8 11.6" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M12 15.6 V19.2 M8.2 19.5 H15.8" stroke="{INK}" stroke-width="2.1"/>'
        f'<polygon points="{star_pts(12, 9.8, 2.6, 1.1, 5, -90)}" fill="{RED}"/>'
    ),
}

assert len(ICONS) == 60, f"Expected 60 icons, got {len(ICONS)}"


def raster_svg_to_64(svg_path):
    """Render SVG via PyMuPDF at 4x (240x240) -> premultiplied LANCZOS into 60x60 centered in 64x64 (2px guard)."""
    doc = fitz.open(svg_path)
    page = doc[0]
    mat = fitz.Matrix(240.0 / page.rect.width, 240.0 / page.rect.height)
    pix = page.get_pixmap(matrix=mat, alpha=True)
    im = Image.frombytes("RGBA", (pix.width, pix.height), pix.samples)
    doc.close()

    arr = np.array(im, dtype=np.float32)
    a = arr[:, :, 3] / 255.0
    pm = np.zeros_like(arr)
    pm[:, :, :3] = arr[:, :, :3] * a[:, :, None]
    pm[:, :, 3] = arr[:, :, 3]
    chs = [
        np.array(Image.fromarray(np.clip(pm[:, :, c], 0, 255).astype(np.uint8), "L").resize((60, 60), Image.Resampling.LANCZOS), np.float32)
        for c in range(4)
    ]
    an = chs[3] / 255.0
    sub = np.zeros((60, 60, 4), dtype=np.uint8)
    nz = chs[3] > 2.0
    for c in range(3):
        sub[nz, c] = np.clip(chs[c][nz] / an[nz], 0, 255).astype(np.uint8)
    sub[nz, 3] = np.clip(chs[3][nz], 0, 255).astype(np.uint8)

    cell = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    cell.paste(Image.fromarray(sub, mode="RGBA"), (2, 2))
    return cell


def build_icons():
    cols, rows = 10, 6
    gutter = 4
    margin = 2
    atlas_w = margin * 2 + cols * 64 + (cols - 1) * gutter  # 4 + 640 + 36 = 680
    atlas_h = margin * 2 + rows * 64 + (rows - 1) * gutter  # 4 + 384 + 20 = 408
    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames = {}

    for idx, (key, body) in enumerate(ICONS.items()):
        svg_path = os.path.join(SVG_DIR, f"{key}.svg")
        with open(svg_path, "w", encoding="utf-8") as f:
            f.write(wrap_svg(body))
        cell = raster_svg_to_64(svg_path)
        r, c = divmod(idx, cols)
        x = margin + c * (64 + gutter)
        y = margin + r * (64 + gutter)
        atlas.paste(cell, (x, y))
        frames[key] = {"x": x, "y": y, "w": 64, "h": 64}

    atlas.save(OUT_ATLAS, format="PNG", optimize=True, compress_level=9)
    kb = os.path.getsize(OUT_ATLAS) / 1024.0
    print(f"Baked 60 SVGs -> {OUT_ATLAS} ({atlas_w}x{atlas_h}, {kb:.1f} KB)")

    manifest = {
        "version": 1,
        "atlas": "art/icons-atlas.png",
        "frames": frames,
    }
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Wrote {OUT_JSON} with {len(frames)} frozen icon keys.")


if __name__ == "__main__":
    build_icons()
