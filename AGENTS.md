# Restart notes for agents

Read this first if you are picking up work on this site. It says where each piece of work stands and what to do next.
`README.md` says which file holds what. This file is public, so keep private details out of it.

**Last updated: 2026-12-27 23:50 UTC.** Branches may have moved since. Before you start, run
`git fetch origin && git log --oneline origin/main..origin/<branch>` for both branches below, and trust git over this file.

## What Zayd wants

A quirky pyramid that visitors explore to learn about Zayd: a guided 3D tour, live at https://zaydi08.github.io.
Two jobs are under way, both with work in progress on their own branches and neither finished:

1. **Architecture.** In Zayd's words: "projects room should lead to tunnels that go up and down to find projects, and the
   treasury in the same way should contain fun facts, my interests etc, a room to shoot hoop quotes i like etc".
   Also: "each room should have winding passages", and "keep jobs" (the jobs mine stays as it is).
2. **Graphics.** As close to real life as the browser allows, not a cartoon. This replaced an earlier request for a
   "hyper realistic cartoon". It covers animals and props as well as stone, metal and light.

A complete, working set of tunnels comes before extra polish.

## Where each job stands

| | Architecture | Graphics |
|---|---|---|
| Branch | `claude/project-thread-i0vtuk` | `claude/project-thread-38c6n8` |
| Last commit seen | `0b3b663`, work in progress | `2a3bce2`, work in progress |
| Site runs at that commit | **No** (its author says so) | Not confirmed; the pieces are not checked in renders yet |

Both start from `main` at `c4552c3`, which is the live site. Merge neither branch until it runs and has been tested.

### Architecture

Done and live: the cinematic look, the first (flat) winding passages, and the fix for the freeze on the first walk in.

On the branch at `0b3b663`, half-finished:

- `js/route.js`: the new plan. `ROOMS` lists every room and how far it moves (`at`: Flyover 6.4 m up, physics 6.4 m down,
  WikiPulse 9.6 m down, the court 9.6 m down). It also holds the camera points, the tunnels with their stairs and slopes, `DOORS`,
  `route()` for the shortest way, and `SIGNS` and `CLUES`, the painted signs that show which way each hidden room lies.
- `js/den.js`: the treasury and its six rooms (music, math, library, court, quotes, fun facts), built from `ROOMS`.
- `js/masonry.js` (new): rough blocks, worn steps and boulders for the tunnel walls.
- The other architecture files (`maze`, `main`, `world`, `sight`, `play`, `projects`, `flyover`, `index.html`) are unchanged on the
  branch, so they still expect the old plan.

Next steps, in order:

1. Build the tunnels, stairs and slopes in `js/maze.js` from the new plan with `js/masonry.js`, and make the camera follow the slopes.
2. Fit `js/world.js`, `js/sight.js`, `js/main.js` and `js/projects.js` to the new rooms. Move a whole room by shifting its group
   (`W.cell.stones`, `W.cell.well`, `W.cell.sky`) after everything is built. Get the site running again.
3. Add one `MOODS` line per new room at the end of that table in `js/materials.js`.
4. Test every way through, the Next button, the map and direct links, on laptop and phone sizes. Those three shortcuts must still
   work for someone in a hurry.
5. Update `README.md`, merge to `main`, and check the live site.

### Graphics

Done: `js/sculpt.js`, which turns blended lumps into a smooth skin and grows fur on it (`sculpt`, `limb`, `lump`, `both`, `pelt`,
`furMaterial`).

On the branch at `2a3bce2`, half-finished:

- `js/cats.js`: living, furry cats, or carved statues with `{ stone: true }`.
- `js/more.js`: the camel and the portrait frame.
- `js/outdoors.js`: natural pyramid stone, palms, sand and sky, with new `gate` and `summit` values in `MOODS`.
- `js/coffin.js`: a human face on the sarcophagus.
- `js/links.js`, `js/work.js`, `js/mine.js`: worn metal, wood and rock.

Not started: realistic limestone, metal and wood (`js/textures.js`, `js/materials.js`), less orange light, the final tone
(`js/post.js`), flames (`js/effects.js`) and the engraved quotes (`js/quotes.js`).

Next steps, in order:

1. Check each half-finished piece in renders and fix it.
2. Do the walls, the light and the tone, then flames and quotes.
3. Check speed on laptop and phone, download size, and that all text is still readable.
4. Merge to `main` in small steps, and join up with the new tunnels.

## Who owns which files

The two jobs agreed this so that they never edit the same lines.

- **Architecture:** `route`, `maze`, `main`, `world`, `sight`, `den`, `play`, `projects`, `flyover`, `find`, `masonry` (all `.js`),
  `index.html`, `css/`, `README.md`.
- **Graphics:** `materials`, `textures`, `post`, `effects`, `shapes`, `cats`, `coffin`, `outdoors`, `more`, `quotes`, `stones`,
  `links`, `hover`, `well`, `sculpt`, and the looks inside `mine` and `work`. It also gets the looks in `den` and `play` once
  the treasury split is on `main`.

Agreed between them:

- Graphics keeps every exported name and signature in its files, including the materials (`M.damp`, `M.dampTop`, `M.floor`,
  `M.stone`, `M.block`, `M.wood`, `M.wall`, `M.stars`) and the moods.
- In the three project rooms, build in today's coordinates and add everything to that room's cell group, never to the scene.
  Use `worldToLocal` and `localToWorld` with rays, the camera or `W.puffs`, because the rooms will move.
- Cats keep `makeCat(M, mesh, scale)`, `moveCat` and `userData.head/eyes/ears/tip/torso`.
- Cats become furry living animals by default, and `{ stone: true }` gives a carved basalt statue. Graphics has asked architecture
  for two edits, not made on any pushed branch yet: in `js/world.js`, `const cat = (scale, how) => makeCat(M, mesh, scale, how);`,
  and in `js/maze.js`, `{ stone: true }` for the cats in `statue()`, the queen by the pool and the boat crew. Both are safe to
  add before the new cats land.
- Everything is made in code: no downloaded models or textures.
- Furred meshes carry `userData.loose = true` and a color attribute, so `melt()` skips them.
- New props should be plain and realistically proportioned.

## Run and check it

There is no build step. Serve the folder with `npx http-server` and open the address it prints.
`?quality=low`, `?quality=medium` or `?quality=high` holds one quality level.

- On a machine without a graphics card, only script time, draw calls and console errors can be measured. Judge frame rate and
  looks on a real one.
- A push to `main` goes live in about a minute. `main` must always work.
- Zayd also edits the repo directly on GitHub, so fetch first and keep those edits.

## Limits

- 60 frames a second on a mid-range laptop, 30 on a mid-range phone, and under 6 MB in total.
- No framework, bundler, CDN or downloaded HDRI.
- Text must stay readable. Cut any effect that hurts clarity or speed.
- Adding or hiding a light, or adding a second kind of fog, makes every material rebuild its shader and freezes the first visit.
- Textures over 1024 px add up fast on phones. They took about 412 MB of memory at `c4552c3`.

## Already decided by Zayd

- A guided tour, not free walking and not 2D.
- Removed, do not bring back: the mummy room, scarabs, the old labyrinth room, sports players, observatory, pendulums, the
  "Just read it" feature, a "My story" section, ConnectX, songs on the albums, YouTube players.
- Quotes are engraved in the walls, never on panels. Suggest new quotes and wait for a yes before adding any.
- The fun facts keep Zayd's exact words (`FACTS` in `js/maze.js`, the same text in `#facts` in `index.html`).
- Tapping an item opens a blurb about that item only.
- Job cards are one or two short lines plus tool icons. Contact links are icons.
- The physics engine speedup on the site is 45x. The resume has its own figure and stays as it is.
- Flyover's result keeps its caveat: "possible, not confirmed".
- The heist music is approved and plays only when a visitor turns sound on.
- No project motivations and no invented personal facts.
- One message when the work is done, with no screenshots.
