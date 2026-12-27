// A short clip of the album you tapped, from the official upload on YouTube.
// Song and clip start are on the link in index.html: data-song (video id) and data-from (seconds).
const LONG = 20, FADE = 1.4; // seconds
let api, now = null;

const player = () => api ||= new Promise((ok, no) => {
  if (window.YT?.Player) return ok(window.YT);
  window.onYouTubeIframeAPIReady = () => ok(window.YT);
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { api = null; s.remove(); no(new Error('YouTube is blocked')); };
  document.head.append(s);
});

// `card` is the album's card on screen. `duck(true)` lowers the site's own music, `duck(false)` brings it back.
export function startPreview(card, duck) {
  stopPreview();
  const link = card.querySelector('[data-song]'); if (!link) return;
  const { song, from } = link.dataset, start = +from, title = link.textContent;
  const box = document.createElement('div'); box.className = 'tune';
  const frame = document.createElement('iframe');
  Object.assign(frame, { title: `${title}, on YouTube`, allow: 'autoplay; encrypted-media; picture-in-picture', referrerPolicy: 'strict-origin-when-cross-origin' });
  frame.src = `https://www.youtube.com/embed/${song}?${new URLSearchParams({ autoplay: 1, start, playsinline: 1, rel: 0, enablejsapi: 1, origin: location.origin })}`;
  const row = document.createElement('p'), hint = document.createElement('span'), again = document.createElement('button');
  hint.setAttribute('role', 'status'); again.textContent = 'Play it again'; again.hidden = true;
  const full = link.cloneNode(true); full.textContent = 'Full song'; full.setAttribute('aria-label', `${title}, the full song on YouTube`);
  row.append(hint, again, full); box.append(frame, row); link.closest('p').remove(); card.append(box);

  const me = now = { yt: null, timer: 0, slow: 0, clip: true, end() { clearInterval(me.timer); clearTimeout(me.slow); duck(false); try { me.yt?.destroy(); } catch { /* already gone */ } box.remove(); } };
  const stuck = () => { if (now === me) hint.textContent = `Press play to hear ${title}.`; };
  me.slow = setTimeout(stuck, 5000); // some browsers want a tap on the player itself

  // Watches the clock while a clip plays: fades it in, fades it out, then pauses.
  const watch = () => {
    const t = me.yt.getCurrentTime() - start; if (!me.clip) return;
    if (t < -1) return me.yt.setVolume(100);                          // an ad, or someone moved back
    if (t > LONG + 3) { me.clip = false; return me.yt.setVolume(100); } // someone moved ahead: let it play
    if (t >= LONG) { me.clip = false; me.yt.pauseVideo(); me.yt.setVolume(100); again.hidden = false; hint.textContent = ''; return; }
    me.yt.setVolume(100 * Math.max(.05, Math.min(1, (t + .15) / FADE, (LONG - t) / FADE)));
  };
  again.onclick = () => { me.clip = true; again.hidden = true; me.yt.seekTo(start, true); me.yt.playVideo(); };

  player().then(YT => {
    if (now !== me) return;
    me.yt = new YT.Player(frame, { events: {
      onStateChange: ({ data }) => {
        if (now !== me) return; const S = YT.PlayerState;
        clearInterval(me.timer);
        if (data === S.PLAYING) { clearTimeout(me.slow); duck(true); hint.textContent = me.clip ? `A bit of ${title}` : title; me.timer = setInterval(watch, 80); }
        else if (data === S.PAUSED || data === S.ENDED) { duck(false); if (data === S.ENDED) again.hidden = false; }
      },
      onAutoplayBlocked: stuck,
      onError: () => { if (now !== me) return; clearTimeout(me.slow); duck(false); hint.textContent = `${title} won’t play here.`; },
    } });
  }).catch(() => { if (now === me) { stuck(); duck(true); } }); // can't tell when it plays, so stay quiet until the card closes
}
export function stopPreview() { const was = now; now = null; was?.end(); }
