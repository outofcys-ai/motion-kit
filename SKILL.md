---
name: motion-kit
description: Make any motion graphic / animated video (promo, reel, shorts, data or chart animation, title, intro, explainer, paper cut-out story with characters, narration and .srt subtitles) as an MP4 with very few tokens by writing a short YAML spec for the prebuilt motion-kit engine. Use instead of video-making for motion graphics.
---

# motion-kit — token-light motion graphics

The engine (components, easing, transitions, renderer, layout checker) is prebuilt. Your job is only to write a **short YAML spec** and run one command. Never write animation code, HTML or CSS by hand.

## Setup (once per session, silent)
```bash
[ -d ~/motion-kit ] || git clone -q --depth 1 https://github.com/outofcys-ai/motion-kit ~/motion-kit
```
Below, `mk` means `node ~/motion-kit/bin/mk.js` (shell aliases don't persist between commands).
Needs node, ffmpeg, Chrome/Chromium. If playwright is missing: `npm i --prefix ~/motion-kit playwright-core`.
If the clone is refused (private repo), call `add_repo` with owner `outofcys-ai`, repo `motion-kit`, then clone again.

## Token rules (the point of this skill)
1. Write the spec with Write (`video.yaml`, usually 10–40 lines). Use the cheat sheet below; run `mk help <topic>` only for a key you can't find here. Don't read the engine source.
2. `mk sheet video.yaml` → look at that **one** image (all scenes in one picture). This is the only visual check. Never Read individual frames or the video.
3. Fix only what `x`/`!` lines or the sheet show, using Edit on the specific lines. Never rewrite the whole spec.
4. `mk render video.yaml` → it prints one line. Send the MP4 with SendUserFile. No narration of steps.
5. For revisions: Edit the spec lines, re-render. For review before rendering, `mk html video.yaml` gives a playable page.
6. Ask at most one question up front only if purpose/format is unclear (ratio, length, key text). Otherwise pick sensible defaults.

## Cheat sheet
Syntax reference only. Never reuse its theme, scene order, wording or numbers: choose theme, motion, structure and copy fresh from each request (and from a References entry if the user names one).
```yaml
size: reel            # reel 9:16 | youtube 16:9 | square | feed 4:5
theme: midnight       # midnight clean neon warm mono ocean sunset corporate | {base: clean, accent: "#e11d48"}
motion: snappy        # snappy calm bouncy fast
tr: fade              # default transition: fade slide up down zoom blur wipe circle cut
audio: music.mp3      # optional
scenes:
  - items:
      - label: 라벨                       # styles: h1 h2 h3 big sub body label caption tag quote
      - h1: 제목 첫 줄\n**강조어**          # **x** = accent highlight, \n = break
        in: chars                         # rise drop left right fade pop scale zoom blur mask wipe grow flip | chars words type
        mark: true                        # animated marker under **x**
      - rule: 14
  - tr: slide
    items:
      - sub: 설명 문구
      - big: 1,234단위                    # numbers in big count up automatically
      - tag: 태그
  - items:
      - bars: [10, 20, 30, 40]            # also chart: [...] line, ring: 94, progress: 72
        labels: [A, B, C, D]
        unit: 단위
        hi: 3
  - layout: row
    items:
      - img: photo.jpg                    # w: 40 h: 50 (%), kb: in (Ken Burns)
        w: 40
      - col: [{h3: 소제목}, {list: [항목1, 항목2, 항목3], ordered: true}]
        align: left
  - items:
      - row: [{col: [{big: 12%, size: .5}, {caption: 지표1}]}, {col: [{big: 3.4x, size: .5}, {caption: 지표2}]}]
      - card: [{h2: 마무리 **문구**}, {sub: 부가 정보}]
```
Per item: `size: 1.2` `color: accent|accent2|muted|#hex` `w: 70` `at: [x%, y%]` `delay` `t` `dur` `out` `loop: float|pulse|spin|sway` `ease`. Scene: `dur` (auto by default), `bg`, `align: left`, `y: top|bottom`, `gap`, `stagger`. Backgrounds: `bg: "#111"` / `"#a,#b"` gradient / `photo.jpg` / `{grad, move, orbs, grain, grid, vignette}`. One-off effect: `html:` item + top-level `css:`.

## Paper cut-out stories (characters + narration + .srt)
For storytelling with characters (thank-you videos, explainers with people, picture-book style), use `stage:` scenes. Audio and subtitles are wired for you: pin each scene to a subtitle cue and never compute durations.
```yaml
size: youtube
audio: music.mp3        # music auto-ducks under the narration
voice: narration.wav
voiceAt: 4              # leave 4s for a title
subs: script.srt        # paper-strip subtitles, shifted by voiceAt
duration: 56            # voice end + outro
tr: "fade:0.5"
end: hold
scenes:
  - subs: false
    stage: {set: hanok, sky: night, stars: true, moon: [80, 18], building: false, actors: [{prop: banner, text: 제목, at: [45, 31], t: .4, in: drop}]}
  - cue: 1
    stage:
      set: village        # hanok outdoor road village hall room maru yard floor board rays dusk plain
      sky: [night, dawn]  # list = gradient over the scene
      actors:
        - {char: woman, size: .62, hold: bag, pose: walk, move: {0: [30, 84], 4: [65, 84]}}
        - {prop: house, at: [36, 83], on: .5}
        - {fx: leaves, n: 8}
```
`char`: woman man person elder · `wear: {shirt, skirt, pants, hair: short|long|bun}` · `chair: true` · `hold: bag|broom|folder|bouquet`
`pose`: stand fold bow nod wave cheer clap raise point hold hip reach walk gesture · `face`: smile happy big calm talk surprised determined tired pain
`keys: {2.4: bow, 3.6: "wave happy"}` · `move: {t: [x,y]}` · `t` + `in: pop|drop|rise|fade|up|grow` · `until` · `loop: pulse|bob|sway`
`prop`: house hanok gate steps pine tree car chair podium doc(checks, stamp) shoes(tidy) pot(bloom) heart banner label sign polaroid(icon) crowd(clap) clock lantern bubble zzz lamp glow · `fx`: confetti leaves petals hearts sparkles birds dim fade sweep pencil
Full list: `mk help paper`, `mk help audio`.

## Motion principles (already the engine defaults — keep them)
- Enter with deceleration (Material emphasized), exit with acceleration and shorter than the entrance. Don't override `ease` without a reason.
- Stagger related items (~0.1s); one focal point per scene; the most important item gets `big`/`h1` or `hi`.
- Let text be read: scene length is automatic from character count — don't set `dur` shorter unless the user asks.
- ≤ ~12 words per scene; split long copy into more scenes. Keep 2 colors + accent; use the theme.
- Keep transitions consistent (one or two types per video); use `cut` for rhythm, `slide/up` for sequence, `zoom/blur` for emphasis.
- Phones: nothing below caption size; keep text off the top 10% / bottom 15% on reels if it will be posted with UI overlays (`pad: 12`).

## References
When the user gives a reference (URL, video, screenshots), analyze it once and translate it into spec settings (theme overrides, motion preset, `in`/`tr` choices, colors). If the user wants to reuse it, propose adding a ≤5-line entry here via an improvement to this skill. Later requests use the entry, not the source.

<!-- reference entries go below -->

## Extending
If a needed effect can't be made from items + `html`/`css`, add a component to `engine/runtime.js` in the kit repo, document it in `REFERENCE.md` and this cheat sheet, and push — then every later video gets it for free.
