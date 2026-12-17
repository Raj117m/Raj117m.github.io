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

## Game Boost (`boost.js`, `boost.css`)
Players join with a name and phone number, log games they played to earn XP, post a table photo on Instagram tagging the cafe, and earn coins once staff verify the tag.
- XP per play: Easy 15, Medium 30, Hard 50, plus 10 for a game never played before. 3 different games in a day gives 30 more. A verified post gives 20 more. Each game counts once a day, 8 plays a day at most.
- Coins per verified post: Easy 10, Medium 20, Hard 35, multiplied by rank.
- Ranks by lifetime XP: Pawn 0 (×1), Knight 200 (×1.25), Rook 600 (×1.5), Queen 1500 (×2).
- All numbers and the cafe's Instagram name are at the top of `boost.js`. The handle there is a sample: replace it.
- Staff desk: `#staff` or the link in the Boost panel. Staff open the post, check the tag, then approve. Verification is done by a person. Nothing reads or scrapes Instagram.
- Demo only: everything is stored in the phone's localStorage. The live version needs a small backend (phone OTP, one shared list of accounts, posts and coins).

## Box photos and YouTube videos (`img/`, `media.js`, `media.css`)
- `img/gN.webp`: one box photo per game (N is the game's number in the list). If a photo fails to load, the drawn card art shows instead.
- The photos came from the supplied Diced Game Guide PDF (retail product shots). Fine for a demo. For the live site, swap in your own photos or ones the publishers allow.
- `media.js`: one YouTube how-to link per game (id, channel, length). Videos use youtube-nocookie.com and load only when a guest taps. Where a video is for a similar game, a note says so. Swap an id to change a video.
