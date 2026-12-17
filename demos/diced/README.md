# Diced game library (53 games)

Scan the QR code, search or filter the shelf, tap a game for a short rules summary and a short video guide.

## Files
- `index.html`: the whole app (look, filters, Pick for me, saved games). No build, no install.
- `vid/gN.mp4`: one short guide video per game. `N` is the game's number in the page (`#game-N`). Swap a file to change a video.
- `inside.html`: the "What's inside" one-pager.
- `classic/`: the earlier build with animated 3D explainers for 8 sample games (`classic/README.md` explains it).

## Notes
- The game list lives in the `games` array inside `index.html` (name, publisher, min and max players, minutes, level 1 to 3, type, short rules).
- Saved games are kept in the browser's local storage on the guest's phone. Nothing is sent anywhere.
- Videos load only when a guest taps Watch.
