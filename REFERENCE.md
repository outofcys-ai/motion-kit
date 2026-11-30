# motion-kit spec reference
Print one section: `node bin/mk.js help <topic>`.

## global — top-level keys
```yaml
size: reel          # reel|story|shorts|vertical 1080x1920, youtube|hd|landscape 1920x1080, square 1080x1080, feed|portrait 1080x1350, 4k, or "1280x720"
fps: 30
theme: midnight     # midnight|clean|neon|warm|mono|ocean|sunset|corporate, or {base: clean, accent: "#e11d48", fg:, muted:, accent2:, bg:}
motion: snappy      # snappy (default) | calm | bouncy | fast
bg: ...             # overrides theme background (see bg)
font: sans          # sans|serif|mono or an installed family name
fontFile: brand.ttf # local font file (brand font)
tr: fade            # default transition into each scene after the first
in: rise            # default enter animation for every item
out: fade           # default exit (default: auto — fade only before a cut / at the end)
end: fade           # fade (items exit at the end) | hold (last frame stays)
stagger: 0.1        # gap between items entering
pad: 8              # safe padding, % of canvas
align: center       # center|left|right
audio: music.mp3    # muxed, padded/trimmed to video length, 1.2s fade-out
volume: 0.8
voice: narration.wav  # narration mixed over `audio`; music ducks while it plays (see audio)
voiceAt: 4          # narration start (s)
subs: script.srt    # subtitle track from an .srt (see audio)
css: ".x{...}"      # extra CSS for html items
duration: 12        # force total length (normally automatic)
```
Paths are relative to the spec file.

## scene — keys inside each scene
```yaml
- dur: 4            # optional; automatic = entrances + reading time (chars) + exit
  tr: slide         # transition INTO this scene: fade|slide|up|down|zoom|blur|wipe|circle|cut, optional ":0.8" duration
  bg: "#111"        # own background (moves with the scene)
  layout: row       # column (default) | row
  align: left       # center|left|right
  y: top            # vertical placement: top|center|bottom
  gap: 26           # px at 1080 between items
  in: chars         # default enter for items in this scene
  out: fade
  stagger: 0.15
  delay: 0.3        # shift all entrances
  cue: 5            # start this scene exactly when subtitle cue 5 starts (or `at: 12.4` seconds)
  stage: {...}      # paper cut-out diorama behind the items (see paper)
  subs: false       # hide the subtitle track during this scene
  items: [...]
```
A scene can also be just a list of items: `- [{h1: 제목}, {sub: 부제}]`.

## text — text items and styles
Shorthand: `- h1: 제목` = text with style h1. Plain string `- "문장"` = h2.
Styles: h1 104 · h2 72 · h3 52 · big 210 (auto count-up if numeric) · sub 44 muted · body 40 · label 30 caps accent · caption 30 muted · tag pill · quote 60 serif · strip 46 paper strip (`tilt: -1`). Sizes are px at 1080 short side.
`**word**` = highlight in accent color. `\n` = line break.
Item keys: `size: 1.2` (multiplier) · `color: accent|accent2|fg|muted|#hex` · `weight` · `w: 70` (max width % of canvas) · `font` · `italic` · `ls` · `lh` · `hl: accent2` (highlight color) · `mark: true` (animated marker under **word**) · `pill: true` / `bg:` (pill text).

## num — count-up numbers
`- big: 1,280억` counts from 0 automatically (prefix/suffix/commas/decimals kept). Any style: `- h2: 38%` + `count: true`. `num: 1200` also works.
Keys: `from: 100` · `cd: 1.6` count duration · `count: false` to disable (e.g. "24/7").

## anim — enter / exit / loop / timing
`in`: rise (default) · drop · left · right · fade · pop (overshoot) · scale · zoom · blur · mask (slides up inside a clip) · wipe · grow (scaleX) · flip · none
Text-only splits: `chars` · `words` · `type` (typewriter + caret). Split sub-animation: `chars:pop`, `words:blur`, `chars:fade`.
`out`: fade · sink · up · left · right · scale · zoom · blur · mask · wipe · grow · none
`loop` (after entering): float · pulse · spin · sway
Timing keys: `delay: 0.3` (added) · `t: 1.2` (absolute start in scene) · `dur: 0.8` (enter length) · `outDur` · `ease: emph|std|accel|smooth|out|inout|back|elastic|expo|linear|[x1,y1,x2,y2]` · `dist: 70` · `cs: 0.04` (per char/word/bar stagger).

## layout — positioning and containers
Default: items stack vertically, centered, in order.
`at: [x, y]` absolute center position in % (e.g. `at: [80, 12]`), taken out of the stack. `z: 2` layering. `layer: true` excludes from overlap checks.
Containers: `row: [items]` · `col: [items]` · `card: [items]` (glass panel, rises in). Keys: `gap`, `align: left`, `valign: flex-start`, `bg` (card color).
`gap: 5` item = vertical spacer of 5% canvas height.

## list
```yaml
- list: [실시간 협업, 자동 저장, 오프라인 모드]
  ordered: true      # 01 02 03; else bullet "•" (bullet: "→")
  style: h3          # default body
```

## data — bars / chart / ring / progress
```yaml
- bars: [320, 410, 520, 690]
  labels: [Q1, Q2, Q3, Q4]
  unit: 억
  hi: 3              # highlight index; others muted
  horiz: true        # horizontal bars
  w: 80              # % canvas width; h: % canvas height
- chart: [12, 18, 15, 26, 34]   # smooth line, draws on, area fill, last value label
  labels: [1월, 2월, 3월, 4월, 5월]
  unit: 만           # smooth: false · min: · max:
- ring: 94           # donut percentage with count-up (size: 380, stroke: 26, unit: "%")
- progress: 72       # bar + percentage (w: 70)
```
`color:` and `cd:` (animation length) work on all four.

## media — images, shapes, lines, html
```yaml
- img: photo.jpg     # w: 60 (% width), h: 40 (% height), fit: cover|contain, r: 24 radius, kb: in|out (Ken Burns), shadow: false
- shape: circle      # circle|rect|pill|ring; size: 220, w/h in %, color, op: 0.3 — combine with at: for decoration
- rule: 14           # accent line, 14% wide, grows in
- html: "<div class='x'>…</div>"   # escape hatch; animates with in/out like any item; style via global css
```

## bg — backgrounds
```yaml
bg: "#0b1020"                       # solid (or theme color name)
bg: "#1e3a8a,#9333ea"               # gradient
bg: photo.jpg                       # image, darkened (dim 0.45)
bg: {grad: ["#03253f", "#0a7b83"], angle: 150, move: true, orbs: true, grain: true, grid: true, vignette: true}
bg: {img: photo.jpg, dim: 0.6}
```
`orbs: true` uses accent colors; or `orbs: ["#f00", "#00f"]`.

## audio — narration, music, subtitles
```yaml
audio: music.mp3      # background music
voice: narration.wav  # narration; music auto-ducks under it and fades out at the end
voiceAt: 4            # narration starts at 4s (leave room for a title)
duck: 0.38            # music level while narration plays (default .38); volume: music level otherwise
voiceVolume: 1.15     # fadeOut: 4 (music fade-out seconds)
subs: script.srt      # shown as paper strips at the bottom; times shifted by subsAt (default = voiceAt)
subStyle: strip       # strip (paper strip, default) or any text style; subSize: 1, subY: 5 (% from bottom)
```
Pin scenes to the narration with `cue: N` (scene starts when cue N starts) — no durations needed.
Last scene runs to `duration:` (set it to voice end + outro).

## paper — paper cut-out dioramas (`stage:`)
Stop-motion paper look (rough cut edges, drop shadows, grain, 12fps steps). Positions are % of canvas; `t` = seconds into the scene.
```yaml
- cue: 3
  stage:
    set: hanok          # hanok | outdoor/road | village | hall | room | maru | yard | floor | board | rays | dusk | plain
    sky: [night, dawn]  # color/preset, or a list = gradient over the scene. presets: night predawn dawn pink morning day noon golden sunset dusk paper kraft warm
    sun: {0: [50, 52], 3: [50, 43]}   # or [x, y]; moon: [80, 18]; stars: true
    scroll: 330         # parallax pan px/s (outdoor/road); scrollStop: 3.2; scrollAccel: 4 (start at 4s, accelerating)
    lit: .6             # hanok windows+lanterns glow (or litAt: 1.0); sparkle: .3 (twinkles from 0.3s); swept: true
    step: 12            # stop-motion fps (0 = smooth); grain/vignette: false to disable; dim: .2
    actors:
      - {char: woman, at: [72, 87], size: .75, pose: fold, face: smile, keys: {2.4: bow, 3.6: wave happy}}
      - {char: man, move: {0: [-10, 98], 3.2: [78, 98]}, wear: {shirt: "#c98c6a"}}   # walks while moving
      - {prop: house, at: [36, 83], on: .5}        # light turns on at 0.5s
      - {prop: banner, text: 진심으로 감사합니다, at: [42, 23], t: .1, in: drop}
      - {fx: leaves, n: 12}
```
Actors (all): `at` (feet/bottom-center; default [50,85]) · `size` · `rot` · `flip` · `op` · `t` + `in: pop|drop|rise|fade|up|grow` (appear) · `until` (fade out) · `move: {t: [x,y]}` · `scroll: 1` (moves with set scroll) · `loop: pulse|bob|float|sway|spin|jitter`.
**char**: `woman` (bun, cardigan, skirt) · `man` · `person` · `elder` (grey hair, glasses). `wear: {shirt, skirt, pants, hair: short|long|bun, hairColor}` · `chair: true` (standing wheelchair) · `hold: bag|folder|broom|bouquet|flower`.
 `pose`: stand fold bow nod wave cheer clap raise point hold hip reach walk gesture · `face`: smile happy big laugh calm closed flat surprised talk determined tired pain (pain/tired add sparks/sweat).
 `keys: {t: "pose face"}` switches with a 0.35s blend; also `hold:broom`, `drop`. Blinks automatically.
**prop**: house(`on`) cottage hanok(`lit`,`sparkle`) gate steps pine tree cloud chair car(`trunk: {1.6: 1, 3.4: 0}`, `rider: {t: 1.4}`) podium doc(`title`, `checks: [1, 1.5]`, `stamp: 1.1`, `stampText`) pencil broom bag folder bouquet flower shoes(`tidy: .5`) pot(`bloom`) heart spark sweat star sun moon bird clock(`spin`) lantern bubble(`text`) zzz puff lamp polaroid(`icon: house|walker|hanok|broom|shoes|car|doc|heart|chair|clock`, `bg`, `text`) crowd(`n`, `clap: 2.1`) bunting frame window glow(`r`) rays banner(`text`, `fontSize`, `font: serif`) label(`text`) sign(`text`).
**fx** (whole frame): confetti(`t`) · leaves/petals(`n`) · hearts(`t`, `at`, `n`) · sparkles(`t`, `n`, `area: [x1,y1,x2,y2]`) · birds(`n`) · dim(`op`) · fade(`t: [a, b]`, to dark) · sweep(`t: [a,b]`, `x: [x1,x2]` broom clears dust) · pencil(`t: [a,b]`, `at`, `rows` — writes down a doc).
Text style `strip` = paper-strip caption. Korean fonts (Gowun Batang, Nanum Pen) download once automatically (`mk fonts`).

## cli — commands
```
mk check  spec.yaml              errors (x) / warnings (!) only, no rendering
mk sheet  spec.yaml              one small frame per scene → spec.sheet.png (look at this ONE image)
mk sheet  spec.yaml -t 1.2,3.4   frames at chosen times
mk render spec.yaml --preview    540p 15fps quick render
mk render spec.yaml [-o out.mp4] full render (runs check first); --hq png frames; --crf 18
mk html   spec.yaml              self-contained interactive player (publish as artifact for review)
mk info   spec.yaml              scene start times
mk fonts                         fetch Korean paper fonts once (auto on first paper/subs render)
```
Check catches: off-canvas, 4% edge margin, text overflow, overlaps, low contrast, text under 28px, too little reading time, animations longer than the scene, missing files.
