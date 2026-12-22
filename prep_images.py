# -*- coding: utf-8 -*-
"""
Turns the raw drops in media/ into the named, cropped, web-sized files
the site expects in assets/.

    python prep_images.py

Crop boxes are hand-set per source: the Instagram screenshots carry a
status bar, a story header and an action bar that all have to go.
"""
import io, os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
MEDIA = os.path.join(HERE, "media")
OUT = os.path.join(HERE, "assets")
os.makedirs(OUT, exist_ok=True)

M = "WhatsApp Image 2026-12-22 at %s.jpeg"

#   out name                src                 crop box (or None)        max edge
JOBS = [
    ("hero-prayagraj.jpg",   M % "10.53.09 AM",      None,                      1050),
    # the wide banner has the wordmark baked in at the top; the hero plate
    # crops it away so the page can set its own type over the artwork.
    ("hero-bg.jpg",          M % "10.53.09 AM",      (0, 142, 1600, 900),       1500),
    ("poster-red-moon.jpg",  M % "10.53.08 AM (1)",  None,                      1100),
    ("poster-chained.jpg",   M % "10.53.08 AM",      None,                      1100),
    ("poster-next-chapter.jpg", M % "1.43.16 AM",    (8, 240, 580, 1125),       1050),
    ("poster-storm.jpg",     M % "1.44.19 AM",       (8, 222, 580, 1108),       1050),
    ("poster-warroom.jpg",   M % "1.45.36 AM",       (8, 222, 580, 1108),       1050),
    ("cart-night.jpg",       M % "1.46.55 AM",       (0, 170, 588, 1135),       1050),
    ("cups.jpg",             M % "1.47.43 AM",       (8, 178, 580, 880),        1050),
    ("welcome-cult.jpg",     M % "1.48.44 AM",       (0, 96, 1009, 1242),       1050),
    ("product-af-haze.jpg",  M % "1.49.48 AM",       None,                      1200),
    ("product-af.jpg",       M % "1.49.48 AM",       (205, 120, 605, 1135),     1200),
    ("product-haze.jpg",     M % "1.49.48 AM",       (622, 190, 985, 900),      1200),
]

LOGO_SRC = M % "10.53.09 AM (1)"
LOGO_BOX = (334, 28, 508, 292)


def fit(im, max_edge):
    w, h = im.size
    s = min(1.0, float(max_edge) / max(w, h))
    if s < 1.0:
        im = im.resize((int(round(w * s)), int(round(h * s))), Image.LANCZOS)
    return im


def run():
    for name, src, box, max_edge in JOBS:
        path = os.path.join(MEDIA, src)
        if not os.path.exists(path):
            print("  MISSING SOURCE  %s" % src)
            continue
        im = Image.open(path).convert("RGB")
        if box:
            im = im.crop(box)
        im = fit(im, max_edge)
        im.save(os.path.join(OUT, name), "JPEG", quality=80, optimize=True,
                progressive=True)
        print("  %-26s %sx%s" % (name, im.width, im.height))

    # the mark: crop tight, then lift the outer black field to transparent so
    # it sits on any surface. Interior blacks (sockets, linework) are kept
    # because the fill only eats the region connected to the corners.
    lp = os.path.join(MEDIA, LOGO_SRC)
    if os.path.exists(lp):
        im = Image.open(lp).convert("RGBA").crop(LOGO_BOX)
        for corner in [(0, 0), (im.width - 1, 0),
                       (0, im.height - 1), (im.width - 1, im.height - 1)]:
            ImageDraw.floodfill(im, corner, (0, 0, 0, 0), thresh=48)
        im = fit(im, 640)
        im.save(os.path.join(OUT, "logo-skull.png"), "PNG", optimize=True)
        print("  %-26s %sx%s" % ("logo-skull.png", im.width, im.height))
    else:
        print("  MISSING SOURCE  %s" % LOGO_SRC)


if __name__ == "__main__":
    print("assets/")
    run()
