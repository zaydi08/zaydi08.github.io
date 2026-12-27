# zaydi08.github.io

A guided 3D tour of a pyramid. Plain HTML, CSS and JavaScript with no build step.

Run it locally with any static server, for example `npx http-server`, and open the address it prints.
GitHub Pages serves this folder as it is, at https://zaydi08.github.io. Push to `main` to update the site.

| To change | Edit |
|---|---|
| Anything a visitor reads in a scroll or a card | the articles in `index.html` (each `section` is one card) |
| Stops, captions, the mummy's fun facts and the cat's lines | the top of `js/main.js` |
| Rooms, paintings, furniture | `js/world.js` |
| WikiPulse's well | `js/well.js` |
| Project hall | `js/projects.js` |
| Flyover's room: the sand, the planes and the search | `js/flyover.js` |
| The real video Flyover placed: the map in the hall and on its wall | `js/find.js` (US outlines in `js/usa.js`) |
| Treasury (math, music, books) | `js/den.js`, list of pictures in `js/art.js` |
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

`lib/engine.js` is github.com/zaydi08/physics-engine compiled to WebAssembly. Rebuild it with
`native/build.sh path/to/physics-engine` (needs Emscripten; built with 4.0.10).

`data.json` holds edits recorded by WikiPulse, without usernames. On a normal web host the well connects
to Wikimedia's live feed instead, and falls back to the recording if that is unavailable.
