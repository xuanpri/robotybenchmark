# Atlas assets

The ten environment sets, mobile service robot, inspection shutter, control workstations, paper layouts, camera poses and procedural surface patterns were authored for this workspace. No models, textures or screenshots from the supplied reference were imported. Original source and artwork remain subject to the rights applicable to this repository. No additional redistribution license is assigned here.

| Module | Use |
|---|---|
| [kit.js](kit.js) | Beveled panels, lathed and tubular components, wheels, limbs, ceramic, wood, brushed steel, glazing, rubber, textiles, PBR materials, lighting, mesh batching and signage |
| [sets.js](sets.js) | Cabinetry, lowered oven door, racked stock, cartons, rollers, mooring hardware, floating and fixed decks |
| [annex.js](annex.js) | Seven more sets including train and platform, indexed machine, irrigation beds, cabins, living room, office and impact laboratory |
| [stations.js](stations.js) | Operator-side tools bound to the task, including cookware, diverter controls, rope and cleats, valve wheels, ticket dispenser, static routing diagrams and receiver guides |
| [gallery-zh.otf](fonts/gallery-zh.otf) | Renamed, subsetted Noto Sans CJK SC font for offline Chinese gallery text. © 2014–2021 Adobe. [SIL Open Font License 1.1](fonts/OFL.txt). The original font identifies the same license in its embedded metadata. |

The new sets share warm ivory and oak surfaces with deep teal equipment. Orange identifies active mechanical parts or handles. Lake blue provides a second equipment color. Geometry uses joined supports, fasteners, side members, enclosure thickness and slats where they convey function. Hemisphere fill, a directional key, real-time shadow maps and ACES filmic output are shared. The wood, brushed metal and fabric patterns are seeded canvas textures. Contact shading is primarily shadow-map based. The application renders without a dedicated screen-space ambient-occlusion pass.

Three.js 0.178.0 and the rounded-box and geometry batching add-ons come from the installed dependency under the [Three.js MIT license](../../temporal-gate/node_modules/three/LICENSE). The Gate bay and native world rules are reused from this repository. The Stage 2 compiler pulls Ajv and jsonc-parser from the existing packages. Local copies of dependency licenses are in the [third-party notices](THIRD_PARTY_NOTICES.txt). Chromium, esbuild and FFmpeg are development and capture tools. Local WebM videos use VP9 and contain no audio.
