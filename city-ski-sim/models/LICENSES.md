# Open 3D City & Ski Resort GLB Models — Licenses & Attribution

This file documents both locally bundled models in `city-ski-sim/models/` and on-demand open models loaded by `city-ski-sim/index.html`.

## 1. MLIT Project PLATEAU 3D City Models (CC BY 4.0)
- **Source:** Ministry of Land, Infrastructure, Transport and Tourism (MLIT) Project PLATEAU (https://www.mlit.go.jp/plateau/), 2020 releases on G-Spatial Information Center
  - **Bundled locally:**
    - `sapporo-64414278.glb` — Sapporo (Odori Park / Sapporo Station), Copyright: City of Sapporo
    - `tokyo-53393596.glb` — Tokyo (Shibuya / Omotesando), Copyright: Tokyo 23 Wards
  - **Loaded on-demand (HuggingFace `codepawl/plateau-city-glb`):**
    - Hilly / sloped districts: Yokohama (`yokohama-53391439` Nogezaka/Nogeyama, `yokohama-53391522` Yamate/Harbor View Park, `yokohama-53391449` Momijizaka), Sapporo (`sapporo-64414265` Maruyama/Okurayama), Tokyo (`tokyo-53393588` Azabu/Keyakizaka, `tokyo-53394620` Ochanomizu/Surugadai, `tokyo-53394549` Kagurazaka/Ichigaya, `tokyo-53393567` Meguro Gonnosukezaka, `tokyo-53393599` Roppongi/Tokyo Tower)
    - Major landmark districts: Tokyo (`tokyo-53394525` Nishi-Shinjuku, `tokyo-53394611` Marunouchi/Ginza), Yokohama (`yokohama-53391540` Minato Mirai), Osaka (`osaka-52350349` Umeda, `osaka-52350400` Namba), Nagoya (`nagoya-52366700` Meieki, `nagoya-52366702` Sakae) — Copyright: each respective local government
- **Web GLB conversion:** `codepawl/plateau-city-glb` (https://huggingface.co/datasets/codepawl/plateau-city-glb)
- **License:** Creative Commons Attribution 4.0 International (CC BY 4.0) — https://www.mlit.go.jp/plateau/site-policy/

## 2. World Major Cities 3D (On-Demand OpenStreetMap + AWS Terrain DEM)
- **3D Building Footprints & Heights:** OpenStreetMap contributors via OSM Buildings tile service (`https://data.osmbuildings.org/`)
  - **Cities:** San Francisco (Nob Hill), New York (Midtown Manhattan), Paris (Montmartre & Eiffel Tower), London (City of London), Hong Kong (Central/Mid-Levels), Lisbon (Alfama), Seattle (Downtown), Edinburgh (Old Town), Sydney (Harbour/CBD)
  - **License:** Open Database License (ODbL 1.0) — https://www.openstreetmap.org/copyright
- **Bare-Earth Elevation DEM:** AWS Open Data Terrain Tiles (`elevation-tiles-prod`, Mapzen Terrarium format — USGS 3DEP, SRTM, EU-DEM, GMTED)
  - **Attribution:** https://github.com/tilezen/joerd/blob/master/docs/attribution.md

## 3. Kenney 3D Asset Kits (CC0 1.0 Public Domain)
- **Author:** Kenney (https://kenney.nl/)
- **City Builder models (bundled locally):** `building-*.glb`, `pavement-*.glb`, `road-*.glb`, `grass-*.glb`, `Textures/colormap.png` via https://github.com/KenneyNL/Starter-Kit-City-Builder
- **Holiday Kit models (loaded on-demand for Alpine Ski Resort):** snow pines, log cabin lodges, alpine boulders, snowmen, sleds, lanterns via https://github.com/shorepine/kenney (`3d/holiday/`)
- **License:** CC0 1.0 Universal (Public Domain)
