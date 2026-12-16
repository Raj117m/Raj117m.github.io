# Diced game guide

Scan the QR code, see the games, tap one, learn it in under a minute.

## Files
- `index.html`: the whole app (look, animations, XP, badges, quiz). No install, no build.
- `games.js`: the only file the cafe edits. One block per game.
- `scene3d.js`: the 3D table (three.js, MIT, in `vendor/`): lit pieces, camera moves, particles, synth sound. One scene per step.
- `scenes.js`: 2D fallback for phones without WebGL, and the tile pictures on the home page.
- Needs a web server (GitHub Pages is fine); opening the file directly will not load the 3D.

## Add or change a game (in `games.js`)
Copy a block and change: `id`, `name`, `emoji`, `color`, `tags`, `players`, `mins`, `level` (1 to 3), `pitch`, `steps`, `quiz`.
- Each step picks a built-in animation with `scene`: `deal`, `roll`, `move`, `stack`, `draw`, `shout`, `team`, `win`, `guess`, `drop`.
- `video`: a YouTube video ID (after `v=`). It plays inside the page. Empty shows a "Watch on YouTube" button.
- `ig`: an Instagram reel link (opens in a new tab).
- The sample games and rules are placeholders. Replace with what Diced really has.

## Brand colours
Top of `index.html`, `:root`: `--felt`, `--paper`, `--pop`, `--gold`. Change to the Diced logo colours.

## Put it online and make the QR
1. Host the folder free (GitHub Pages, Netlify or Cloudflare Pages).
2. Make a QR of the link with any free QR maker. Add `?table=5` to print a QR per table (the page then says "Table 5").
3. Print it on a table stand.

## Saved on the phone only
XP and badges live in the guest's own browser. Nothing is sent anywhere, no sign-in, no data collected.
