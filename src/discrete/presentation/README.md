# Layout A setting GIFs

`capture.ts` renders both animations with the repository's existing
`ArenaRenderer` from `src/view/render.ts`. It therefore uses the same Three.js
room, camera, lighting, character meshes, wall geometry, vision cones and floor
materials as the already-built Layout A scene. The script is presentation-only;
it does not modify experiment logs, prompts, wire archives, or simulator state.

- `information-setting.gif`: synchronized Omniscient, Partial-known, and
  Partial-unknown views of the blind run-up map.
- `dynamics-setting.gif`: synchronized Identical loop, Parametric shift,
  Pattern shift, and Pure random examples over three attempts.

Run from the repository root with:

```bash
/home/jiaxuanren/miniconda3/envs/codex-env/bin/node \
  scripts/generate-setting-gifs.cjs
```

The information animation combines the existing four-patrol scene survey with
the real no-patrol GPT route solely to move the blue player through the room.
The dynamics animation uses the same room and R1 patrol lane while illustrating
the four cross-attempt dynamics classes. Neither animation is model evidence.
