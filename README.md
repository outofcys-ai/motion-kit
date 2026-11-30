# motion-kit

Token-light motion graphics: write a short YAML spec, get an MP4.

```bash
node bin/mk.js render examples/demo.yaml
```

- `SKILL.md` — instructions Claude follows (saved as a Claude skill)
- `REFERENCE.md` — full spec reference (`node bin/mk.js help <topic>`)
- `engine/runtime.js` — deterministic browser runtime (every frame = f(t))
- `engine/paper.js` — paper cut-out dioramas: sets, characters, props, effects (`stage:` scenes)
- `examples/paper.yaml` — narrated paper cut-out story (characters, `cue:`-pinned scenes)
- `bin/mk.js` — CLI: render / check / sheet / still / html / info

Requires Node 18+, ffmpeg, Chrome/Chromium and playwright (`npm i playwright-core` if missing).
Bundles js-yaml (MIT).
