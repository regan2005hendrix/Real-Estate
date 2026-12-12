# OZONE & BREEZE — Interactive Real Estate Showcase

[Explore the live site](https://ozone-new-york-412.mysticchalet8.chatgpt.site/)

![OZONE tower and skyline preview](dist/assets/ozone-hero.webp)

This project explores how a prospective buyer might experience a property before visiting it. Visitors can switch between OZONE New York and BREEZE Bandra, select a floor, change the skyline atmosphere, and look around illustrative residences, reception areas, and amenities.

The experience uses HTML, CSS, JavaScript, Canvas, and panoramic imagery to create a 3D-style guided tour. The scenes are illustrative; this is not a walkable 3D model or a source of verified property plans, prices, or availability.

## Run locally

The published site is in `dist/` and has no build step:

```bash
python -m http.server 8000 --directory dist
```

Open `http://localhost:8000/` for OZONE or `http://localhost:8000/breeze.html` for BREEZE.

`prepare_breeze_assets.py` is an optional asset-preparation script. Its original `source-assets/` inputs are not needed to run the site and are not included in this repository.
