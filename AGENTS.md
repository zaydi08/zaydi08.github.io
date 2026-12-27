# Restart notes for agents

Read this first if you are picking up work on this site. It says where each piece of work stands and what to do next.
`README.md` says which file holds what. This file is public, so keep private details out of it.

**Last updated: 2026-12-27 23:45 UTC.** Branches may have moved since. Before you start, run
`git fetch origin && git log --oneline origin/main..origin/<branch>` for both branches below, and trust git over this file.

## What Zayd wants

A quirky pyramid that visitors explore to learn about Zayd: a guided 3D tour, live at https://zaydi08.github.io.
Two jobs are under way. Both paused at about 22:30 UTC on 2026-12-27 with unpushed work, and had pushed nothing new by the time above:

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
| Last pushed commit | `59502f3`, already in `main` | `27d1da2`, one commit ahead of `main` |
| Both start from | `main` at `c4552c3` | `main` at `c4552c3` |

### Architecture

- Done and live: the cinematic look, the first (flat) winding passages, and the fix for the freeze on the first walk in.
- Started, nothing pushed yet: the up-and-down tunnels and the split of the treasury. If the branch still shows
  `59502f3`, this has to be built from the plan below.

Next steps, in order:

1. Tunnels with stairs and ramps (`js/route.js` for the plan, `js/maze.js` for the building), with the camera following the slopes.
2. Each project at the end of its own way: physics engine deeper, WikiPulse deepest, Flyover up high. Move a whole room by
   shifting its group (`W.cell.stones`, `W.cell.well`, `W.cell.sky`) after everything is built.
3. Split `js/den.js` into six rooms (music, math, library, court for hoops, fun facts, quotes) plus a smaller treasury,
   reached by tunnels.
4. One `MOODS` line per new room at the end of that table in `js/materials.js`.
5. Test every way through, the Next button, the map and direct links, on laptop and phone sizes. All three shortcuts must still
   work for someone in a hurry.
6. Update `README.md`, merge to `main`, and check the live site.

### Graphics

- Pushed: `js/sculpt.js`, a tool that models animals from soft lumps (`limb`, `lump`, `both`, `field`, `sculpt`) and grows
  fur on them (`pelt`, `furMaterial`). At `27d1da2` nothing uses it yet.
- Started, nothing pushed yet: cats, camel, desert and pyramid, sarcophagus and mine (one agent each), plus limestone, metal,
  flames, natural light and the camera look. If the branch still shows `27d1da2`, build these again from the list below.

Next steps, in order:

1. Realistic cats, camel, desert and pyramid, sarcophagus and gold, and the mine.
2. Real limestone, natural light and a camera look.
3. Check speed, download size and that all text is still readable.
4. Merge with the new tunnels and publish.

## Who owns which files

The two jobs agreed this so that they never edit the same lines.

- **Architecture:** `route`, `maze`, `main`, `world`, `sight`, `den`, `play`, `projects`, `flyover`, `find` (all `.js`),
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
