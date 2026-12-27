# Third-party material

| what | where | licence |
|---|---|---|
| OpenStreetMap; Overture Maps (Google Open Buildings, TomTom, OpenStreetMap) | `data/source`, `data/world` | ODbL 1.0 (`ODbL-1.0.txt`); © OpenStreetMap contributors, Overture Maps Foundation |
| Surface Waterbodies, Odisha: National Water Informatics Centre (NWIC), National Water Data Portal; made by the Space Applications Centre (ISRO). 90 outlines out of 282,642 | `data/source/nwic`, `data/derived/nwic_ponds.json` | "Other (Open)" on the [portal page](https://nwdp.nwic.gov.in/dataset/surface-waterbodies/resource/d140c14f-c57f-41c6-9b38-5aed7317d48e); [copyright policy](https://nwdp.nwic.gov.in/footer/copyrightPolicy): accurate reproduction with prominent acknowledgement, no misleading use. Outlines unchanged, only turned into local metres. Release still needs its own approval |
| ESA WorldCover 2021 (through Overture) | `data/source/overture_land_cover.json`, `data/world/cover.bin` | CC BY 4.0, © ESA WorldCover project / contains modified Copernicus Sentinel data |
| Sentinel-2 L2A, tile 45QUC, scenes of 2025-12-12, 2026-03-27, 2026-06-05, 2026-10-23, 2026-12-09, 2026-12-12 (windows only, from the public bucket sentinel-cogs) | `data/source/dated`, `data/world/{tint,seen,trees,fartint,water,cover}.bin`, `data/derived/{small_ponds,nwic_ponds}.json` | Copernicus Sentinel data: free, full and open access under the Sentinel Data Legal Notice. Contains modified Copernicus Sentinel data 2025, 2026 |
| ESA WorldCover 2021 v200 (window, from the public bucket esa-worldcover) | `data/source/dated/worldcover_2021.bin`, `data/world/{cover,trees}.bin` | CC BY 4.0, © ESA WorldCover project 2021 / contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, doi 10.5281/zenodo.7254221 |
| Overture places | `data/source/overture_place.json` | CDLA-Permissive-2.0, CC0, Apache-2.0 |
| Copernicus GLO-30 | `data/world/height.bin`, `far.bin` | © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved |
| three.js r188 | `vendor/three` | MIT (`three-MIT.txt`) |
| Poly Haven "Painted Plaster Wall" (Amal Kumar) and "Fine Grained Wood" (Rob Tuytel) | `data/assets_source/textures/limewarm_color.png`, plaster and timber images inside the kit GLB files | CC0 |
| Noto Sans Oriya Bold, © 2022 The Noto Project Authors | `vendor/fonts`; letter shapes painted into `data/derived/life.bin` | SIL Open Font License 1.1 (`vendor/fonts/OFL.txt`) |
| Rules for shaping Odia text, after HarfBuzz | `vendor/puri/signage/{odia,otl}.js` | "Old MIT" (`HarfBuzz-COPYING.txt`) |
| Generators of surfaces, trees, daylight, yard things, people and animals | `vendor/puri`; their output in `data/derived/{surfaces,plants,sky,life}.*` | same owner, original to the Puri project, no licence granted yet; see `vendor/puri/PROVENANCE.md`. No photograph, no scan, no map data |
| Three ground surfaces (road earth, dry sand, damp sand) and the program that lays them in | `vendor/b07`; laid into `data/derived/surfaces.*` | same owner, computed for this project, no licence granted yet; see `vendor/b07/PROVENANCE.md`. No photograph, no scan |
| Other kit textures (tile, concrete, terrace, sheet, wood), house and charpoy models, four temple models | `data/assets_source` | own work; five of the textures use recipes first written for the Puri project. READMEs beside them. No photograph or scanned model inside |

Not part of the program and not passed on: the pictures in `docs/evidence` are made with an ANGLE library already installed on the computer (BSD licence, part of Chromium) and Microsoft's software rasterizer.

Reference only, nothing copied: two photographs of the bridge by the Government of Odisha, 20 December 2021, CC BY 4.0 (Wikimedia Commons, "Longest Bridge over Mahanadi" and "Bridge over the river Mahanadi at Gopinathpur, Cuttack, Odisha"); IGNCA/ASI dossiers and gallery (measurements and general form); a hand-over study of Ramnath Temple made after public photographs (the photographs themselves were not opened or copied here).
