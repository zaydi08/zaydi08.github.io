# zaydi08.github.io

A guided 3D tour of a pyramid. Plain HTML, CSS and JavaScript with no build step.

Run it locally with any static server, for example `npx http-server`, and open the address it prints.
GitHub Pages serves this folder as it is, at https://zaydi08.github.io. Push to `main` to update the site.

| To change | Edit |
|---|---|
| Anything a visitor reads in a scroll or a card | the articles in `index.html` (each `section` is one card) |
| Stops, captions and the cat's lines | the top of `js/main.js` |
| The plan: where each room is and how high, its doors, and every crossing and slope of the tunnels | `js/route.js` |
| The tunnels: the fun facts (`FACTS`), the painted signs and what stands at each crossing | `js/maze.js` (keep `#facts` in `index.html` the same) |
| The tunnels' rough stone: blocks, steps and boulders | `js/masonry.js` |
| Rooms, paintings, furniture | `js/world.js` |
| Desert, sky and the outside of the pyramid | `js/outdoors.js` |
| Stone, metal and wood, and the light and air of each room (`MOODS`) | `js/materials.js`; the patterns are drawn in `js/textures.js` |
| Glow, corner shade and colour grade | `js/post.js` |
| Flames, dust, sparks, light shafts and water | `js/effects.js` |
| The cats: their shape, coats and how they move | `js/cats.js` |
| How animals are modelled and grow fur | `js/sculpt.js` |
| What lights up under the pointer and springs when tapped | `js/hover.js` |
| The sarcophagus and how it opens | `js/coffin.js` |
| Worn edges and frames that the rooms share | `js/shapes.js` |
| Which rooms are drawn from where | `js/sight.js` |
| WikiPulse's well | `js/well.js` |
| Project hall | `js/projects.js` |
| Flyover's room: the sand, the planes and the search | `js/flyover.js` |
| Rapid's room: the keyboard, the shutter, its rules and its answers (`KNOWN`) | `js/rapid.js` |
| The real video Flyover placed: the map in the hall and on its wall | `js/find.js` (US outlines in `js/usa.js`) |
| Treasury and its six rooms (music, math, books, quotes, fun facts, the court) | `js/den.js`, albums and books in `js/art.js` (keep `#into` in `index.html` the same) |
| Tools shown on a job card | the `kit` lists in `#work` in `index.html`; their logos are the `t-` symbols at the top |
| Resume | replace `resume/Zayd-Ibrahim-Resume.pdf` and keep its name |
| Photo and covers | `img/` (replace a file and keep its name) |
| How the quotes are cut into the walls | `js/quotes.js` |
| Gold contact icons in the tomb | the links in `#contact` in `index.html`, and `js/links.js` |
| The mine: names and dates at each stop | `RIDE` at the top of `js/main.js` |
| The mine: what stands in the yard and at each stop | `js/work.js` |
| The mine: route, tunnel and cart | `js/mine.js` (`TRACK` and `HALTS`) |
| Portrait, camel, summit | `js/more.js` |
| The stones | `js/stones.js` |
| Background music | `native/heist.py` composes `audio/heist.mp3` (`python3 native/heist.py`, needs numpy and ffmpeg); its loudness is `MUSIC` in `js/sound.js` |
| Hoops and penalties | `js/play.js` |

The picture has three levels of quality. `low` draws straight to the screen, `medium` adds glow and colour grading, and
`high` adds corner shade and mirror water. The site picks one and steps down by itself if frames run long. Add
`?quality=low`, `?quality=medium` or `?quality=high` to the address to hold one still.

Rooms are written as if they all stood on the ground floor. `at` in `ROOMS` (`js/route.js`) then moves a finished room to
its real place and height. The tunnels are crossings (`CROSS`), each with a height, joined by slopes; the shortest way
between two places, the painted signs and the map are all worked out from them.

`lib/engine.js` is github.com/zaydi08/physics-engine compiled to WebAssembly. Rebuild it with
`native/build.sh path/to/physics-engine` (needs Emscripten; built with 4.0.10).

`data.json` holds edits recorded by WikiPulse, without usernames. On a normal web host the well connects
to Wikimedia's live feed instead, and falls back to the recording if that is unavailable.
