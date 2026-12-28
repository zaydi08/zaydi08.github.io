# Restart notes for agents

Read this first if you are picking up work on this site. It says where each piece of work stands and what to do next.
`README.md` says which file holds what. This file is public, so keep private details out of it.

**Last updated: 2026-12-28 00:25 UTC.** Branches may have moved since. Before you start, run
`git fetch origin && git log --oneline origin/main..origin/<branch>` for both branches below, and trust git over this file.

## What Zayd wants

A quirky pyramid that visitors explore to learn about Zayd: a guided 3D tour, live at https://zaydi08.github.io.
Two jobs are under way, each on its own branch. Graphics is finished and waiting to be merged; architecture is half-finished:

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
| Last commit seen | `b222c48`, work in progress | `20272aa`, finished, open as [PR 5](https://github.com/zaydi08/zaydi08.github.io/pull/5) |
| Site runs at that commit | **No** (its author says so) | Yes, tested by its author with software rendering |

Both start from `main` at `c4552c3`, which is the live site. Do not merge architecture until it runs and has
been tested. **Graphics goes to `main` first**, once Zayd gives the go-ahead. Architecture then merges `main` into its branch before it goes live.

### Architecture

Done and live: the cinematic look, the first (flat) winding passages, and the fix for the freeze on the first walk in.

On the branch at `b222c48`, half-finished:

- `js/route.js`: the new plan. `ROOMS` lists every room and how far it moves (`at`: Flyover 6.4 m up, physics 6.4 m down,
  WikiPulse 9.6 m down, the court 9.6 m down). It also holds the camera points, the tunnels with their stairs and slopes, `DOORS`,
  `route()` for the shortest way, and `SIGNS` and `CLUES`, the painted signs that show which way each hidden room lies.
- `js/den.js`: the treasury and its six rooms (music, math, library, court, quotes, fun facts), built from `ROOMS`.
- `js/masonry.js` (new): rough blocks, worn steps and boulders for the tunnel walls.
- `js/maze.js`: a first version of the tunnels built from the plan, with crossings, stairs, ramps, a great gallery and clue signs.
- `js/play.js`: changed for the court's new place.
- `js/materials.js`: a few lines added at the end of `MOODS` for the new rooms.
- The plan in `js/route.js` is finished and was checked by a script. The rest of this list has not been seen running.
- Not started: `world`, `sight` and `main` still expect the old plan, which is why the site does not run.

Next steps, in order:

1. `js/world.js`: take `ROOMS` from `js/route.js`, put frames on the tunnel doors, and move the rooms that have `at` by shifting
   their whole group (such as `W.cell.stones`, `W.cell.well`, `W.cell.sky`) after everything is built.
2. `js/sight.js`: know about heights.
3. `js/main.js`: new stops (music, math, library, quotes, facts, court), walking between crossings with height, the new signs, and
   a map with dashed tunnels.
4. Get the site running, then finish `js/maze.js`, `js/den.js`, `js/masonry.js` and `js/play.js`.
5. Test every way through, the Next button, the map and direct links, on laptop and phone sizes. Those three shortcuts must still
   work for someone in a hurry.
6. Merge `main` in once graphics is there, update `README.md`, merge to `main` (Zayd has approved going live), and check the live
   site.

Test tools and a full brief for helpers are in the project's shared folder, under `pyramid-tools` (`BRIEF2.md`, `look.js`,
`serve.js`, `check/`). They are not in this repo.

### Graphics

Done on the branch at `20272aa`, not live until PR 5 is merged:

- `js/sculpt.js`: turns blended lumps into a smooth skin and grows fur on it (`sculpt`, `limb`, `lump`, `both`, `pelt`, `furMaterial`).
- Realistic cats and camel, and carved stone cats where they are statues.
- Desert, pyramid, palms and sky.
- Sarcophagus with a human face, worn mine cart, timber and metal.
- Limestone, aged paint, carved columns, warmer-white flames, natural light and a film-like tone.

Next steps, in order:

1. Merge PR 5 when Zayd says so, then check the live site.
2. Measure frame rate on a machine with a graphics card and on a phone. That has not been done yet. Building the scene took about
   1.8 seconds longer than before on a slow test machine. The site is 5.0 MB.
3. Tell architecture to merge `main`, then give the tunnels, the treasury's new rooms and `js/den.js` the same look.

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
- Cats are furry living animals by default, and `{ stone: true }` gives a carved basalt statue. The graphics branch makes the matching
  one-word edits in `js/world.js` and `js/maze.js` (the statue, the queen by the pool and the boat crew). Those are its only edits in
  architecture's files, so keep them when the branches meet. `js/maze.js` strips the body off a cat that is not stone when it melts
  it, so keep the option on any cat you melt.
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
