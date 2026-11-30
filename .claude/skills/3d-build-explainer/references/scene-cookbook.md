# Scene cookbook — engine API & animation patterns

A project folder holds `story.json` + `scene.js`. `scene.js` exports:

```js
import { ease, prog, lerp, rng, clamp01, THREE } from '/engine/stage.js';
export function build(st) { /* create every object ONCE */ }
export function update(st, t) { /* pose everything as a pure function of t (seconds) */ }
```
Never accumulate state across frames (no `x += v`). Frames render out of order in stills mode.

## Timeline
- `st.B('beatId')` → `{ s, e, d, at(f), p(t, a, z, ease), on(t) }`
  - `B.p(t, 0.2, 0.6)` = 0→1 over 20 %–60 % of that beat (eased). Use beat fractions, not seconds, so the scene stays synced when the voice changes length.
- `prog(t, t0, t1, ease)`; easings: `linear in out inOut back bounce gravity`.

## Objects (all low-poly, shadowed)
| call | what |
|---|---|
| `st.box(w,h,d,color,{pos,parent,r,opacity,unique})` | rounded box (default bevel 0.04) — the workhorse |
| `st.cyl(rTop,rBot,h,color,{pos,parent,seg})` | cylinder (pipes, rebar, trunks, pillars) |
| `st.ico(r,color,{detail,pos,scale})` | rocks, foliage, sand grains, water drops |
| `st.group(parent,[x,y,z])` | pivot groups — put the pivot where things hinge/fall |
| `st.tree(x,z,s)`, `st.cloud(x,y,z,s)`, `st.hill(x,z,r,h)` | scenery |
| `st.terrain(w,d,{pos,grass,soil,rock})` | ground slab with visible cross-section (top at y=0) |
| `st.backdrop({z,trees,clouds,seed})` | hills + trees + clouds behind the set |
| `st.water(w,h,d)` | translucent water block |
| `st.setSky(top,bottom)` | sky gradient; `story.palette` overrides colors |
| `st.textPlane(text,w,h,{bg,fg,draw,pos,parent})` | text/painted panel: TV screens, price tags, signs; `.setText(txt,{...})` per frame (redraws only on change); `draw(g,w,h,q)` for charts |
| `st.person(x,z,{shirt,pants,skin,hair,s})` | low-poly person; `.arm(left,right)` raises arms, `.head` for wobble |
| `st.prism(rt,rb,h,seg,color)` | 3 = triangular prism, 4 with rt≈0 = pyramid roof |
| `st.wordT(beatId, 'word', nth)` | time the word starts — pop labels / swap price tags exactly on the spoken word |
| `st.show(obj,bool)`, `st.fade(obj,a)` | visibility / opacity (`unique:true` materials for fade) |

Scale: 1 unit ≈ 1 brick length ≈ 20 cm in the demo; keep the hero object ~6–8 units wide
so it fits portrait framing at fov 38 from ~19 units away.

## Camera
`st.cam(t, [{t, pos:[x,y,z], look:[x,y,z], fov}, ...])` — eased between keys, gentle drift
built in (`story.drift`). Rules that match the reference look:
- Default 3/4 view from front-right, slightly above (pos ≈ [8, 5, 19], look at object center − 0.5 y).
- Keep the hero object in the upper-middle; captions live at ~65 % height.
- Push in (fov 34, distance 7–9) for small details + set `"zoom": 3` on that beat.
- Final beat: orbit to the other side and pull out → reveal.
- Move the camera on every beat, but never more than one big move per beat.

## Overlays (call inside update every frame)
- `st.label(text, [x,y,z], {kind, dx, dy, a})` — kinds: `red` (problem), `yellow` (solution),
  `white` (component), `green` (result), `blue`, `dark`, `plain`. `a` = 0..1 pop-in.
- `st.arrow(from, to, {color, p, a, width, head})` — red = destructive force, `#F5B82E` = guided force.
- `st.line(points, {color, dash:'18 12', p, a, width})` — seams, cracks, measurement lines, flow paths.
- HUD, zoom badge, captions, watermark are automatic from `story.json`.

## Animation patterns
**Build-up drop-in** (bricks, stones, tiles): order pieces, give each a start time across
70 % of the beat, fall from +2.2 with `ease.out`, hide before start.
```js
const ts = B.s + (k / N) * 0.7 * B.d, p = prog(t, ts, ts + 0.26, ease.out);
m.visible = t >= ts; m.position.y = home + (1 - p) * 2.2;
```
**Topple / collapse**: group the falling part with its pivot at the hinge edge;
`rotation = -angle * prog(..., ease.gravity)` then a small `sin` settle.
**Crack / snap**: split the object into two meshes; rotate each about its own end
toward the middle (V shape), red label `FLAT BEAM SNAP`-style, falling debris = small icos with gravity.
**Leak / drops**: N small blue icos, each with a phase offset; `y = top - ((t*speed + phase) % 1) * height`.
**Grow / pour** (concrete, mortar, water fill): scale.y from 0.001 → h and set position.y = h/2 (anchor bottom).
**Force spread**: one red arrow in, then 3–5 yellow arrows out from the hit point, staggered 0.05 beat.
**Weight**: translucent cube + white label `1 m³ AIR = 1.000 kg` + red arrows down + slab bends (scale/rotate segments).
**Layer reveal / cutaway**: build the cross-section on purpose (front face open), never rely on clipping planes.
**Money / economics**: rupiah = red bills/bundles (`#d9576a`), dollar = green coin with `$` textPlane;
balance scale (beam rotation = difference in weight) for exchange rates; two stacks side by side for
"before vs after"; the extra amount glows (emissive pulse) then travels along a dashed path
(factory → shop → home) to show who ends up paying; price tag `.setText` flips white→red.
**Count/scale payoff**: duplicate the finished object along a line (×3 arches, ×10 terraces) in the last beat.

## Performance
SwiftShader (headless CPU WebGL) renders ~3–6 fps at 1080×1920. A 40 s video ≈ 4–8 min.
Keep meshes < 1500, shadow map 2048, avoid transparent overdraw on huge planes.
Iterate with `--stills` (seconds), render full only when stills look right; `--fps 15` for drafts,
`--from/--to` to re-render a section.

## QA checklist before the full render
- [ ] Contact sheet: every beat shows a *different* visual state.
- [ ] No label/arrow covers the HUD (top 330 px) or the caption band (1180–1420 px).
- [ ] The failure in each problem beat is readable without sound.
- [ ] Final beat is the widest shot and shows the complete result.
- [ ] Caption words match the script (check `build/words.json` for unmatched words).
- [ ] Voice total 45–75 s (shorter is fine for tests); no beat longer than ~8 s.
