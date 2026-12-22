# -*- coding: utf-8 -*-
"""
Assembles The Drunken Bean homepage from src/.

    python build.py

Writes two files:
  index.html          deploy this. Loads images from assets/ as normal files.
  index.inlined.html  every image embedded as a data URI, so the page is one
                      self-contained file (used for the hosted preview).
"""
import base64, io, mimetypes, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
ASSETS = os.path.join(HERE, "assets")

FONTS = ("https://fonts.googleapis.com/css2"
         "?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400"
         "&family=Jost:ital,wght@0,200..600;1,300"
         "&family=UnifrakturMaguntia&display=swap")

THREE = ("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js")

TITLE = "The Drunken Bean"
DESC = ("The Drunken Bean. Coffee, cult, culture. Bottled cold coffee and two carts "
        "in Prayagraj, est. 2025. Not for everyone.")


def read(name):
    with io.open(os.path.join(SRC, name), encoding="utf-8") as f:
        return f.read()


def assemble():
    return (
        "<title>" + TITLE + "</title>\n"
        # Without this, phones lay the page out at a virtual 980px wide and
        # scale the result down, so every element looks shrunken. The hosted
        # preview injects one of these itself, which is why the standalone
        # file looked broken on a phone while the preview did not.
        '<meta name="viewport" content="width=device-width,initial-scale=1,'
        'viewport-fit=cover">\n'
        '<meta name="theme-color" content="#080808">\n'
        # Browsers request /favicon.ico unprompted; without these the server
        # answers 404 on every page load.
        '<link rel="icon" href="favicon.ico" sizes="any">\n'
        '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
        '<meta name="description" content="' + DESC + '">\n'
        '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        '<link rel="stylesheet" href="' + FONTS + '">\n'
        "<style>\n" + read("core.css") + "\n" + read("sections.css") + "</style>\n\n"
        + read("defs.html") + "\n"
        + read("body.html") + "\n"
        '<script src="' + THREE + '"></script>\n'
        "<script>\n" + read("scene.js") + "</script>\n"
        "<script>\n" + read("app.js") + "</script>\n"
    )


EXT = r"([A-Za-z0-9_.-]+\.(?:png|jpg|jpeg|webp|svg))"


def inline(page):
    """One copy of each image, referenced from everywhere it is used.

    Substituting a data URI at every reference site triples the file -- the
    mark alone appears six times. So each asset is emitted once: as a CSS
    custom property for background images, and in a small JS map for <img>.
    """
    cache, missing = {}, set()

    def uri(name):
        if name in cache:
            return cache[name]
        path = os.path.join(ASSETS, name)
        if not os.path.exists(path):
            missing.add(name)
            return None
        mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
        with open(path, "rb") as f:
            cache[name] = "data:%s;base64,%s" % (
                mime, base64.b64encode(f.read()).decode("ascii"))
        return cache[name]

    def varname(name):
        return "--img-" + re.sub(r"[^a-z0-9]+", "-", name.lower())

    css_used, img_used = [], []

    def css_sub(m):
        name = m.group(1)
        if uri(name) is None:
            return m.group(0)
        if name not in css_used:
            css_used.append(name)
        return "var(%s)" % varname(name)

    def img_sub(m):
        name = m.group(1)
        if uri(name) is None:
            return m.group(0)
        if name not in img_used:
            img_used.append(name)
        return 'data-src="%s"' % name

    page = re.sub(r'url\(["\']?assets/' + EXT + r'["\']?\)', css_sub, page)
    page = re.sub(r'src="assets/' + EXT + r'"', img_sub, page)

    if css_used:
        block = ":root{" + "".join(
            '%s:url("%s");' % (varname(n), cache[n]) for n in css_used) + "}"
        page = page.replace("<style>\n", "<style>\n" + block + "\n", 1)

    if img_used:
        pairs = ",".join('"%s":"%s"' % (n, cache[n]) for n in img_used)
        page += ("<script>(function(){var M={" + pairs + "};"
                 "[].forEach.call(document.querySelectorAll('img[data-src]'),"
                 "function(i){var u=M[i.getAttribute('data-src')];"
                 "if(u){i.src=u;}else{i.dispatchEvent(new Event('error'));}});"
                 "})();</script>\n")

    return page, cache, missing


def main():
    page = assemble()
    with io.open(os.path.join(HERE, "index.html"), "w", encoding="utf-8") as f:
        f.write(page)
    print("index.html           %6.1f KB" % (len(page.encode("utf-8")) / 1024.0))

    fat, cache, missing = inline(page)
    with io.open(os.path.join(HERE, "index.inlined.html"), "w", encoding="utf-8") as f:
        f.write(fat)
    print("index.inlined.html   %6.1f KB   (%d images embedded)"
          % (len(fat.encode("utf-8")) / 1024.0, len(cache)))
    if missing:
        for m in sorted(missing):
            print("  !! no asset: %s" % m)


if __name__ == "__main__":
    main()
