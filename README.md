# OZONE & BREEZE — Interactive Real Estate Showcase

> [!TIP]
> **For the best view, open the [live website](https://ozone-new-york-412.mysticchalet8.chatgpt.site/) on a desktop in full screen** (F11 on Windows). Move your cursor over the tower to select a floor, then try the Sunset, Night, Fog/Coastal Haze, and Sunrise views.

[Explore the live site](https://ozone-new-york-412.mysticchalet8.chatgpt.site/)

![OZONE tower and skyline preview](dist/assets/ozone-hero.webp)

## The problem I saw

A static property gallery shows what a building looks like, but leaves visitors to piece together the floors, views, and amenities in their heads. I wanted someone exploring a home online to get a better sense of the place before deciding what to see in person.

## What I built

I turned that idea into a 3D-style, browser-based property experience for **OZONE New York** and **BREEZE Bandra**. Visitors can switch between the two properties, choose a floor, preview illustrative residence interiors and outlooks, explore reception and amenity scenes, and change the skyline atmosphere from sunset to night, fog, or sunrise.

I built the interactions with HTML, CSS, JavaScript, Canvas, and panoramic imagery. Floor selection and guided transitions connect the building view to the spaces inside.

## Impact

The experience brings the building, floor, view, and shared spaces into one journey. It gives visitors more context than a sequence of disconnected images and helps them explore what interests them before an in-person visit. It also demonstrates how an interactive presentation can make a property easier to understand and remember.

This is a concept showcase. Its scenes are illustrative, and I have not measured buyer engagement or conversion. It is not a walkable 3D model or a source of verified plans, prices, or availability.

## Run locally

The site is in `dist/` and has no build step:

```bash
python -m http.server 8000 --directory dist
```

Open `http://localhost:8000/` for OZONE or `http://localhost:8000/breeze.html` for BREEZE.

`prepare_breeze_assets.py` is an optional asset-preparation script. Its original `source-assets/` inputs are not needed to run the site and are not included in this repository.
