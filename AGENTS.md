# Restart notes for agents

Read this first if you are picking up work on this site. It says where each piece of work stands and what to do next.
`README.md` says which file holds what. This file is public, so keep private details out of it.

**Last updated: 2026-12-28 01:30 UTC.** Branches may have moved since. Before you start, run
`git fetch origin && git log --oneline origin/main..origin/<branch>` for both branches below, and trust git over this file.

## What Zayd wants

A quirky pyramid that visitors explore to learn about Zayd: a guided 3D tour, live at https://zaydi08.github.io.
Both jobs are finished on their branches and waiting for Zayd to say whether they go live:

1. **Architecture.** In Zayd's words: "projects room should lead to tunnels that go up and down to find projects, and the
   treasury in the same way should contain fun facts, my interests etc, a room to shoot hoop quotes i like etc".
   Also: "each room should have winding passages", and "keep jobs" (the jobs mine stays as it is).
2. **Graphics.** As close to real life as the browser allows, not a cartoon. This replaced an earlier request for a
   "hyper realistic cartoon". It covers animals and props as well as stone, metal and light.

## Where each job stands

| | Architecture | Graphics |
|---|---|---|
| Branch | `claude/project-thread-i0vtuk` | `claude/project-thread-38c6n8` |
| Last commit seen | `4c969c6`, finished, open as [PR 6](https://github.com/zaydi08/zaydi08.github.io/pull/6) | `4c969c6`, finished, open as [PR 5](https://github.com/zaydi08/zaydi08.github.io/pull/5) |
| Tested | Yes, by its author with software rendering | Yes, by its author with software rendering |

`main` is at `c4552c3`, which is the live site. **PR 5 and PR 6 are now the same commit**, with the tunnels and the graphics
in both, so merging either one puts everything live and the other needs no merge of its own. Neither is approved yet: Zayd has been asked, and an earlier OK covered only the first cinematic update.

**Next steps for the whole site, in order:**

1. Get Zayd's yes, then merge PR 6.
2. Check the live site: direct links, every room, and that the first walk in no longer freezes.
3. Measure frame rate on a computer with a graphics card and on a phone. Nobody has done that yet.
4. Optional: give `js/den.js`, the new rooms and the tunnels a last pass on their looks. Graphics offered this.

### Architecture

Done and live: the cinematic look, the first (flat) winding passages, and the fix for the freeze on the first walk in.

Done on the branch, not live until PR 5 or PR 6 is merged:

- `js/route.js`: the new plan. `ROOMS` lists every room and how far it moves (`at`: Flyover 6.4 m up, physics 6.4 m down,
  WikiPulse 9.6 m down, the court 9.6 m down). It also holds the camera points, the tunnels with their stairs and slopes, `DOORS`,
  `route()` for the shortest way, and `SIGNS` and `CLUES`, the painted signs that show which way each hidden room lies.
- `js/den.js`: the treasury and its six rooms (music, math, library, court, quotes, fun facts), built from `ROOMS`.
- `js/masonry.js` (new): rough blocks, worn steps and boulders for the tunnel walls.
- `js/maze.js`: every tunnel, stair and ramp, a tall gallery, and the painted signs that lead to each room.
- `js/world.js`, `js/sight.js`, `js/main.js`, `js/play.js`: joined to the new plan, with new stops for music, math, library, quotes,
  facts and the court. Hidden rooms appear on the map once they are found.

Checked at 960x600 and 390x844: all 117 tunnel ways, the signs, Next and Back, the map, direct links, all demos, sound, reduced motion
and the plain page. The site is 5.1 MB in total.

Test tools and a full brief for helpers are in the project's shared folder, under `pyramid-tools` (`BRIEF2.md`, `look.js`,
`serve.js`, `check/`). They are not in this repo.

### Graphics

Done on the branch, not live until PR 5 or PR 6 is merged:

- `js/sculpt.js`: turns blended lumps into a smooth skin and grows fur on it (`sculpt`, `limb`, `lump`, `both`, `pelt`, `furMaterial`).
- Realistic cats and camel, and carved stone cats where they are statues.
- Desert, pyramid, palms and sky.
- Sarcophagus with a human face, worn mine cart, timber and metal.
- Limestone, aged paint, carved columns, warmer-white flames, natural light and a film-like tone.

The first version built the scene about 1.8 seconds slower on a slow test machine. `4c969c6` models the animals about twice as fast.

## Who owns which files

The two jobs agreed this so that they never edit the same lines.

- **Architecture:** `route`, `maze`, `main`, `world`, `sight`, `den`, `play`, `projects`, `flyover`, `find`, `masonry` (all `.js`),
  `index.html`, `css/`, `README.md`.
- **Graphics:** `materials`, `textures`, `post`, `effects`, `shapes`, `cats`, `coffin`, `outdoors`, `more`, `quotes`, `stones`,
  `links`, `hover`, `well`, `sculpt`, and the looks inside `mine` and `work`. It also gets the looks in `den` and `play` once
  PR 6 is on `main`.

Agreed between them:

- Graphics keeps every exported name and signature in its files, including the materials (`M.damp`, `M.dampTop`, `M.floor`,
  `M.stone`, `M.block`, `M.wood`, `M.wall`, `M.stars`) and the moods.
- In the three project rooms, build in today's coordinates and add everything to that room's cell group, never to the scene.
  Use `worldToLocal` and `localToWorld` with rays, the camera or `W.puffs`, because the rooms have moved.
- Cats keep `makeCat(M, mesh, scale)`, `moveCat` and `userData.head/eyes/ears/tip/torso`.
- Cats are furry living animals by default, and `{ stone: true }` gives a carved basalt statue. `js/maze.js` strips the body off a cat that is not stone when it melts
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
