# The Drunken Bean — homepage

Coffee · Cult · Culture. Est. 2025, Prayagraj.

```
python prep_images.py     # media/  -> assets/   (crop, resize, re-encode)
python build.py           # src/    -> index.html + index.inlined.html
```

- **`index.html`** — deploy this. Loads from `assets/` normally. ~78 KB + 1 MB images.
- **`index.inlined.html`** — every image embedded, one self-contained file (~1.4 MB).
  Used for the hosted preview. Don't edit either by hand; they are generated.

## How it works

A fixed WebGL canvas sits behind the entire page carrying **one 3D paper cup**.
Scroll position is mapped to the cup's transform, so it travels, turns and
recedes through all nine plates. This is the pattern behind most current
Awwwards 3D winners (Oryzo, Shopify Editions, Apple product pages): one object,
one continuous stage, content flowing over it.

The cup is built to real proportions — rim r=0.90 at the **top**, base r=0.56 at
the **bottom**, lid on the rim, steam rising from the lid. Its label is drawn to
a canvas at runtime (sugar skull above, blackletter wordmark below, matching the
real cup) and wrapped around the body. The red moon and the steam are both GLSL.

## Source

| File | Holds |
|---|---|
| `src/core.css` | Palette, type, the gate, nav, cursor, grain, buttons, reveals |
| `src/sections.css` | Plates 01–09 |
| `src/defs.html` | SVG seal, used only if `logo-skull.png` is missing |
| `src/body.html` | All markup |
| `src/scene.js` | WebGL: cup, steam shader, moon shader, scroll choreography |
| `src/app.js` | Gate, nav, split text, reveals, magnetic buttons, rail, parallax |
| `prep_images.py` | Crop boxes for every source image. Edit here to re-crop |

## Images

Drop new files in `media/`, add a row to `JOBS` in `prep_images.py`, re-run both
scripts. Current mapping:

| Asset | From | Used in |
|---|---|---|
| `logo-skull.png` | logo crop, black field removed | gate, nav, hero, range, final |
| `hero-bg.jpg` | wide banner, wordmark cropped off | hero background |
| `hero-prayagraj.jpg` | wide banner, full | archive |
| `poster-red-moon.jpg` | vintage red-moon poster | Plate I |
| `poster-chained.jpg` / `-next-chapter` / `-storm` / `-warroom` | posters | archive |
| `product-af.jpg` / `product-haze.jpg` | cut from the two-bottle shot | Plate II |
| `product-af-haze.jpg`, `cups.jpg`, `welcome-cult.jpg` | real photos | Plate VI |
| `cart-night.jpg` | Cult 002 lit red | Plate VII, archive |

## Still needed

- **Cult 001 and Cult 002 addresses + hours** — maps buttons currently drop a pin
  on the coordinates from your posters
- **Contact** email or phone for the footer
- **Real reviews** — Plate III is placeholder text and says so on the page
- **Photos of Classic, Gold and Seasonal** — they currently show the mark instead
  of a bottle, which reads as deliberate but is not ideal
- **Store URL**, if ordering should not go through WhatsApp

## Notes

- Palette is your spec exactly: `#080808` `#141313` `#8B1118` `#B9A58A` `#E8DDCC`
- Type: UnifrakturMaguntia (wordmark only), Cormorant Garamond (headlines), Jost (UI)
- The gate shows once per browser session
- `prefers-reduced-motion` stops the cup spin, steam, grain, parallax and reveals
- Only external dependency is Three.js r128 from cdnjs. No React, no Tailwind
- Earlier hero experiments are in `archive/`
